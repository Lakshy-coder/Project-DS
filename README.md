# Dellivery NDR Resolution Platform

A privacy-first modular monolith for multilingual NDR resolution, operational review, and safe TMS write-back. It includes a responsive logistics operations dashboard, customer chat at `/chat/:conversationId`, a Prisma/PostgreSQL API, Redis/BullMQ worker, multilingual deterministic policy agent, optional hosted-model adapter, and benchmark tooling.

## Features
- Ingest TMS NDR events by webhook or paginated polling, deduplicate event IDs and persist conversation timelines.
- English, Hindi (native script), Hinglish and Tamil (native script) replies. Guarded flows for all five NDR reasons, customer confirmation, STOP, abuse, redirects, prepaid, RTO, date/slot rules and secure address collection.
- First-party structured address form, six-digit pincode check, encrypted address storage and confirmation gate.
- TMS retry/rate limiting/idempotency audit records and shipment-state check for ambiguous writes.
- Single reminder job, operator escalation, takeover/manual reply and opt-out enforcement.
- Session-authenticated operations overview, shipment filters/search, conversation detail, timeline and live database-derived metrics.
- Required evaluation API contracts and local evaluation harness. Gold is used only to score results.

## Stack
React 18, Vite, TypeScript, bespoke responsive CSS, Lucide, TanStack Query; Express, Zod, Prisma/PostgreSQL; Redis/BullMQ; Socket.IO; Vitest; Docker, Vercel and Render descriptors.

## Requirements / installation
- Node.js 22+, npm 10+, PostgreSQL 16+, Redis 7+.
- Pilot materials are intentionally not checked in. Unpack the supplied archive into `local/pilot-pack/`; `.gitignore` excludes `local/` and ZIP archives.

```sh
npm install
copy .env.example .env
# Start local stateful services
Docker compose up -d postgres redis
# Generate Prisma Client and create/update local schema
npm run db:generate
npm run db:push
npm run db:seed
# Start API + frontend
npm run dev
```

Frontend: `http://localhost:5173`; API: `http://localhost:4000/api/health`.

## Environment
Copy `.env.example` to `.env` and configure:
- `DATABASE_URL`, `REDIS_URL`, `PORT`, `WEB_ORIGIN`.
- `TMS_BASE_URL` and `TMS_API_KEY` from the sandbox; create tenant through documented `POST /v1/sandbox/tenants` with `{ "name": "..." }` if required.
- `APP_ENCRYPTION_KEY`: at least 32 random characters; production startup rejects missing/short keys and the default operator password.
- `OPS_USER`, `OPS_PASSWORD`: operator sign-in; rotate before any public exposure. Never add secrets to `VITE_*` variables.
- `ENABLE_EVAL_API=true` only for isolated sandbox evaluation.
- Optional AI adapter: `AI_PROVIDER`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`; configure both `AI_INPUT_USD_PER_1M_TOKENS`, `AI_OUTPUT_USD_PER_1M_TOKENS` from the provider's actual price schedule and `USD_TO_INR`. With `AI_PROVIDER=mock` (default), model use/cost is zero. Estimates are not invoices.
- `POLL_INTERVAL_SECONDS`, `REMINDER_DELAY_MINUTES`.

## Login
The configurable initial operator defaults to `ops@dellivery.local`; set `OPS_PASSWORD` in `.env`. There is no embedded demo password. For deployment, supply a strong unique password via secret manager. Operator routes use an HttpOnly signed cookie.

## Tests and evaluation
```sh
npm run typecheck
npm run test
npm run build
npm run eval
```

`npm run eval` needs the ignored `local/pilot-pack/sample_conversations.jsonl` and reports outcome accuracy by language/reason, confusion counts, opt-out compliance and limited action extraction metrics. It is a deterministic policy baseline, not a hosted LLM quality claim. No fixture gold labels are passed to the live policy. For the evaluation API set `ENABLE_EVAL_API=true`, configure the encryption secret and connect to an isolated sandbox tenant. Contracts are `POST /api/eval/conversations {awb,tms_api_key}` and `POST /api/eval/conversations/:id/messages {text}`.

Latest local run on the supplied 300-conversation set: 88.0% overall accuracy; English 91.5%, Hinglish 86.4%, Hindi 85.5%, Tamil 87.8%. Reattempt date and slot presence were 41.2% each; STOP compliance was 93.3%. Treat this as a deterministic baseline with scheduling and opt-out gaps, not a launch-quality or delivery-success score. See [docs/release-readiness.md](docs/release-readiness.md) for the deployment checklist and known blockers.

## Deployment
- **API + worker:** deploy the root Dockerfile through `render.yaml`; set managed PostgreSQL/Redis, TMS key, encryption key, strong ops password, `WEB_ORIGIN`, and any AI credentials. The API starts its BullMQ poll worker in-process. Health endpoint: `/api/health`.
- **Frontend:** deploy `apps/web` to Vercel; build command `npm run build --workspace @dellivery/web`, output `apps/web/dist`, set public `VITE_API_URL` to the deployed API origin, and configure API CORS `WEB_ORIGIN` to the exact Vercel origin. SPA rewrites are in `vercel.json`.
- Read-only TMS sandbox authentication, NDR pagination and shipment-detail lookup have been verified. No production cloud credentials or URL were available; deployment is not claimed.

## Feature status / limitations
- **Implemented locally:** database schema, API, customer/ops UI, state and validation code, webhook/poll entrypoints, persistent writeback records, auth, encrypt-at-rest, worker definitions, tests and local scoring harness.
- **Requires external setup/verification:** PostgreSQL + Redis service, sandbox key and actual write/response-loss smoke test; AI provider/model/price settings; WhatsApp/SMS provider credentials, templates and delivery webhook; production operator identity, domains, TLS and deployment.
- Read-only sandbox verification confirmed NDR pagination uses `data`/`next_page`; a first-page NDR and its shipment details were fetched successfully. Pincode serviceability is `serviceable`, and shipment state includes `next_attempt`, `address`, `payment_mode`, `status`, and `opted_out`. Write operations and response-loss recovery have not been smoke-tested. `ENABLE_TMS_WRITES` defaults to `false`; keep it disabled until separately approved and tested.
- Address and evaluation keys use AES-256-GCM derived from the configured secret. Rotate keys with a migration plan.
- Dashboard views are an initial operational overview; advanced analytics, comprehensive brand configuration UI, pagination controls and full SSO are not yet implemented.
