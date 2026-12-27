# Discovery — Dellivery NDR rescue pilot

## Users and current workflow
- **Customers:** COD recipients across 2,000 D2C brands; conversations arrive in English, Hindi, Hinglish and Tamil.
- **NDR desk:** 40 Gurugram operators manually call from spreadsheets, record updates, and follow up.
- **Operations leadership / brands:** need a consistent, audited resolution process and visibility into outcomes and cost.
- Today only ~35% of customers are reached, often after a shipment is marked for RTO.

## Problems
- 18% of COD orders fail on the first attempt; pilot-brand RTO is 31%.
- Return freight costs INR 150–200 per shipment.
- Slow, language-inconsistent contact reduces chances to correct addresses, agree on a valid reattempt, or switch to prepaid.
- Manual updates can be missed; duplicate reattempt bookings incur courier penalties.
- STOP must be immediate and permanent; customer PII cannot be sent to third-party AI logs.

## Success metrics
- Contact every NDR within 30 minutes (operational target, requires a real customer messaging channel).
- RTO rate below 24% from a 31% baseline; reattempt success above 70%; median resolution under 2 hours.
- Track validated recovery actions separately from confirmed delivery. Do not call a scheduled reattempt “delivered.”
- Report configured estimated AI spend / validated rescued shipment and compare it to INR 10; estimates are not invoices.

## Scope
NDR ingestion via webhook and paginated polling; multilingual resolution state machine; opt-out enforcement; secure address collection and serviceability verification; confirmed/validated TMS write-back; retries, idempotency and audit trail; one reminder and escalation; authenticated operator dashboard; benchmark harness; deployment configurations.

## Non-scope
Custom model training; production WhatsApp/SMS provider integration without business credentials and approved templates; payments or issuing payment links; delivery-success prediction; CRM replacement; direct RTO reversal after courier dispatch.

## Risks
- TMS is flaky and caps each API key at 30 requests/minute; response-loss ambiguity can cause duplicate actions if state is not checked and persistent keys are reused.
- Public pilot data contains PII and must remain in ignored local storage.
- Hosted AI must only receive masked, minimal context; external AI keys/prices are not supplied.
- Read-only sandbox inspection confirmed NDR pagination uses `data`/`next_page`, pincode serviceability is `serviceable`, and shipment state includes `next_attempt`, `address`, `payment_mode`, `status`, and `opted_out`. TMS write operations and response-loss recovery still require sandbox smoke tests before live traffic.
- Cookie authentication needs HTTPS and a deployment origin/CORS allowlist; operators require real account provisioning and password rotation.

## Assumptions
- Pilot uses a Dellivery-owned TMS sandbox tenant and one configured TMS key; evaluation API can override this per conversation using encrypted-at-rest key storage.
- TMS write Idempotency-Key deduplicates requests for a logical action; the same key is retained persistently on retry.
- Address fields are entered in a secure first-party form and never forwarded to AI.
- The demo assistant is deterministic unless a compatible hosted chat-completions endpoint, model and explicit input/output prices are configured.
