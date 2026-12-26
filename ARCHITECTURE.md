# Architecture

## Stack choice
React + Vite + TypeScript, Tailwind CSS for styling, Vitest for tests.
React/TypeScript is the stack I know best (MERN background), Vite gives a fast
static build that deploys anywhere (Vercel/Netlify/Cloudflare Pages), and
TypeScript keeps the cost engine's money maths type-safe. No dashboard template
or website builder; the UI is hand-built components. The whole Day-1 app is a
static site — no backend, no login, no secrets in the client.

## Data flow (Days 1-2)
```
Workload form (multi-line, persisted to localStorage)
        │
        ▼
src/engine.ts  — pure functions, deterministic, unit-tested
  optimiseLine(): current cost → 5 levers in fixed order
  optimise():     totals across lines
        │
        ▼
Results UI — current vs optimised, annual savings,
             lever bar chart (CSS), per-line recommendation
```
Pricing data lives in `src/models.ts`; every price traces to
`PRICING_SOURCES.md`.

## Cost engine: lever order and no double-counting
Each lever acts only on what previous levers left, so lever contributions sum
exactly to total savings (proven by a test):
1. **Downgrade** — cheapest model meeting the quality tier, full volume.
2. **Routing** — easy share of requests (by task type: classification 80%,
   summarisation 60%, chat 50%, RAG 40%, code 30%, agentic 20%) moves to the
   cheapest small model. Skipped when quality must stay frontier. Rationale:
   most classification/extraction is formulaic; agentic/code work mostly is not.
3. **Prompt caching** — repeated-prefix share of input tokens billed at the
   published cache-read rate where one exists. Cache-write cost is assumed
   amortised across many requests (a write is paid once per prefix, reads
   repeat); explicit-cache storage fees are not yet modelled.
4. **Batch** — delayable share discounted at the provider's published batch
   rate, applied **only to non-cached cost** (Groq explicitly does not stack
   batch with caching; applying it to cached tokens too would double-count).
5. **Committed capacity** — flat 20% off the remaining total (Meterline's
   committed-use discount, per the assignment brief).

## Plain-English intake (Day 2)
UI textarea (max 2,000 chars) -> tries `POST /api/parse-workload`
(serverless LLM endpoint, **not configured yet — no API key**) with an 8s
timeout -> on any failure, deterministic on-device parser
(`src/intake.ts`), labelled not-AI in the UI. Either way the structured
output is schema-validated in code (`validateIntakePayload`: known model
ids, known enums, bounded numbers, max 10 lines; reject, never clamp),
inferred fields are marked for review, and the manual form always works.
Prompt, schema and abuse bounds: PROMPTS.md. Bounding LLM cost/latency when
the endpoint ships: small model, 2,000-char cap, per-IP rate limit, hard
daily spend cap with fallback, 8s client timeout.

## Shareable report link (Day 2)
"Copy shareable report link" encodes the workload (models, volumes,
settings — never email/company, which are not part of a workload line) in
the URL hash (`#r=...`, `src/share.ts`). Opening the link decodes through
the same schema validator; tampered links are rejected to the manual form.
Static OG/Twitter tags are in `index.html`. A stored-slug URL with a
dynamically generated OG image showing savings needs the backend (below).

## Deployment (Day 2)
GitHub Pages via `.github/workflows/deploy.yml` on every push to `main`
(relative Vite base `./`, so the same build also works at a Vercel/Netlify
root). Live: https://kiran2001-01.github.io/meterline-llm-cost-optimizer/
Moving to Vercel/Netlify is still planned when the serverless intake
endpoint and lead-capture backend need a host with functions.

## Lead capture (Day 2 evening)
Results-first email form (email required; company/role optional; spend band)
with segment-aware heading (>$1,000/mo Meterline call, $50–$1,000 save report,
<$50 price-drop alerts). Validation in `src/lead.ts` (email shape/length,
known spend band, field caps). Submit tries planned `POST /api/leads`
(8s timeout); **no backend is connected yet**, so on failure the lead is
queued in localStorage on that device only and the UI says exactly that —
it never claims an email was sent. Planned backend: Supabase/Neon `leads`
table (email, company, role, spend band, report snapshot, created_at) +
Resend transactional email linking the shareable report; abuse controls:
per-IP rate limit (e.g. 5/hour), honeypot field, input length caps already
in validation, no workload contents stored with identity by default.

## Usage CSV import (Day 4, bonus feature)
File picker reads the CSV in the browser only (`src/csv.ts`, max 100k chars,
max 10 lines) — no upload, so usage data never leaves the device. Strict
parsing (quoted fields, header aliases, model id/name resolution, scaled
numbers); any bad row rejects the whole import with row-numbered errors
rather than silently importing a subset. Missing optional columns default
conservatively (0% repeated prefix / 0% delayable) and are flagged inferred,
so absent data cannot manufacture caching/batch savings. Output passes the
same `validateIntakePayload` schema check as LLM intake.

## Planned (Day 5, not built yet)
- Serverless LLM intake endpoint with a real key + rate limit/spend cap.
- Connect lead-capture backend (Supabase/Neon) + transactional email (Resend).
- Stored shareable report URL per result with dynamically generated OG image.
- Scaling to 10,000 reports/day: static frontend on CDN, stateless serverless
  functions, reports as rows keyed by slug, OG images cached at the edge;
  the cost engine is pure and runs identically on client and server.
