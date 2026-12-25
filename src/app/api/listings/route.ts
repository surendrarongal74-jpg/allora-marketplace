import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 80);
  const category = (searchParams.get("category") ?? "").trim().slice(0, 40);
  const take = Math.min(Math.max(Number(searchParams.get("limit") ?? 24) || 24, 1), 60);
  try {
    const listings = await db.listing.findMany({
      where: {
        status: "PUBLISHED",
        ...(category && category !== "All" ? { category } : {}),
        ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }, { tags: { has: q.toLowerCase() } }] } : {}),
      },
      select: { id: true, slug: true, name: true, description: true, category: true, icon: true, tags: true, publisher: { select: { displayName: true } }, createdAt: true },
      orderBy: { createdAt: "desc" },
      take,
    });
    return NextResponse.json({ listings });
  } catch {
    return NextResponse.json({ error: "Marketplace database is not configured yet.", listings: [] }, { status: 503 });
  }
}
