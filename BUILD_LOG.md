# Build log

## Day 1 — 2026-12-23
- Hours: ~1.5 (AI-assisted build session; Sai Kiran to confirm/adjust his own hours)
- Shipped: React + Vite + TypeScript + Tailwind scaffold; verified official
  pricing for 18 models across OpenAI, Anthropic, Google, Mistral, DeepSeek and
  Groq open-weight (PRICING_SOURCES.md); pure-TypeScript cost engine with five
  levers (downgrade, routing, caching, batch, committed 20%) applied in a
  documented order with no double-counting; multi-line workload form with
  localStorage persistence; results UI with current vs optimised spend, annual
  savings, lever bar chart and per-line recommendations; 7 engine tests
  (including lever-sum = total savings proof); CI workflow; first docs
  (README, ARCHITECTURE, MODEL_TIERS draft, PRICING_SOURCES).
- Learned: model line-ups and prices move fast — several models I expected
  (GPT-5 family, Llama on Groq self-serve) are deprecated/enterprise-only as of
  Dec 2026, so every price must be re-verified on the official page, and
  excluded when it cannot be. Groq explicitly does not stack batch and caching
  discounts, which shaped the engine's lever order.
- Stuck: GitHub repo creation and first deploy need Sai Kiran's accounts, so
  they are queued as the next step rather than done today. Llama hosted pricing
  could not be verified publicly (enterprise only on Groq).
- Tomorrow: create public GitHub repo + push, deploy first live URL
  (Vercel/Netlify), benchmark sources for MODEL_TIERS, start plain-English
  intake design, and Sai Kiran starts finding 3 people who pay for LLM APIs.

