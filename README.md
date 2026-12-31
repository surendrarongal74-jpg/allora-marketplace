# ALLORA Marketplace

A standalone discovery, publisher and sponsored-placement platform for the ALLORA ecosystem.

## Stack
- Next.js App Router, React and TypeScript
- PostgreSQL + Prisma
- ALLORA-issued JWT authentication verified with JWKS (or a server-only shared secret for controlled environments)

## Study Game Studio
- `/study-games` provides a browser-based creator for study games, live preview and JSON export.
- Creators can write 3–20 four-choice questions, set the correct answer and add explanations.
- `GET /api/study-games` lists only games approved as PUBLISHED.
- `POST /api/study-games` requires a verified ALLORA JWT and submits games as PENDING_REVIEW.
- `GET /api/study-games/:slug` returns the playable game data only after approval.
- `GET /api/admin/study-games?status=PENDING_REVIEW` lists games awaiting review; `PATCH /api/admin/study-games/:id` lets an ALLORA admin publish, reject or suspend a submission.
- The first web release is a deterministic question-game builder. It does not claim to run the upstream Game-Anything agent harness or generate games with an LLM yet.
- Upstream inspiration and attribution: [HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything), MIT License. The upstream CLI and harness are not vendored into this Next.js app.

## Local setup
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and configure PostgreSQL plus the trusted ALLORA identity issuer.
3. Generate Prisma Client: `npx prisma generate`
4. Apply the schema: `npx prisma migrate dev --name marketplace_core`
5. Start the app: `npm run dev`

## API foundation
- `GET /api/health` — service/configuration health
- `GET /api/listings?q=&category=&limit=` — published catalog
- `GET /api/listings/:slug` — public listing details
- `GET /api/publisher/listings` — authenticated publisher's listings
- `POST /api/publisher/listings` — submit a listing; starts in PENDING_REVIEW
- `GET /api/admin/listings?status=PENDING_REVIEW` — moderation queue
- `PATCH /api/admin/listings/:id` — admin moderation (JWT role: `marketplace_admin` or `admin`)
- `GET /api/admin/campaigns` — central Ads Manager campaign list and spend
- `POST /api/admin/campaigns` — create a campaign (starts paused as DRAFT)
- `PATCH /api/admin/campaigns/:id` — activate, pause or complete a campaign
- `GET /api/ads/serve?context=marketplace&placement=...` — contextual sponsored card
- `POST /api/ads/events` — click/dismiss/report telemetry

All private routes require `Authorization: Bearer <ALLORA-JWT>`. Publisher identity is taken from the verified JWT subject, never from request input. Admin routes require a trusted role claim.

## Security and ads policy
- Public catalog only returns PUBLISHED listings; submissions are not live until reviewed.
- Study game publishing requires a verified ALLORA identity; public library reads expose approved games only.
- Ads are contextual only. No user profiles, prompt text, chat history, sensitive attributes or inferred interests are accepted by the ad API.
- Suppress ads in health, finance, payments, wallet, identity, private-chat and safety contexts.
- Campaign spend is reserved server-side before an impression is returned; campaigns cannot exceed their configured total budget through this endpoint.
- Sponsored content must be labelled. No full-screen ads, forced video, automatic redirects, or blocking ads.
- Keep age-restricted categories out of campaign creation and serving. For teen accounts, use contextual-only placements and do not build personalized targeting.

## Before production launch
- Connect the real ALLORA identity issuer and confirm JWT issuer, audience, JWKS URL and role-claim contract.
- Provision PostgreSQL and run Prisma migrations, including the new `StudyGame` model.
- Connect the Game Studio submission UI to the ALLORA identity session before enabling public submissions.
- Add rate limiting, abuse review, advertiser URL allow-listing, audit retention and monitoring.
- Connect ALLORA Agent/app clients to the API and require explicit permission before installs or actions.
- Configure database backups and production secrets in the hosting provider.

Never place database credentials or JWT secrets in client-side code. The current marketplace homepage still contains demo cards; connect it to the catalog API before launch.
