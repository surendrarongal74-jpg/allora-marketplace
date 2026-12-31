import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requirePublisher } from "@/lib/auth";

type Question = { prompt: string; options: string[]; answerIndex: number; explanation: string };

function validQuestions(value: unknown): value is Question[] {
  return Array.isArray(value) && value.length >= 3 && value.length <= 20 && value.every((q) =>
    !!q && typeof q === "object" &&
    typeof (q as Question).prompt === "string" && (q as Question).prompt.trim().length >= 8 &&
    Array.isArray((q as Question).options) && (q as Question).options.length === 4 &&
    (q as Question).options.every((o) => typeof o === "string" && o.trim().length > 0 && o.length <= 160) &&
    Number.isInteger((q as Question).answerIndex) && (q as Question).answerIndex >= 0 && (q as Question).answerIndex <= 3 &&
    typeof (q as Question).explanation === "string" && (q as Question).explanation.length <= 500
  );
}

function validGameContent(value: unknown): value is Question[] | { format: "allora-html-game-v1"; html: string } {
  if (validQuestions(value)) return true;
  if (!value || typeof value !== "object") return false;
  const candidate = value as { format?: unknown; html?: unknown };
  return candidate.format === "allora-html-game-v1" && typeof candidate.html === "string" &&
    candidate.html.length > 100 && candidate.html.length <= 1_500_000 &&
    /<html|<!doctype html/i.test(candidate.html) && /<script/i.test(candidate.html);
}

export async function GET(request: NextRequest) {
  const subject = request.nextUrl.searchParams.get("subject")?.slice(0, 60);
  try {
    const games = await db.studyGame.findMany({
      where: { status: "PUBLISHED", ...(subject ? { subject: { equals: subject, mode: "insensitive" as const } } : {}) },
      orderBy: { createdAt: "desc" },
      take: 60,
      select: { slug: true, title: true, topic: true, subject: true, description: true, language: true, createdAt: true },
    });
    return Response.json({ games });
  } catch {
    return Response.json({ error: "Study game library is not configured yet." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requirePublisher(request);
  if (auth.response) return auth.response;
  const input = await request.json().catch(() => null);
  if (!input || typeof input.title !== "string" || typeof input.topic !== "string" ||
      typeof input.subject !== "string" || typeof input.description !== "string" || !validGameContent(input.questions)) {
    return Response.json({ error: "Provide game details and either a verified HTML game artifact or 3–20 valid four-option questions." }, { status: 400 });
  }

  const title = input.title.trim().slice(0, 90);
  const topic = input.topic.trim().slice(0, 100);
  const subject = input.subject.trim().slice(0, 60);
  const description = input.description.trim().slice(0, 320);
  const language = typeof input.language === "string" ? input.language.trim().slice(0, 40) : "English";
  const slugBase = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
  const slug = slugBase ? `${slugBase}-${crypto.randomUUID().slice(0, 8)}` : `study-game-${crypto.randomUUID().slice(0, 8)}`;

  if (title.length < 3 || topic.length < 2 || subject.length < 2 || description.length < 12) {
    return Response.json({ error: "Please complete each game detail before submitting." }, { status: 400 });
  }

  try {
    const publisher = await db.publisher.upsert({
      where: { id: auth.identity!.sub },
      create: { id: auth.identity!.sub, displayName: typeof input.publisherName === "string" ? input.publisherName.trim().slice(0, 80) : "ALLORA Creator" },
      update: {},
      select: { id: true },
    });
    const game = await db.studyGame.create({
      data: { slug, title, topic, subject, description, language, questions: input.questions, publisherId: publisher.id, status: "PENDING_REVIEW" },
      select: { id: true, slug: true, status: true },
    });
    return Response.json({ game, message: "Game submitted for review. It will appear in the public library after approval." }, { status: 201 });
  } catch {
    return Response.json({ error: "Could not submit this study game. Please try again later." }, { status: 503 });
  }
}
