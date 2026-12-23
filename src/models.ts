export type QualityTier = 1 | 2 | 3; // 1 small, 2 mid, 3 frontier (provider positioning, see MODEL_TIERS.md)

export interface ModelPrice {
  id: string;
  provider: string;
  name: string;
  tier: QualityTier;
  /** USD per 1M tokens, standard/list rate checked 2026-12-23 (see PRICING_SOURCES.md) */
  inputPerM: number;
  outputPerM: number;
  /** USD per 1M cached-input (cache read/hit) tokens; null = not published on the official page checked */
  cacheReadPerM: number | null;
  /** Fraction off list for batch/async where the official page states it; 0 = not claimed */
  batchDiscount: number;
  note?: string;
}

export const MODELS: ModelPrice[] = [
  // OpenAI — short-context standard rates; second figure on page is long-context
  { id: 'gpt-6.3-astra', provider: 'OpenAI', name: 'GPT-6.3 Astra', tier: 3, inputPerM: 8, outputPerM: 40, cacheReadPerM: 0.4, batchDiscount: 0.5 },
  { id: 'gpt-6.2-sol', provider: 'OpenAI', name: 'GPT-6.2 Sol', tier: 3, inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1, batchDiscount: 0.5 },
  { id: 'gpt-6.1-terra', provider: 'OpenAI', name: 'GPT-6.1 Terra', tier: 2, inputPerM: 1, outputPerM: 5, cacheReadPerM: 0.05, batchDiscount: 0.5 },
  { id: 'gpt-6-luna', provider: 'OpenAI', name: 'GPT-6 Luna', tier: 1, inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, batchDiscount: 0.5 },
  // Anthropic
  { id: 'claude-opus-5-6', provider: 'Anthropic', name: 'Claude Opus 5.6', tier: 3, inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2, batchDiscount: 0.5 },
  { id: 'claude-sonnet-5-6', provider: 'Anthropic', name: 'Claude Sonnet 5.6', tier: 2, inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1, batchDiscount: 0.5 },
  { id: 'claude-haiku-5-5', provider: 'Anthropic', name: 'Claude Haiku 5.5', tier: 1, inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, batchDiscount: 0.5, note: 'Rate for prompts up to 100K tokens; $0.50/$2.50 above that.' },
  // Google Gemini (paid tier, standard)
  { id: 'gemini-4-carbon', provider: 'Google', name: 'Gemini 4 Carbon', tier: 3, inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2, batchDiscount: 0.5 },
  { id: 'gemini-3.8-flash', provider: 'Google', name: 'Gemini 3.8 Flash', tier: 2, inputPerM: 0.75, outputPerM: 3.75, cacheReadPerM: 0.075, batchDiscount: 0.5, note: 'Price through 31 Dec 2026; doubles 1 Jan 2027.' },
  { id: 'gemini-3.5-flash-lite', provider: 'Google', name: 'Gemini 3.5 Flash-Lite', tier: 1, inputPerM: 0.3, outputPerM: 2.5, cacheReadPerM: 0.03, batchDiscount: 0.5 },
  // Mistral (batch rate not stated on the official pricing page checked, so not claimed)
  { id: 'mistral-large-4', provider: 'Mistral', name: 'Mistral Large 4', tier: 3, inputPerM: 0.7, outputPerM: 2.1, cacheReadPerM: 0.07, batchDiscount: 0 },
  { id: 'mistral-5-flash', provider: 'Mistral', name: 'Mistral 5 Flash', tier: 2, inputPerM: 0.21, outputPerM: 0.6, cacheReadPerM: 0.025, batchDiscount: 0 },
  { id: 'mistral-small-4', provider: 'Mistral', name: 'Mistral Small 4', tier: 1, inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: null, batchDiscount: 0 },
  { id: 'ministral-3-3b', provider: 'Mistral', name: 'Ministral 3 3B', tier: 1, inputPerM: 0.1, outputPerM: 0.1, cacheReadPerM: null, batchDiscount: 0 },
  // DeepSeek — peak rates used (off-peak is half); only two chat models listed, no distinct mid tier
  { id: 'deepseek-v4-pro', provider: 'DeepSeek', name: 'DeepSeek V4 Pro', tier: 3, inputPerM: 1.32, outputPerM: 3.96, cacheReadPerM: 0.044, batchDiscount: 0, note: 'Peak rate; off-peak is half.' },
  { id: 'deepseek-flash', provider: 'DeepSeek', name: 'DeepSeek V4.1 Flash', tier: 1, inputPerM: 0.3, outputPerM: 1.2, cacheReadPerM: 0.006, batchDiscount: 0, note: 'Peak rate; off-peak is half.' },
  // Open-weight hosted on Groq (Llama on Groq is enterprise/contact-sales, no public price — excluded)
  { id: 'groq-gpt-oss-120b', provider: 'Groq (open-weight)', name: 'GPT-OSS 120B on Groq', tier: 2, inputPerM: 0.33, outputPerM: 0.71, cacheReadPerM: 0.17, batchDiscount: 0.5 },
  { id: 'groq-gpt-oss-20b', provider: 'Groq (open-weight)', name: 'GPT-OSS 20B on Groq', tier: 1, inputPerM: 0.17, outputPerM: 0.36, cacheReadPerM: 0.09, batchDiscount: 0.5 },
];

export const modelById = (id: string): ModelPrice =>
  MODELS.find((m) => m.id === id) ?? MODELS[0];
