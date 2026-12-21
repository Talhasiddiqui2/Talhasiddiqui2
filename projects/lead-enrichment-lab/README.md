# Lead Enrichment Lab

A standalone portfolio demonstration inspired by the n8n + Apify B2B lead-generation workflow described on my LinkedIn. This is a new, simplified reconstruction using fictional data, not the original production workflow.

## Data flow

```mermaid
flowchart LR
  A[Sample provider records] --> B[Normalize and validate]
  B --> C[Deduplicate by domain]
  C --> D[Enrichment completeness check]
  D --> E[Human review queue]
  D --> F[Needs enrichment queue]
  E --> G[CSV export]
  F --> G
```

| Production concept | Demonstration |
| --- | --- |
| Apify actor/API ingestion | Local JSON fixture |
| n8n batch and loop | Node.js pipeline |
| Website enrichment | Supplied sample role-based addresses |
| Google Sheets sync | Spreadsheet-safe CSV export |

## Run

Requires Node.js 20 or newer. No packages, API keys, network requests or private datasets needed.

```bash
node pipeline.mjs
node --test pipeline.test.mjs
```

The default input is `sample-leads.json`. The script prints metrics and writes `leads.csv`. Pass an alternate input/output path as arguments.

## Design notes

- Validates HTTP(S) URLs and normalizes organization domains.
- Deduplicates records while preserving a usable address.
- Separates incomplete records from human review.
- Escapes CSV fields and mitigates spreadsheet formula injection.
- Does not scrape any live websites, verify mailbox ownership, send messages, or automatically contact leads.

Production integration would require permission to access source data, provider credentials, rate limits, applicable consent and privacy safeguards, retries, and a review step before outreach.
