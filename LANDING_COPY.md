# Landing copy

Copy as shipped in the app (24 Dec 2026), plus variants to test.

## Hero
- Eyebrow: **METERLINE**
- H1: **What is your LLM bill really costing you?**
- Subhead: Describe your workload. We price it at published list rates
  (checked 23 Dec 2026), then apply model downgrades, routing, prompt
  caching, batch processing and committed capacity — in that order, with no
  double-counting. No login.
- Variants to test: "Your LLM invoice, itemised." / "Find the 40% you're
  overpaying for AI." (only if typical found savings support the number —
  do not ship a claim the engine cannot back per-visitor.)

## Plain-English intake
- Label: **Describe your workload in plain English**
- Example: "Support chatbot on Claude Opus, 100k requests per month, 2000
  input tokens, 500 output tokens, 60% repeated prefix, 30% can wait
  overnight."
- Button: **Fill the form for me**
- Trust line: Extracted fields are schema-validated in code and shown for
  review; if anything fails, the manual form below still works.

## Results
- Cards: **Current monthly spend** / **Optimised monthly spend** /
  **You could save per year** (+ per-month figure).
- High savings (>$1,000/mo): "Savings above $1,000/month — a Meterline
  committed-capacity plan could lock in the 20% lever. Talk to us before
  your next invoice."
- Low savings (<$50/mo), deliberately honest: "Honestly, your workload
  already looks efficient — under $50/month of savings found. We won't
  invent numbers; sign up for price-drop alerts instead."
- Chart heading: **Where the savings come from** (Model downgrade ·
  Routing easy requests · Prompt caching · Batch / delayable · Committed
  capacity 20%).
- Share: **Copy shareable report link** — "The link encodes only models,
  volumes and settings — no email or company data."

## Lead capture (after results, never before)
- Heading by segment: "Lock in these savings with Meterline" (>$1,000/mo) /
  "Save this report by email" ($50–$1,000) / "Get price-drop alerts
  instead" (<$50).
- Subcopy: "Results first, email second — no login needed to see your
  numbers. We only use this to send your report and, for high savings,
  offer a Meterline call."
- Fields: Work email (required) · Company (optional) · Role (optional) ·
  Monthly LLM spend band.
- Button: **Email me this report**
- Honesty note while the backend is unconnected: "Saved on this device
  only — our email backend is not connected yet, so no email has been sent.
  Your shareable report link above works right now." (Remove only when
  sending is real.)

## Footer / assumptions
"Assumptions: list prices checked 23 Dec 2026; routing easy-share by task
type (classification 80%, summarisation 60%, chat 50%, RAG 40%, code 30%,
agentic 20%); cache-write cost amortised; batch discount applied only to
non-cached cost; committed capacity is a flat 20% off the remaining total."

## Voice rules
Numbers before adjectives. Say what is assumed. Never invent savings,
testimonials, logos or customer counts. If the tool finds nothing, say so —
that sentence is the brand.
