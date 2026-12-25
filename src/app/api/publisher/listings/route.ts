import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requirePublisher } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const auth = await requirePublisher(request);
  if (auth.response) return auth.response;
  try {
    const listings = await db.listing.findMany({
      where: { publisherId: auth.identity!.sub },
      orderBy: { updatedAt: "desc" },
      select: { id: true, slug: true, name: true, category: true, status: true, createdAt: true, updatedAt: true },
    });
    return Response.json({ listings });
  } catch {
    return Response.json({ error: "Marketplace database is not configured yet." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requirePublisher(request);
  if (auth.response) return auth.response;
  const input = await request.json().catch(() => null);
  if (!input || typeof input.name !== "string" || typeof input.description !== "string" || typeof input.category !== "string") {
    return Response.json({ error: "name, description and category are required." }, { status: 400 });
  }
  const name = input.name.trim().slice(0, 80);
  const description = input.description.trim().slice(0, 240);
  const category = input.category.trim().slice(0, 40);
  const slug = typeof input.slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)
    ? input.slug.slice(0, 90)
    : name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
  if (name.length < 3 || description.length < 20 || !slug || !["Agents", "Workflows", "Developer", "Image", "Voice"].includes(category)) {
    return Response.json({ error: "Check the name, description and supported category." }, { status: 400 });
  }
  try {
    const displayName = typeof input.publisherName === "string" ? input.publisherName.trim().slice(0, 80) : "ALLORA Publisher";
    const publisher = await db.publisher.upsert({
      where: { id: auth.identity!.sub },
      create: { id: auth.identity!.sub, displayName },
      update: { displayName },
    });
    const listing = await db.listing.create({
      data: {
        slug, name, description, category, publisherId: publisher.id,
        longDescription: typeof input.longDescription === "string" ? input.longDescription.slice(0, 5000) : undefined,
        websiteUrl: typeof input.websiteUrl === "string" ? input.websiteUrl.slice(0, 500) : undefined,
        installUrl: typeof input.installUrl === "string" ? input.installUrl.slice(0, 500) : undefined,
        tags: Array.isArray(input.tags) ? input.tags.filter((x: unknown): x is string => typeof x === "string").slice(0, 8).map((x: string) => x.toLowerCase().slice(0, 24)) : [],
        status: "PENDING_REVIEW",
      },
      select: { id: true, slug: true, status: true },
    });
    return Response.json({ listing, message: "Submitted for marketplace review." }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error && error.message.includes("Unique constraint") ? "That listing URL is already in use." : "Could not submit listing.";
    return Response.json({ error: message }, { status: 409 });
  }
}
