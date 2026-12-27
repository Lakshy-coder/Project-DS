# Release readiness

## Implemented and locally verified
- React operations dashboard and first-party chat UI; API routes, database model, encryption helpers, Redis/BullMQ polling/reminder worker, and TMS adapter.
- Confirmation-gated write flows and persistent idempotency keys. Ambiguous writes check documented shipment state before deciding whether to replay.
- Customer scheduling accepts ISO dates and common English/Hindi/Tamil relative-day phrases; it asks for missing date/slot details and validates allowed windows before a write.
- Policy tests cover language detection, scheduling, confirmation, refusal, STOP and exact-field ambiguous-write matching.
- Production dependencies were upgraded to patched Zod 4 and BullMQ 6; Vitest 4 and Vite 8 are used for development/test/build. Prisma CLI configuration dependencies are pinned to patched transitive versions. `npm audit` reported zero vulnerabilities after these upgrades.
- TMS writes fail closed unless `ENABLE_TMS_WRITES=true`; keep it false until a separate explicit approval and write test.

## Actual TMS sandbox read-only verification
- **Authentication:** passed using `TMS_API_KEY` from the backend `.env`; the key was not logged or returned.
- **NDR fetch:** passed for configured `TMS_TEST_AWB`; response envelope validated as `data` plus `next_page`, with one matching event.
- **Pagination:** passed; fetched the first collection page and its advertised next page. The separate AWB-filtered response contained one event.
- **Shipment detail:** passed for the configured test AWB. Its reason code was `CUSTOMER_NOT_REACHABLE`; current status was `NDR`. The full AWB/key were never printed.
- **Write safety:** no TMS write endpoints were invoked. The smoke script calls only NDR and shipment GET endpoints.
- **Sandbox vs local app:** TMS reads above are real sandbox requests. The evaluation API test used the actual local route and PostgreSQL, passing the sandbox key from the environment; no TMS writes were allowed.

Repeat the read-only check with `npm run tms:readonly`.

## Actual local database and evaluation API verification
- **Containers/connectivity:** PostgreSQL 16 reported healthy and accepted connections; Redis 7 returned `PONG`. The configured `DATABASE_URL` connected through Prisma and `REDIS_URL` connected through ioredis/BullMQ.
- **Existing data before schema sync:** public schema had zero tables. `npx prisma db push --skip-generate` synchronized the current Prisma schema without reset/drop/`--accept-data-loss`; Prisma reported the schema in sync.
- **Migration tooling caveat:** there is no `prisma/migrations` directory. Consequently `prisma migrate status` reports that this database is not managed by Prisma Migrate. No migration files were applied or claimed. Add reviewed migrations and baseline deliberately before production migration workflows.
- **Evaluation start request:** HTTP 200, keys exactly `conversation_id` and `messages`; one assistant opening message. The stored shipment AWB and reason matched the configured AWB’s real TMS NDR event.
- **Evaluation message request:** HTTP 200, response key `messages`; each message has `text`. Harmless `yes` persisted as one customer message, returned one assistant reply, and advanced the existing conversation to `collect_schedule`. Database verification found two assistant messages and one customer message for that same conversation.
- **Write guard:** `ENABLE_TMS_WRITES=false` was set for the backend. The local HTTP test confirmed no write method was called; the response turn is only a schedule collection step.
- **Test data:** this procedure created one local conversation and its messages for the designated sandbox test shipment; no shipment state was changed.
- **Encryption configuration:** `APP_ENCRYPTION_KEY` is empty in the current local `.env`, so this verification used the code’s development-only fallback for local ciphertext. Configure a unique secret (32+ characters) and plan local test-record key rotation/cleanup before retaining real credentials or using non-test customer data; this fallback is not suitable for deployment.

## Actual Redis/BullMQ and limiter verification
- Redis PING returned `PONG`; the `dellivery-jobs` BullMQ queue became ready and its job counts were read.
- A single read-only TMS NDR request registered entries and a TTL in the shared Redis rate-limit sorted set, confirming the production (non-test) limiter path. No rate-limit saturation/sleep test was induced against the live sandbox; the 30-per-minute threshold remains covered by the isolated in-memory unit test.

## Current local verification
Run from the project root:

```sh
npm run db:generate
npm run typecheck
npm run test
npm run build
npm run eval
```

Current checks: Prisma validation and client generation, API + web typechecks, production builds, `npm audit` (zero findings), and 18 automated tests passed. Automated unit tests include mocked pagination and in-memory rate limiting; the evaluation API test uses mocked adapters. Separately, the local HTTP evaluation contract and persistence were tested against the actual PostgreSQL database, and TMS GET/authentication and Redis-backed limiting were verified against live services.

Evaluation requires the ignored pilot fixture at `local/pilot-pack/sample_conversations.jsonl`. The latest benchmark after scheduling and multilingual changes was 88.0% overall, with English 91.5%, Hinglish 86.4%, Hindi 85.5%, and Tamil 87.8%. Reattempt date and slot presence were 41.2% each; STOP compliance was 93.3%. These are offline deterministic-policy scores, not delivery or hosted-model results. STOP cases must receive additional review before external customer traffic.

## Required before production traffic
1. **Live write smoke tests:** With an authorized sandbox tenant, validate reattempt, address, prepaid, RTO and opt-out payloads, observed state transitions, duplicate requests, and lost-response recovery. Until then keep automated TMS writes disabled for customer traffic.
2. **Messaging channel:** Select a WhatsApp/SMS provider, obtain approved templates and consent/legal review, configure credentials and delivery receipts, implement inbound webhooks, and test STOP propagation against provider and TMS. The current customer experience is a first-party web chat, not an outbound messaging integration.
3. **Services and schema:** Provision PostgreSQL and Redis, apply a reviewed migration, test worker startup/restart, queue retries, reminder cancellation and deduplication, and verify backup/restore.
4. **Security/operations:** Set strong unique operator credentials and a 32+ character encryption secret in a secret manager, restrict CORS, enforce HTTPS, verify webhook signatures/authentication, rate-limit exposed API routes, define key-rotation and data-retention procedures, and review cookie/session and customer-chat access controls.
5. **Deployment:** Provide cloud account/project access, domains and DNS, production TMS key, database/Redis endpoints, approved AI provider/key/pricing if wanted, messaging-provider credentials/templates, operator identity, and monitoring/alerting destination. Deploy the API and web app, run health/auth/chat/write smoke checks, and document rollback.
6. **Repository hygiene:** This workspace currently has no Git repository. Initialize one only after checking that the pilot archive, extracted PII, sandbox tenant response/key, environment files, and build outputs are untracked/ignored. Then push to an approved organization repository.

## Known product limitations
- Dashboard reporting is an initial operational view; advanced analytics, brand-configuration management and full SSO are incomplete.
- The deterministic agent does not use a hosted model by default. Do not report AI model efficacy/cost until a provider, model and provider price schedule are configured and separately evaluated.
- There is no production deployment URL or public repository yet. No cloud deployment or live TMS write behavior is claimed as verified.
