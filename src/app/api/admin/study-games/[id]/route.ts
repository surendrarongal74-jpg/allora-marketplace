import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const input = await request.json().catch(() => null);
  const allowed = ["PUBLISHED", "REJECTED", "SUSPENDED"];
  if (!input || typeof input.status !== "string" || !allowed.includes(input.status)) {
    return Response.json({ error: "status must be PUBLISHED, REJECTED or SUSPENDED." }, { status: 400 });
  }
  try {
    const game = await db.studyGame.update({
      where: { id },
      data: { status: input.status as "PUBLISHED" | "REJECTED" | "SUSPENDED" },
      select: { id: true, slug: true, title: true, status: true, updatedAt: true },
    });
    return Response.json({ game });
  } catch {
    return Response.json({ error: "Study game not found or could not be updated." }, { status: 404 });
  }
}
