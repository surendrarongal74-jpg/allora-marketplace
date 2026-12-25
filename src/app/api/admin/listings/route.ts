import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  const status = new URL(request.url).searchParams.get("status") ?? "PENDING_REVIEW";
  const allowed = ["PENDING_REVIEW", "PUBLISHED", "REJECTED", "SUSPENDED"];
  if (!allowed.includes(status)) return Response.json({ error: "Invalid status filter." }, { status: 400 });
  try {
    const listings = await db.listing.findMany({
      where: { status: status as "PENDING_REVIEW" | "PUBLISHED" | "REJECTED" | "SUSPENDED" },
      orderBy: { createdAt: "asc" },
      take: 100,
      select: { id: true, slug: true, name: true, description: true, category: true, status: true, createdAt: true, publisher: { select: { id: true, displayName: true, website: true } } },
    });
    return Response.json({ listings });
  } catch {
    return Response.json({ error: "Marketplace database is not configured yet." }, { status: 503 });
  }
}
