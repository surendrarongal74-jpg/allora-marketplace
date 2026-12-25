import { NextRequest } from "next/server";
import { db } from "@/lib/db";

const allowedContexts = new Set(["marketplace", "agent_task", "builder", "tester"]);
const suppressedContexts = new Set(["health", "finance", "payments", "wallet", "identity", "private_chat", "safety"]);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const context = (searchParams.get("context") ?? "").slice(0, 32);
  const placement = (searchParams.get("placement") ?? "").slice(0, 32);
  if (!allowedContexts.has(context) || suppressedContexts.has(context) || !/^[a-z0-9_-]{2,32}$/.test(placement)) {
    return Response.json({ ad: null });
  }
  try {
    const now = new Date();
    const campaigns = await db.adCampaign.findMany({
      where: { status: "ACTIVE", startsAt: { lte: now }, endsAt: { gt: now }, contexts: { has: context } },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { id: true, advertiserName: true, headline: true, body: true, destinationUrl: true, totalBudgetCents: true, spentCents: true, cpmCents: true },
    });
    for (const campaign of campaigns) {
      if (campaign.spentCents + campaign.cpmCents > campaign.totalBudgetCents) continue;
      const charged = await db.adCampaign.updateMany({
        where: { id: campaign.id, status: "ACTIVE", spentCents: { lte: campaign.totalBudgetCents - campaign.cpmCents } },
        data: { spentCents: { increment: campaign.cpmCents } },
      });
      if (charged.count !== 1) continue;
      await db.adEvent.create({ data: { campaignId: campaign.id, placement, eventType: "impression" } });
      return Response.json({ ad: { id: campaign.id, advertiserName: campaign.advertiserName, headline: campaign.headline, body: campaign.body, destinationUrl: campaign.destinationUrl, label: "Sponsored" } });
    }
    return Response.json({ ad: null });
  } catch {
    return Response.json({ ad: null, warning: "Ads are unavailable until the database is configured." });
  }
}
