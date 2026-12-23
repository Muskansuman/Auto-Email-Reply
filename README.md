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

