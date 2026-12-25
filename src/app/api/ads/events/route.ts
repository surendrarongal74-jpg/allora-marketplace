import { NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  const input = await request.json().catch(() => null);
  if (!input || typeof input.campaignId !== "string" || !["click", "dismiss", "report"].includes(input.eventType) || typeof input.placement !== "string" || !/^[a-z0-9_-]{2,32}$/.test(input.placement)) {
    return Response.json({ error: "Invalid ad event." }, { status: 400 });
  }
  try {
    const campaign = await db.adCampaign.findUnique({ where: { id: input.campaignId }, select: { id: true } });
    if (!campaign) return Response.json({ error: "Campaign not found." }, { status: 404 });
    await db.adEvent.create({ data: { campaignId: campaign.id, placement: input.placement, eventType: input.eventType } });
    return Response.json({ accepted: true });
  } catch {
    return Response.json({ error: "Ad event service unavailable." }, { status: 503 });
  }
}
