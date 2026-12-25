import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const input = await request.json().catch(() => null);
  if (!input || !["PUBLISHED", "REJECTED", "SUSPENDED", "PENDING_REVIEW"].includes(input.status)) {
    return Response.json({ error: "A valid moderation status is required." }, { status: 400 });
  }
  try {
    const listing = await db.listing.update({
      where: { id },
      data: { status: input.status },
      select: { id: true, slug: true, status: true, updatedAt: true },
    });
    return Response.json({ listing, moderator: auth.identity!.sub });
  } catch {
    return Response.json({ error: "Listing not found or update failed." }, { status: 404 });
  }
}
