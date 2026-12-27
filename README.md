# Meterline — LLM Cost Optimizer

A free, no-login web app for teams paying for LLM APIs: describe your workload
and instantly see your current monthly spend at published list prices, cheaper
suitable models, and the savings available from routing, prompt caching, batch
processing and committed capacity — with every lever shown separately and no
double-counting.

Built for the Credex Web Development Intern assignment (Round 1), 23–27 Dec 2026.

## Status
Day 1 (23 Dec 2026): workload form + cost engine + results UI.
Day 2 (24 Dec 2026): plain-English intake (schema-validated, on-device
fallback until an LLM key is configured), shareable report link, deployed;
lead-capture UI (validated, local queue until backend is connected — the UI
says so, no fake email), GTM / unit-economics / landing-copy / metrics /
retro docs written.
Day 3 (25 Dec 2026): downloadable Markdown savings report.
Day 4 (26 Dec 2026): usage CSV import (parsed in-browser, nothing uploaded;
strict row errors, conservative defaults for missing columns) + template.
Day 5 (27 Dec 2026): export the current workload back to CSV in the same
format (round-trip tested — re-import loses no field and infers nothing),
final docs pass. 25/25 tests passing.
Deployed URL: https://kiran2001-01.github.io/meterline-llm-cost-optimizer/
Screenshots / demo video: _pending — no browser/screenshot tooling was
available in the build environment on 24 Dec; capture 3+ screenshots and a
demo video from the live URL before submission (do not use mock images)._

## Quick start
```bash
npm install
npm run dev      # local dev server
npm test         # vitest unit tests (cost engine)
npm run build    # typecheck + production build
```

## How it works
- `src/models.ts` — 18 models across OpenAI, Anthropic, Google, Mistral,
  DeepSeek and Groq open-weight, prices checked 2026-12-23 on official pages
  (see `PRICING_SOURCES.md`).
- `src/engine.ts` — pure, deterministic cost engine. Lever order: downgrade →
  routing → caching → batch → committed capacity (flat 20%). Each lever acts
  only on what previous levers left; tests prove contributions sum exactly to
  total savings.
- `src/App.tsx` — multi-line workload form (persisted in localStorage) and
  results with lever chart and per-line recommendations.
- `src/intake.ts` — plain-English intake: JSON schema validation for
  structured (LLM) output plus a deterministic on-device fallback parser;
  inferred fields are marked for review (see PROMPTS.md).
- `src/share.ts` — shareable report link encoding the workload in the URL
  hash; decoded through the same validator, no personal data included.
- `src/csv.ts` — usage CSV import/export: header aliases, model resolution,
  quoted-field parsing, whole-import rejection on a bad row, then the same
  schema validation as intake output; export writes the template format so
  a form-built workload round-trips through a spreadsheet unchanged.
- `src/lead.ts` — lead-capture validation (email/company/role/spend band);
  tries planned `POST /api/leads`, otherwise queues in localStorage and the
  UI states plainly that no email was sent yet.

## Decisions (trade-offs)
1. **Static-first, no backend on Day 1** — the calculator must work with the
   AI/backend off; backend (lead capture, shareable reports) comes later in the
   week so deployment risk is removed early.
2. **Peak DeepSeek rates** — conservative; off-peak is half, so real savings
   may be larger, never overstated.
3. **Batch discount only on non-cached cost** — Groq states batch does not
   stack with caching; this avoids double-counting the same tokens.
4. **Cache-write cost amortised** — a prefix write is paid once, reads repeat;
   explicit-cache storage fees are documented as not yet modelled rather than
   guessed.
5. **Unverifiable prices excluded** — Llama on Groq is enterprise-only with no
   public price, so GPT-OSS on Groq is the open-weight option instead of
   inventing a Llama price.

## Docs
ARCHITECTURE.md · BUILD_LOG.md · PRICING_SOURCES.md · MODEL_TIERS.md ·
TESTS.md · PROMPTS.md · GTM.md · UNIT_ECONOMICS.md ·
CUSTOMER_CONVERSATIONS.md · LANDING_COPY.md · METRICS.md · RETRO.md
