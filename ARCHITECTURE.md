# Dellivery NDR Resolution Platform — Architecture

## System architecture

```mermaid
flowchart LR
  TMS[TMS NDR feed] --> WH[Webhook receiver]
  TMS --> POLL[BullMQ paginated poller]
  WH --> DEDUPE[Deduplicate by NDR id]
  POLL --> DEDUPE
  DEDUPE --> DB[(PostgreSQL / Prisma)]
  DB --> ORCH[Conversation state machine]
  ORCH --> MASK[PII-minimal model context]
  MASK --> LLM[Provider adapter / deterministic fallback]
  LLM --> VALIDATE[Zod + business rule validator]
  VALIDATE --> UI[Customer chat]
  UI --> ORCH
  VALIDATE --> WRITE[Persistent idempotent writeback]
  WRITE --> TMS
  DB --> OPS[Authenticated operations UI]
  REDIS[(Redis)] --> QUEUE[BullMQ jobs / shared TMS limiter]
  QUEUE --> POLL
  QUEUE --> REM[Single reminder + escalation]
```

## API integration
The adapter targets `https://d2fx6o52qv8n2b.cloudfront.net`, Bearer authentication, 30 requests/minute per key, `Retry-After` for 429, and bounded exponential retries for network and 5xx errors. Implemented calls use the documented paths and request bodies. Pagination follows `next_page` until `null`. Webhooks arrive at `POST /api/webhooks/tms`; polling is configured by `POLL_INTERVAL_SECONDS`. Configure TMS writes at the sandbox before operational use. The docs renderer available during build omitted parts of response envelopes, especially the NDR collection and pincode serviceability property; verify these two shapes against the actual tenant before production.

## Database model
Normalized Prisma tables persist users, brands/configurations, shipments, NDR events, conversations, messages, outcomes, append-only timeline events, idempotent write operations, opt-outs, reminders, operator assignments and LLM usage. Unique keys cover AWB, external NDR id, idempotency key, active shipment/status and one reminder per conversation. Address state and evaluation TMS keys are encrypted using AES-256-GCM; raw shipment/customer context is not included in logs or prompts.

## Agent and tools
The current implementation is a deterministic, backend-controlled multilingual conversation policy with a provider abstraction (`AI_PROVIDER`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`). It sends only language, reason code, state, intent and an approved reply to a configured model—no customer message, name, phone, AWB, address or pincode. The model cannot invoke a TMS tool; all writes are backend-only, schema validated, brand-permission checked, and require explicit confirmation. Structured address collection stays first-party. Provider failures fall back to the deterministic reply.

Internal tool responsibilities map to shipment lookup, pincode serviceability, reattempt scheduling, address write, prepaid switch, RTO confirmation, opt-out and operator takeover; authorization is enforced in server code rather than LLM function execution.

## State machine
`welcome → awaiting_reply/collect_schedule/collect_address/confirm/confirm_address → resolved`, with terminal `opted_out`, `closed`, and operator-owned `human_owned` states. STOP is processed before intent selection, persisted locally before TMS opt-out, and blocks subsequent customer messages and AI. Reattempts require an ISO date from today through +3 IST days (Sunday prohibited), an allowed slot and explicit confirmation. Prepaid/RTO actions require an additional confirmation. Address write requires secure structured inputs, six-digit pincode serviceability, and an explicit confirmation.

## Retry and idempotency
TMS writes have persistent `WritebackOperation` rows and a deterministic key from AWB, operation and conversation. Retried logical actions reuse this key. Transient server/network errors use bounded exponential backoff with jitter; rate-limit responses respect `Retry-After`. If all retries fail ambiguously, code fetches shipment details before deciding whether it is safe to replay with the *same* idempotency key. Audit state records processing, ambiguous, succeeded or failed. Database constraints prevent a duplicate operation key and duplicate active conversation state.

## Privacy and security
- PII masking utility exists; live AI context is intentionally field allowlisted and excludes all customer text/identity.
- Address information uses AES-GCM encrypted state and first-party forms; timeline data stores only a redaction marker.
- TMS credentials in evaluation sessions are encrypted at rest, never returned or logged.
- Operator endpoints use signed, HttpOnly, SameSite cookies; production requires non-default password and a 32+ character encryption secret. Use HTTPS and set exact CORS origins.
- `.gitignore` excludes local pilot pack, `.env`, build artifacts and logs. Do not commit raw pack JSONL.

## Trade-offs and current limitations
This is a modular monolith to keep operational boundaries understandable. Postgres is authoritative; Redis/BullMQ schedules reminders and polling. A deterministic policy-first fallback prioritizes safe execution while no LLM credentials were provided. Customer messaging is the app chat route, not an external WhatsApp/SMS transport; production messaging requires an approved provider, channel webhooks and template compliance. Authentication is a single configurable operator account; production should connect Dellivery identity/SSO. Exact TMS response parsing must be confirmed against sandbox responses before live rollout. Deployment descriptors are provided but no external credentials/URLs were available to verify a deployed service.
