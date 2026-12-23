# Kelvin Support — version 2

Review-only support assistant. No API keys, dependencies or email sending. Node.js 20+.

```sh
npm start      # processes all 24 messages, writes outputs/review.json and outputs/results.md
npm test       # nine automated tests
npm run serve  # http://localhost:4173
```

Custom input: `node run.mjs /path/to/client-inbox.json outputs/review.json`.

[Client note](CLIENT_NOTE.md) · [Readable results](results.md) · [JSON results](outputs/review.json) · [Tests](tests/engine.test.mjs)

## Results
8 drafts, 8 manual reviews, 5 escalations, 2 related contacts, 1 no reply. All 24 processed. These are policy decisions, not measured accuracy.

## 🎬 Live Demonstration

A 78-second walkthrough of Kelvin Support V2, demonstrating:

- Processing all 24 sample emails
- Ticket-backed reply generation
- Safety escalation and intelligent routing
- Human-in-the-loop review and approval
- Persistent review decisions
- Source code and automated tests

https://github.com/Muskansuman/Auto-Email-Reply/blob/main/kelvin-support-v2-demo.mp4

### 🚀 Try it yourself

[Launch Live Application](https://kelvin-inbox-review-24.inventivehill128.chatgpt.site/)

## Changes from v1
Unknown words or symbols now block routine drafts. Exact ticket lookup, snapshot validation, appliance/date checks and same-day routing protect the draft path. Explicit safety signals still escalate; unknown risks may require manual review instead. Related contacts never receive a routine draft. Next-day cancellations are urgent. Malformed references receive a separate clarification suggestion, not a status draft. PAN and split phone formats are redacted. Browser edits and decisions persist locally; verification must be repeated after refresh. Copy is available for suggestions. Local storage is for fictional demo data only, not a production audit log.

The vocabulary is intentionally narrow and sample-informed; it is not a semantic safety guarantee. Negation, unusual languages and new phrasing need broader testing. The 12-hour freshness threshold is illustrative, evaluated at receipt for this historical replay. No attachments, live dispatch, authentication or sending. Redaction is incomplete for arbitrary personal data. The original v1 public URL is not a v2 deployment.

At 1,800 emails/week the deterministic engine has no model token cost; hosting, live integrations, monitoring and human review still cost money. Measure review time before estimating savings. The next step is a representative labelled week and proactive appointment updates.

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