## Day 2 — 2026-12-24
- Hours: AI-assisted build session (Sai Kiran to confirm/adjust his own hours)
- Shipped: public GitHub repo pushed (done late 23 Dec IST) and first live
  deploy to GitHub Pages via a deploy workflow on push to main
  (https://kiran2001-01.github.io/meterline-llm-cost-optimizer/);
  plain-English intake UI with JSON schema validation in code
  (`src/intake.ts`: known model ids/enums, bounded numbers, reject-not-clamp,
  inferred fields marked for review), 8s-timeout attempt at the planned
  serverless LLM endpoint with a clearly-labelled deterministic on-device
  fallback parser and manual-form fallback; shareable report link encoding
  the workload in the URL hash (validated on decode, no personal data) plus
  static OG/Twitter tags; MODEL_TIERS cross-checked against LMArena and
  Artificial Analysis public leaderboards with per-task guidance and honest
  gaps; PROMPTS.md written; test suite grown 7 -> 13 (3 LLM-output
  validation, 2 fallback-parser, 1 share-link).
- Learned: leaderboard scores for the same model differ by index version,
  effort setting and date (e.g. GPT-6.3 Astra 61 vs 64 across Artificial
  Analysis versions), so tiers can only be defended as bands with dated
  sources, not precise equivalences. DeepSeek V4 Pro sits well below
  Astra/Carbon on LMArena despite being DeepSeek's flagship.
- Stuck: no LLM API key and no Vercel/Netlify account connected yet, so the
  live LLM intake endpoint, lead capture and dynamic OG images still need
  Sai Kiran's account/key decisions; GitHub Pages hosts the static app
  meanwhile. Customer conversations still need Sai Kiran to send outreach.
- Tomorrow: lead capture + backend/email design or implementation, dynamic
  OG/share polish, Lighthouse check, GTM/unit-economics drafts, follow up
  customer-conversation replies.
- Evening update (same Day 2, 24 Dec): Sai Kiran asked to complete as much
  as possible today. Shipped additionally: lead-capture UI after results
  (segment-aware heading, validated email/company/role/spend band in
  `src/lead.ts`, tries planned `POST /api/leads`, otherwise localStorage
  queue with honest "no email sent yet" message); GTM.md (~500 words),
  UNIT_ECONOMICS.md (~490 words with stated-assumption maths),
  LANDING_COPY.md, METRICS.md (~340 words), RETRO.md draft (5 questions,
  150-400 words each, AI use disclosed, to finalise before submission);
  tests 13 -> 15. Not completable today, by rule or by reality: commits on
  25/26/27 Dec (five-distinct-days rule), 3 real customer conversations,
  connected backend/email/dynamic OG (needs accounts/key), screenshots/demo
  video and Lighthouse (no browser tooling in build environment), and the
  submission form itself. CUSTOMER_CONVERSATIONS.md remains an honest
  placeholder.

## Day 3 — 2026-12-25
- Hours: AI-assisted build session (Sai Kiran to confirm/adjust his own hours)
- Shipped: downloadable savings report (`src/report.ts` + "Download report
  (.md)" button) — totals, lever-by-lever breakdown, per-line
  recommendations and the shareable link in one portable Markdown file the
  user can forward to whoever owns the LLM bill. Built only from the
  computed report, so no email/company data can leak into it; a near-zero
  saving is stated honestly. Tests 15 -> 17. Commit `c226168`, pushed;
  commit days 23/24/25 locked in.
- Learned: the share link reproduces the report, but a file is what people
  actually forward internally; this is the artefact a champion sends their
  manager.
- Stuck: same blockers as Day 2 — 3 real customer conversations need Sai
  Kiran's outreach (Christmas Day replies are slow), and the connected
  backend/email/dynamic OG/live LLM endpoint still need account/key
  decisions. No browser/screenshot tooling in the build environment, so
  screenshots/demo video and Lighthouse still cannot be captured here.
- Tomorrow: one more genuine improvement for the Day 4 commit, keep pushing
  customer-conversation outreach, prepare the submission pack.

## Day 4 — 2026-12-26
- Hours: AI-assisted build session (Sai Kiran to confirm/adjust his own hours)
- Shipped: usage CSV import (assignment bonus feature) — `src/csv.ts` parses
  a CSV entirely in the browser (nothing uploaded): quoted fields/CRLF,
  header aliases, model resolution by id/name/unique fragment, `100k`/`1.5m`/
  `60%` numbers, task/quality synonyms; required columns model,
  requests/month, avg input/output tokens; optional task/quality/
  repeated-prefix %/delayable %. A bad row rejects the whole import with
  row-numbered errors (no silent partial import), and the result passes
  through the same schema validator as LLM intake output. Missing optional
  columns default conservatively (0% caching/batch, so missing data cannot
  invent savings) and are marked inferred for review. UI: file picker +
  downloadable template (`meterline-usage-template.csv`). Tests 17 -> 23
  (6 CSV tests). Also completed the Day 3 build-log entry in the required
  Day/Hours/Shipped/Learned/Stuck/Tomorrow format.
- Learned: real usage exports rarely match the form's field names, so header
  aliases and number suffixes matter more than the parser itself; and the
  honest-defaults choice (0% instead of the form's 50%/20%) is the
  difference between "estimate" and "invented savings" when data is absent.
- Stuck: screenshots/demo video and Lighthouse still need a real browser —
  none is available in this build environment, so they remain for capture
  from the live URL before submission (no mock images). Customer
  conversations still depend on Sai Kiran's outreach replies;
  CUSTOMER_CONVERSATIONS.md remains an honest placeholder. Connected
  backend/email/dynamic OG/live LLM endpoint still need account/key
  decisions.
- Tomorrow (Day 5, deadline 27 Dec 11:59 PM IST): final commit, write up
  customer conversations only from real replies, screenshots/demo,
  Lighthouse, final docs check, submit the Google Form.

## Day 5 — 2026-12-27
- Hours: AI-assisted build session (Sai Kiran to confirm/adjust his own hours)
- Shipped: workload CSV export (`exportUsageCsv` in `src/csv.ts` + "Export
  my workload as CSV" button) writing exactly the Day 4 template format, so
  a workload built in the form or from plain-English intake can be saved,
  edited in a spreadsheet, shared, and re-imported with no field loss and
  nothing marked inferred. Tests 23 -> 25 (round-trip equality + export
  contains workload fields only, no personal/report data). Final docs pass:
  README Day 5 status, TESTS.md count, RETRO.md brought up to date (CSV
  import/export shipped; five distinct commit days 23-27 Dec).
- Learned: import without export traps the user's own data in the page;
  the round-trip test is what proves the two directions agree, not eyeballing
  the header row.
- Stuck: unchanged honest gaps — CUSTOMER_CONVERSATIONS.md still awaits 3
  real replies from Sai Kiran's outreach (nothing invented); connected
  backend/email/dynamic OG/live LLM endpoint still need account/key
  decisions; screenshots/demo video and Lighthouse still need capture from
  the live URL (no mock images).
- Tomorrow: submit the Google Form today (27 Dec, deadline 11:59 PM IST)
  with the live URL and repo; after submission, follow up conversation
  replies and connect hosting/backend if the assignment progresses.
