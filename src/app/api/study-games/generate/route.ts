import { NextRequest } from "next/server";
import { requirePublisher } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const auth = await requirePublisher(request);
  if (auth.response) return auth.response;
  const input = await request.json().catch(() => null);
  if (!input || typeof input.prompt !== "string" || input.prompt.trim().length < 12 || input.prompt.length > 1800) {
    return Response.json({ error: "Describe the learning game in 12–1,800 characters." }, { status: 400 });
  }
  const runnerUrl = process.env.GAME_STUDIO_RUNNER_URL;
  const runnerToken = process.env.GAME_STUDIO_RUNNER_TOKEN;
  if (!runnerUrl || !runnerToken) {
    return Response.json({ error: "AI game generation is not configured on this deployment yet." }, { status: 503 });
  }
  try {
    const response = await fetch(new URL("/v1/generate", runnerUrl), {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${runnerToken}` },
      body: JSON.stringify({
        prompt: input.prompt.trim(),
        title: typeof input.title === "string" ? input.title.slice(0, 90) : undefined,
        subject: typeof input.subject === "string" ? input.subject.slice(0, 60) : "General",
        language: typeof input.language === "string" ? input.language.slice(0, 40) : "English",
        slug: typeof input.slug === "string" ? input.slug.slice(0, 60) : "study-game",
        publisherId: auth.identity!.sub,
      }),
      signal: AbortSignal.timeout(285000),
      cache: "no-store",
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) return Response.json({ error: typeof data?.error === "string" ? data.error : "The game agent could not complete this build." }, { status: response.status >= 500 ? 502 : response.status });
    if (!data || typeof data.html !== "string" || data.html.length > 1_500_000 || data.verification !== "passed") {
      return Response.json({ error: "The runner returned an invalid or unverified game artifact." }, { status: 502 });
    }
    if (!/<head\b/i.test(data.html)) return Response.json({ error: "Generated game is missing a document head and cannot be safely previewed." }, { status: 502 });
    const csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; media-src data:; object-src 'none'; base-uri 'none'; form-action 'none'";
    const html = data.html.replace(/<head([^>]*)>/i, (_match: string, attrs: string) => `<head${attrs}><meta http-equiv="Content-Security-Policy" content="${csp}">`);
    return Response.json({ title: String(data.title || input.title || "AI Study Game").slice(0, 90), html, verification: "passed", engine: "HKUDS/Game-Anything" });
  } catch {
    return Response.json({ error: "The isolated game runner is unavailable or timed out. Please try again." }, { status: 502 });
  }
}
