import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  const requested = request.nextUrl.searchParams.get("status") || "PENDING_REVIEW";
  const allowed = ["DRAFT", "PENDING_REVIEW", "PUBLISHED", "REJECTED", "SUSPENDED"];
  if (!allowed.includes(requested)) return Response.json({ error: "Unsupported status." }, { status: 400 });
  try {
    const games = await db.studyGame.findMany({
      where: { status: requested as "DRAFT" | "PENDING_REVIEW" | "PUBLISHED" | "REJECTED" | "SUSPENDED" },
      orderBy: { createdAt: "asc" },
      take: 100,
      select: { id: true, slug: true, title: true, topic: true, subject: true, language: true, description: true, status: true, publisherId: true, createdAt: true },
    });
    return Response.json({ games });
  } catch {
    return Response.json({ error: "Study game moderation is not configured yet." }, { status: 503 });
  }
}
