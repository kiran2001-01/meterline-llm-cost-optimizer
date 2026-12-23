# Pricing sources

All prices USD per 1M tokens, standard/list rate, **checked 2026-12-23** on each
provider's official pricing page. Models whose price could not be verified on an
official page are excluded and noted at the bottom — no price is invented.

## OpenAI — https://developers.openai.com/api/docs/pricing
Short-context standard rates (page also lists higher long-context rates).

| Model | Input | Output | Cached input | Cache write (30m) |
|---|---|---|---|---|
| gpt-6.3-astra | $8.00 | $40.00 | $0.40 | $10.00 |
| gpt-6.2-sol | $2.00 | $10.00 | $0.10 | $2.50 |
| gpt-6.1-terra | $1.00 | $5.00 | $0.05 | $1.25 |
| gpt-6-luna | $0.10 | $0.50 | $0.01 | $0.125 |

Batch/Flex shown at 50% of standard on the pricing page's Flex view
(https://developers.openai.com/api/docs/pricing?latest-pricing=flex).

## Anthropic — https://platform.claude.com/docs/en/about-claude/pricing

| Model | Input | Output | Cache read | Cache write (5m / 1h) | Batch in/out |
|---|---|---|---|---|---|
| Claude Opus 5.6 | $4 | $20 | $0.20 (0.05x) | $5 / $8 | $2 / $10 |
| Claude Sonnet 5.6 | $2 | $10 | $0.10 (0.05x) | $2.50 / $4 | $1 / $5 |
| Claude Haiku 5.5 (prompts ≤100K tokens) | $0.10 | $0.50 | $0.01 | $0.125 / $0.20 | $0.05 / $0.25 |

Haiku 5.5 above 100K prompt tokens: $0.50 input / $2.50 output. Batch API is a
50% discount on input and output (same page).

## Google Gemini — https://ai.google.dev/gemini-api/docs/pricing
Paid tier, standard processing.

| Model | Input | Output | Context caching |
|---|---|---|---|
| Gemini 4 Carbon (`gemini-4-carbon`) | $4.00 | $20.00 | $0.20 |
| Gemini 3.8 Flash (`gemini-3.8-flash`) | $0.75 | $3.75 | $0.075 |
| Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) | $0.30 | $2.50 | $0.03 |

Gemini 3.8 Flash price is through 31 Dec 2026 and doubles 1 Jan 2027 (page
states both). Batch API: 50% cost reduction (same page). Explicit-cache storage
fees ($0.50–$1.00 per 1M tokens/hour on Flash models) are not yet modelled.

## Mistral — https://docs.mistral.ai/inference/pricing

| Model | Input | Cached input | Output |
|---|---|---|---|
| Mistral Large 4 | $0.70 | $0.07 | $2.10 |
| Mistral 5 Flash | $0.21 | $0.025 | $0.60 |
| Mistral Small 4 | $0.15 | — (not listed) | $0.60 |
| Ministral 3 3B | $0.10 | — (not listed) | $0.10 |

No batch rate was stated on this page, so the engine claims no batch discount
for Mistral models (to verify on Day 2 against Mistral batch docs).

## DeepSeek — https://api-docs.deepseek.com/quick_start/pricing/
Only two chat models are listed. Peak hours 01:00–04:00 and 06:00–10:00 UTC
Mon–Fri; off-peak is half. Engine uses **peak** rates (conservative).

| Model | Input (cache miss, peak) | Input (cache hit, peak) | Output (peak) |
|---|---|---|---|
| deepseek-v4-pro | $1.32 | $0.044 | $3.96 |
| deepseek-flash (V4.1 Flash) | $0.30 | $0.006 | $1.20 |

No batch discount claimed.

## Open-weight hosted: Groq
- GPT-OSS 120B: input $0.33, cached input $0.17, output $0.71 —
  https://console.groq.com/docs/model/openai/gpt-oss-120b
- GPT-OSS 20B: input $0.17, cached input $0.09, output $0.36 —
  https://console.groq.com/docs/model/openai/gpt-oss-20b
- Groq Batch API: 50% discount, and it does not stack with prompt-caching
  discounts — https://console.groq.com/docs/batch (this is why the engine
  applies batch only to non-cached cost).

## Excluded (price not verifiable on an official page on 2026-12-23)
- **Llama 3.1 8B / Llama 3.3 70B on Groq**: deprecated for free/developer tiers
  (shutdown 16 Aug 2026) and enterprise/contact-sales only, no public price —
  https://console.groq.com/docs/changelog. GPT-OSS on Groq is used as the
  open-weight hosted option instead.
- DeepSeek has no distinct mid-tier model listed; only Flash and V4 Pro.
