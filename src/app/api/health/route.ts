import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    service: "allora-marketplace-api",
    status: "ok",
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    identityConfigured: Boolean(process.env.ALLORA_JWKS_URL || process.env.ALLORA_JWT_SECRET),
  });
}
