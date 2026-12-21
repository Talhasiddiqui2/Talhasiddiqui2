# Voice Event Router

A small local developer lab inspired by AI voice-agent and CRM automation integrations. It is a new portfolio demo, not a copy of an existing client system or a live Vapi integration.

The service accepts a simulated completed-call webhook, verifies its HMAC signature, validates the event, deduplicates retries, and returns a deterministic follow-up action. Consent takes precedence over the interest outcome. No calls, CRM changes, messaging, payments or external requests are made.

```mermaid
flowchart LR
  A[Simulated voice provider] --> B[Signed webhook]
  B --> C[Validate event]
  C --> D[Idempotency check]
  D --> E[Consent and outcome rules]
  E --> F[Mock follow-up decision]
```

## Run and test

Requires Node.js 20+. No dependencies.

```bash
node --test router.test.mjs
DEMO_WEBHOOK_SECRET=local-demo-secret-only node server.mjs
```

`GET /health` reports service status. `POST /events` accepts JSON with `id`, `type: "call.completed"`, `consent` and `outcome` (interested, not_interested, unknown). The `x-demo-signature` header is a hex HMAC-SHA256 of the exact raw request body.

The tests cover a successful route, consent rules, invalid signatures/schemas and duplicate events. This is a local demonstration: provider-specific signature verification, timestamps/replay windows, rate limiting and durable idempotency storage must be implemented before production use.
