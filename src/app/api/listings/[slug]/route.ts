import { db } from "@/lib/db";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  try {
    const listing = await db.listing.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: { id: true, slug: true, name: true, description: true, longDescription: true, category: true, icon: true, tags: true, installUrl: true, websiteUrl: true, publisher: { select: { displayName: true, website: true } }, versions: { orderBy: { createdAt: "desc" }, take: 5, select: { version: true, changelog: true, createdAt: true } } },
    });
    if (!listing) return Response.json({ error: "Listing not found." }, { status: 404 });
    return Response.json({ listing });
  } catch {
    return Response.json({ error: "Marketplace database is not configured yet." }, { status: 503 });
  }
}
