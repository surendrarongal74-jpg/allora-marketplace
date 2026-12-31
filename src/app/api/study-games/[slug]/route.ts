import { NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function GET(_request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  try {
    const game = await db.studyGame.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: { slug: true, title: true, topic: true, subject: true, description: true, language: true, questions: true },
    });
    if (!game) return Response.json({ error: "Study game not found." }, { status: 404 });
    return Response.json({ game });
  } catch {
    return Response.json({ error: "Study game library is not configured yet." }, { status: 503 });
  }
}
