# Model tiers (draft — Day 1)

Status: **draft**. Tiers currently follow each provider's own positioning
(flagship / mid / smallest) from its official pricing and model pages checked
2026-12-23 (see PRICING_SOURCES.md). Cross-provider equivalence within a tier
is **not yet benchmark-verified** — Day 2 task: cite public benchmark /
leaderboard sources per task type and adjust.

| Tier | Meaning | Models |
|---|---|---|
| 3 — Frontier | Provider flagship; required when user says "must stay frontier" | GPT-6.3 Astra, GPT-6.2 Sol, Claude Opus 5.6, Gemini 4 Carbon, Mistral Large 4, DeepSeek V4 Pro |
| 2 — Mid | Provider mid model; "good enough" quality bar | GPT-6.1 Terra, Claude Sonnet 5.6, Gemini 3.8 Flash, Mistral 5 Flash, GPT-OSS 120B (Groq) |
| 1 — Small | Provider smallest/cheapest; routing target and "cheapest that works" | GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, Mistral Small 4, Ministral 3 3B, DeepSeek V4.1 Flash, GPT-OSS 20B (Groq) |

Provider positioning evidence (official pages, 2026-12-23):
- Anthropic describes Haiku 5.5 as for "high-volume, latency-sensitive tasks
  such as classification, extraction, and routing", Sonnet 5.6 as "the best
  combination of speed and intelligence", Opus 5.6 for "long-running agentic
  coding and knowledge work" (platform.claude.com pricing page).
- Google describes Gemini 4 Carbon as "our most capable reasoning model" and
  Gemini 3.5 Flash-Lite as "cost-efficient… simple data processing"
  (ai.google.dev pricing page).
- Groq describes GPT-OSS 120B as a flagship open-weight model matching o4-mini
  on many benchmarks (MMLU 90.0%, SWE-Bench Verified 62.4% as stated on its
  Groq model page) and GPT-OSS 20B as the compact/cost-efficient option
  (MMLU 85.3%, SWE-Bench Verified 60.7% as stated there).

TODO (Day 2): per-task tier table (chat, classification/extraction,
summarisation, code, RAG, agentic) with benchmark/leaderboard citations;
re-check whether Mistral Large 4 and DeepSeek V4 Pro belong in tier 3 for
every task or only some.
