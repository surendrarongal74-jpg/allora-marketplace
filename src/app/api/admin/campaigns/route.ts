import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

const contexts = ["marketplace", "agent_task", "builder", "tester"];

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  try {
    const campaigns = await db.adCampaign.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, name: true, advertiserName: true, headline: true, contexts: true, status: true, startsAt: true, endsAt: true, totalBudgetCents: true, spentCents: true, cpmCents: true, createdAt: true },
    });
    return Response.json({ campaigns });
  } catch {
    return Response.json({ error: "Marketplace database is not configured yet." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  const input = await request.json().catch(() => null);
  if (!input || typeof input.name !== "string" || typeof input.advertiserName !== "string" || typeof input.headline !== "string" || typeof input.body !== "string" || typeof input.destinationUrl !== "string") {
    return Response.json({ error: "Campaign name, advertiser, headline, body and destination URL are required." }, { status: 400 });
  }
  let destination: URL;
  try { destination = new URL(input.destinationUrl); } catch { return Response.json({ error: "Destination must be a valid HTTPS URL." }, { status: 400 }); }
  if (destination.protocol !== "https:") return Response.json({ error: "Only HTTPS destinations are allowed." }, { status: 400 });
  const selectedContexts = Array.isArray(input.contexts) ? input.contexts.filter((x: unknown): x is string => typeof x === "string" && contexts.includes(x)) : [];
  const budget = Number(input.totalBudgetCents);
  const cpm = Number(input.cpmCents ?? 1);
  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);
  if (!selectedContexts.length || !Number.isSafeInteger(budget) || budget < 100 || !Number.isSafeInteger(cpm) || cpm < 1 || !Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime()) || endsAt <= startsAt) {
    return Response.json({ error: "Check contexts, budget (minimum ₹1), CPM and campaign dates." }, { status: 400 });
  }
  try {
    const campaign = await db.adCampaign.create({
      data: {
        name: input.name.trim().slice(0, 80),
        advertiserName: input.advertiserName.trim().slice(0, 80),
        headline: input.headline.trim().slice(0, 100),
        body: input.body.trim().slice(0, 180),
        destinationUrl: destination.toString(),
        contexts: selectedContexts,
        totalBudgetCents: budget,
        cpmCents: cpm,
        startsAt,
        endsAt,
        status: "DRAFT",
      },
      select: { id: true, name: true, status: true, totalBudgetCents: true, contexts: true },
    });
    return Response.json({ campaign, createdBy: auth.identity!.sub }, { status: 201 });
  } catch {
    return Response.json({ error: "Could not create campaign." }, { status: 503 });
  }
}
