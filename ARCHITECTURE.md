# Architecture

## Stack choice
React + Vite + TypeScript, Tailwind CSS for styling, Vitest for tests.
React/TypeScript is the stack I know best (MERN background), Vite gives a fast
static build that deploys anywhere (Vercel/Netlify/Cloudflare Pages), and
TypeScript keeps the cost engine's money maths type-safe. No dashboard template
or website builder; the UI is hand-built components. The whole Day-1 app is a
static site — no backend, no login, no secrets in the client.

## Data flow (Day 1)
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

## Planned (Days 2–5, not built yet)
- Plain-English intake: serverless endpoint calling an LLM with structured
  JSON output, schema-validated in code, manual-form fallback. LLM key stays
  server-side; per-IP rate limit, max input length, hard daily spend cap
  (visitor must not be able to run up more than $5/day).
- Lead capture + real backend (Supabase/Neon) + transactional email (Resend).
- Shareable report URL per result with dynamically generated OG image.
- Scaling to 10,000 reports/day: static frontend on CDN, stateless serverless
  functions, reports as rows keyed by slug, OG images cached at the edge;
  the cost engine is pure and runs identically on client and server.
