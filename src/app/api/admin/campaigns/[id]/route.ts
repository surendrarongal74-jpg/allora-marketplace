import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const input = await request.json().catch(() => null);
  if (!input || !["ACTIVE", "PAUSED", "DRAFT", "COMPLETED"].includes(input.status)) {
    return Response.json({ error: "A valid campaign status is required." }, { status: 400 });
  }
  try {
    const campaign = await db.adCampaign.update({
      where: { id },
      data: { status: input.status },
      select: { id: true, name: true, status: true, spentCents: true, totalBudgetCents: true },
    });
    return Response.json({ campaign, updatedBy: auth.identity!.sub });
  } catch {
    return Response.json({ error: "Campaign not found or update failed." }, { status: 404 });
  }
}
