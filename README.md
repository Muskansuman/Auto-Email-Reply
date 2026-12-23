# Kelvin Support: inbox review pilot

A deliberately non-sending pilot for the fictional Kelvin Home Appliances support inbox. It drafts ticket-status replies with evidence and routes everything else to a human. The review UI and CLI use exactly the same deterministic JavaScript engine.

## Run it

Requires Node.js 20+; no install, API credentials, or dependencies.

```sh
npm start
```

This runs the included 24-message fixture and writes `outputs/review.json`. It prints a summary. To use the original attachment or your own matching file: `node run.mjs /path/to/client-inbox.json outputs/review.json`.

```sh
npm test         # Node's built-in test runner
npm run serve    # http://localhost:4173 — editable review queue
```

- [Client note](CLIENT_NOTE.md)
- [All 24 message results](outputs/review.json)
- [Engine](dist/engine.mjs)
- [Tests](tests/engine.test.mjs)
- Included sample: `dist/sample.json` (the fictional attachment, with one phone number and one Aadhaar number replaced by labels). The original attachment was run separately; its redacted output was byte-identical. The public demo intentionally contains no raw ID or phone number.
- Public live demo: https://kelvin-inbox-review-24.inventivehill128.chatgpt.site

## What we observed

24/24 messages processed, 0 sends or changes. The decisions below are policy outcomes, not measured production accuracy.

| Disposition | Count | IDs |
|---|---:|---|
| Editable status draft | 9 | m01, m04, m05, m09, m10, m12, m17, m19, m24 |
| Manual review | 7 | m02, m06, m13, m14, m18, m21, m23 |
| Escalate | 5 | m03, m08, m11, m15, m20 |
| Possible related contact | 2 | m07, m22 |
| No customer-service reply proposed | 1 | m16 |

## How it works and why

1. Sort by received time. Identify full service references (case-insensitive, allowing a space instead of a hyphen), never fuzzy-match. Reject ambiguous or absent records.
2. Apply precedence rules for product hazards, sensitive documents, complaints, refunds, actions, supplier mail, sales and untrusted instructions before status drafting. A newly risky follow-up still escalates. Related messages are linked by ticket, not asserted to be the same sender or thread.
3. Only draft for supported, clear status requests with a unique ticket and valid, relatively recent snapshot. All 24 messages are historical, so freshness is evaluated at receipt (12-hour illustrative threshold); not as of today's date. Scheduled dates and slots come from the matched record, labelled with its export time. No promises about technician location, refunds or actions. Romanized Hindi is supported for the evident examples.
4. Present source evidence, routing reason, priority, redacted received message and an editable draft. Suggested approvals and corrections are local to the browser session and exportable; no approval sends mail. Agents need to check the live ticket and verify sender identity.

## Deliberate limits

- No language-model API: the useful first slice is structured lookup and conservative rules; predictable output is preferable to arbitrary generation for the supplied data.
- No real inbox, live service/order data, attachment parsing, outgoing mail, authentication, persistent backend or real workflow routing. Neither the source nor the demo includes employer code or credentials.
- Keyword rules are intentionally narrow and imperfect; they may miss paraphrases, sarcasm, sensitive formats, mixed intents, or languages beyond this fixture. This is not an exhaustive safety/PII detector. A real workflow needs privacy review, access controls, human monitoring and a fail-closed policy.
- Tests are sample-specific plus boundary cases; they are not evidence of general accuracy. Review every result before use, even a draft.

## Scaling estimate (optional)

At 1,800 emails/week, ~257/day across seven days or 360/day across five days, the deterministic classifier is computationally inexpensive and needs no model tokens ($0 model charges). Infrastructure and integration are not included: as a planning assumption, allow roughly $10–50/month for a small scheduled worker/log storage at this volume before support tooling, security and staff costs; actual hosting cost must be priced after integrations are selected. If this sample's 9/24 draft rate were representative, it would suggest about 675 drafts/week; at one minute saved per reviewed draft, ~11.25 agent-hours/week. These are scenario assumptions, not measured savings. Track latency, high-risk misses and reviewer agreement; use durable queue IDs, live lookup, retry/idempotency, least-privilege access, and an audit trail.

## What I'd change with more time

Replace the frozen export and keyword-only screening with an authenticated, live ticket lookup and validated risk-routing policy, then evaluate against a larger labeled inbox with real reviewers before permitting any sends. The UI is a small local review/export prototype, not a production inbox.

## Coding-agent use

I asked Codex to inspect the client data and build a small end-to-end review-first pilot with an auditable policy, output for every email, and boundary tests. The solution deliberately rejects full-inbox model prompting and automatic sending, and keeps API credentials out by not requiring an API.
