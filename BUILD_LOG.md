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
