# Model tiers

Status (Day 2, 24 Dec 2026): tiers follow each provider's own positioning
(flagship / mid / smallest) from official pages checked 2026-12-23 (see
PRICING_SOURCES.md), cross-checked against public leaderboards below.
Cross-provider equivalence within a tier is approximate — leaderboards
disagree by a few points and measure different things, so tiers are quality
*bands* for cost comparison, not a claim that two models in a tier are
identical.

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

## Public leaderboard cross-check (checked 2026-12-24)

Sources are public leaderboards/summaries of them; scores move weekly and
differ by effort setting and index version, so only the ordering/banding is
used here, never a precise equivalence claim.

- **LMArena Text Arena** (human head-to-head votes; leaderboard dated
  20-21 Dec 2026): GPT-6.3 Astra top (~1552), Gemini 4 Carbon second
  (~1528) — consistent with both in tier 3. DeepSeek V4 Pro appears far
  lower (~1464, rank ~66 in one published summary), so its tier-3 placement
  rests on provider positioning (DeepSeek flagship), not leaderboard parity
  with Astra/Carbon; flagged as the weakest tier-3 member.
  Summaries read: https://chatjudge.ai/benchmarks/chat/lmarena-text and
  https://www.benchleader.com/benchmarks/lmarena_text (original source
  LMArena, lmarena.ai).
- **Artificial Analysis Intelligence Index** (composite of evaluations;
  v5.1, 19-22 Dec 2026 summaries): GPT-6.3 Astra ~61, Gemini 4 Carbon ~55,
  GPT-6.2 Sol ~54, Claude Sonnet-class ~52, DeepSeek V4.1 Flash ~38,
  Mistral 5 Flash ~37. That ordering supports Astra/Carbon/Sol in tier 3,
  Sonnet-class and Mistral 5 Flash in tier 2, and DeepSeek Flash in tier 1.
  Summaries read: https://trustthebench.com/news/artificial-analysis-intelligence-index-v5-1
  and https://lumichats.com/blog/best-ai-model-right-now-ranked-december-2026
  (original source Artificial Analysis).
- No public leaderboard score was found on 2026-12-24 for several exact
  SKUs in the table (e.g. Mistral Large 4, Ministral 3 3B, GPT-6 Luna,
  Gemini 3.5 Flash-Lite); those tiers remain provider-positioning only and
  are labelled as such rather than given invented scores.

## Per-task reading of the tiers

| Task | Tier guidance | Why |
|---|---|---|
| Chat | Tier 2 usually enough; tier 3 for hardest conversations | LMArena Text measures chat preference; mid models sit a band below frontier, not unusable |
| Classification / extraction | Tier 1 usually enough | Anthropic positions Haiku for classification/extraction/routing; formulaic tasks |
| Summarisation | Tier 1-2 | Mostly extraction + rewriting; tier 2 for long/nuanced documents |
| Code generation | Tier 2-3 | Coding evaluations are part of the Artificial Analysis index; frontier gap is largest here |
| RAG / Q&A | Tier 2 | Retrieval quality dominates; generator needs faithful grounding more than frontier reasoning |
| Agentic / multi-step | Tier 3 | Anthropic positions Opus for long-running agentic work; errors compound across steps |

This guidance informs the routing easy-share assumptions in
`src/engine.ts`; it does not override the user's stated quality requirement,
and "must stay frontier" always blocks routing below tier 3.
