import type { QualityRequirement, TaskType, WorkloadLine } from './engine';
import { MODELS } from './models';

/**
 * Plain-English intake contract.
 *
 * The LLM (server-side, see PROMPTS.md) must return JSON matching
 * IntakePayload. NOTHING from the model is trusted: validateIntakePayload()
 * re-checks every field in code before it can touch the form. On any failure
 * the UI falls back to the manual form with a clear message — the tool works
 * with AI off.
 *
 * Day 2 status: no LLM API key is configured, so the UI first tries the
 * planned serverless endpoint (POST /api/parse-workload) and, when that is
 * unavailable, uses parseWorkloadTextLocally() — a small deterministic
 * on-device parser, clearly labelled as such (it is NOT an LLM). Its output
 * goes through the exact same validator as LLM output would.
 */

export const MAX_INTAKE_CHARS = 2000;
export const MAX_INTAKE_LINES = 10;

const TASK_TYPES: TaskType[] = [
  'chat',
  'classification',
  'summarisation',
  'code',
  'rag',
  'agentic',
];
const QUALITIES: QualityRequirement[] = ['frontier', 'good', 'cheapest'];

/** Bounds for numeric fields; anything outside is rejected, not clamped. */
const BOUNDS = {
  requestsPerMonth: { min: 1, max: 1_000_000_000 },
  avgInputTokens: { min: 1, max: 2_000_000 },
  avgOutputTokens: { min: 0, max: 2_000_000 },
  repeatedPrefixPct: { min: 0, max: 100 },
  delayablePct: { min: 0, max: 100 },
} as const;

export interface IntakeLine {
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  repeatedPrefixPct: number;
  delayablePct: number;
  /** Field names the extractor inferred rather than read from the text. */
  inferredFields: string[];
}

export type IntakeResult =
  | { ok: true; lines: WorkloadLine[]; inferred: Record<string, string[]> }
  | { ok: false; errors: string[] };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function checkNumber(
  value: unknown,
  field: keyof typeof BOUNDS,
  where: string,
  errors: string[],
): number {
  const { min, max } = BOUNDS[field];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    errors.push(`${where}.${field} must be a finite number`);
    return 0;
  }
  if (value < min || value > max) {
    errors.push(`${where}.${field}=${value} is outside the allowed range ${min}–${max}`);
  }
  return value;
}

/**
 * Validate untrusted structured output (from an LLM or the local parser).
 * Returns form-ready WorkloadLines plus which fields were inferred, or a
 * list of human-readable errors for the fallback message.
 */
export function validateIntakePayload(payload: unknown): IntakeResult {
  const errors: string[] = [];
  if (!isRecord(payload) || !Array.isArray(payload.lines)) {
    return { ok: false, errors: ['payload must be an object with a "lines" array'] };
  }
  if (payload.lines.length === 0) errors.push('lines must not be empty');
  if (payload.lines.length > MAX_INTAKE_LINES) {
    errors.push(`lines has ${payload.lines.length} entries; max is ${MAX_INTAKE_LINES}`);
  }

  const modelIds = new Set(MODELS.map((m) => m.id));
  const lines: WorkloadLine[] = [];
  const inferred: Record<string, string[]> = {};

  payload.lines.slice(0, MAX_INTAKE_LINES).forEach((raw, i) => {
    const where = `lines[${i}]`;
    if (!isRecord(raw)) {
      errors.push(`${where} must be an object`);
      return;
    }
    const modelId = raw.modelId;
    if (typeof modelId !== 'string' || !modelIds.has(modelId)) {
      errors.push(`${where}.modelId "${String(modelId)}" is not a known model`);
    }
    if (!TASK_TYPES.includes(raw.taskType as TaskType)) {
      errors.push(`${where}.taskType "${String(raw.taskType)}" is not a known task type`);
    }
    if (!QUALITIES.includes(raw.quality as QualityRequirement)) {
      errors.push(`${where}.quality "${String(raw.quality)}" is not a known quality level`);
    }
    const id = `intake-${i + 1}`;
    lines.push({
      id,
      modelId: typeof modelId === 'string' ? modelId : MODELS[0].id,
      requestsPerMonth: checkNumber(raw.requestsPerMonth, 'requestsPerMonth', where, errors),
      avgInputTokens: checkNumber(raw.avgInputTokens, 'avgInputTokens', where, errors),
      avgOutputTokens: checkNumber(raw.avgOutputTokens, 'avgOutputTokens', where, errors),
      taskType: TASK_TYPES.includes(raw.taskType as TaskType)
        ? (raw.taskType as TaskType)
        : 'chat',
      quality: QUALITIES.includes(raw.quality as QualityRequirement)
        ? (raw.quality as QualityRequirement)
        : 'good',
      repeatedPrefixPct: checkNumber(raw.repeatedPrefixPct, 'repeatedPrefixPct', where, errors),
      delayablePct: checkNumber(raw.delayablePct, 'delayablePct', where, errors),
    });
    if (Array.isArray(raw.inferredFields)) {
      inferred[id] = raw.inferredFields.filter((f): f is string => typeof f === 'string');
    }
  });

  return errors.length > 0 ? { ok: false, errors } : { ok: true, lines, inferred };
}

/** Parse a number like "100k", "1.5 million", "50,000" from free text. */
function parseScaledNumber(text: string, pattern: RegExp): number | null {
  const m = text.match(pattern);
  if (!m) return null;
  const base = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(base)) return null;
  const scale = (m[2] ?? '').toLowerCase();
  if (scale.startsWith('k') || scale.startsWith('thousand')) return base * 1_000;
  if (scale.startsWith('m')) return base * 1_000_000;
  return base;
}

const MODEL_ALIASES: [RegExp, string][] = [
  [/opus/i, 'claude-opus-5-6'],
  [/sonnet/i, 'claude-sonnet-5-6'],
  [/haiku/i, 'claude-haiku-5-5'],
  [/astra/i, 'gpt-6.3-astra'],
  [/\bsol\b/i, 'gpt-6.2-sol'],
  [/terra/i, 'gpt-6.1-terra'],
  [/luna/i, 'gpt-6-luna'],
  [/gemini[^.]*carbon|carbon/i, 'gemini-4-carbon'],
  [/flash-lite/i, 'gemini-3.5-flash-lite'],
  [/gemini|flash/i, 'gemini-3.8-flash'],
  [/mistral large/i, 'mistral-large-4'],
  [/ministral/i, 'ministral-3-3b'],
  [/mistral small/i, 'mistral-small-4'],
  [/mistral/i, 'mistral-5-flash'],
  [/deepseek[^.]*pro/i, 'deepseek-v4-pro'],
  [/deepseek/i, 'deepseek-flash'],
  [/gpt-oss 120|oss-120/i, 'groq-gpt-oss-120b'],
  [/gpt-oss|groq/i, 'groq-gpt-oss-20b'],
  [/claude/i, 'claude-sonnet-5-6'],
  [/gpt|openai/i, 'gpt-6.1-terra'],
];

const TASK_ALIASES: [RegExp, TaskType][] = [
  [/classif|extract|label|tagging/i, 'classification'],
  [/summar/i, 'summarisation'],
  [/\bcode|coding|programming/i, 'code'],
  [/\brag\b|retrieval|q&a|question.answer/i, 'rag'],
  [/agent|multi-step|workflow automation/i, 'agentic'],
  [/chat|support bot|chatbot|conversation/i, 'chat'],
];

/**
 * Deterministic on-device fallback parser (NOT an LLM). Extracts what it can
 * with regexes, marks everything else as inferred with stated defaults, and
 * returns a payload for validateIntakePayload(). Used when the AI endpoint
 * is unavailable so the tool still works with AI off.
 */
export function parseWorkloadTextLocally(text: string): { lines: IntakeLine[] } {
  const lower = text.toLowerCase();
  const inferredFields: string[] = [];

  const modelHit = MODEL_ALIASES.find(([re]) => re.test(text));
  if (!modelHit) inferredFields.push('modelId');
  const taskHit = TASK_ALIASES.find(([re]) => re.test(text));
  if (!taskHit) inferredFields.push('taskType');

  const requests =
    parseScaledNumber(
      lower,
      /([\d][\d,]*\.?\d*)\s*(k|thousand|million|m)?\s*(?:requests|calls|queries|messages|chats)?\s*(?:per|\/)\s*(?:month|mo\b)/,
    ) ??
    parseScaledNumber(lower, /([\d][\d,]*\.?\d*)\s*(k|thousand|million|m)?\s*(?:requests|calls|queries)\b/);
  if (requests === null) inferredFields.push('requestsPerMonth');

  const inputTokens = parseScaledNumber(
    lower,
    /([\d][\d,]*\.?\d*)\s*(k|thousand)?\s*(?:input|prompt)\s*tokens/,
  );
  if (inputTokens === null) inferredFields.push('avgInputTokens');
  const outputTokens = parseScaledNumber(
    lower,
    /([\d][\d,]*\.?\d*)\s*(k|thousand)?\s*(?:output|completion|response)\s*tokens/,
  );
  if (outputTokens === null) inferredFields.push('avgOutputTokens');

  const prefixPct = lower.match(/(\d{1,3})\s*%\s*(?:repeated|same|shared|cached|prefix)/);
  if (!prefixPct) inferredFields.push('repeatedPrefixPct');
  const delayablePct = lower.match(
    /(\d{1,3})\s*%\s*(?:can wait|delayable|batch|overnight|async)/,
  );
  if (!delayablePct) inferredFields.push('delayablePct');

  const quality: QualityRequirement = /frontier|best quality|must stay|highest quality/.test(lower)
    ? 'frontier'
    : /cheapest|lowest cost|budget/.test(lower)
      ? 'cheapest'
      : 'good';
  if (!/frontier|best quality|must stay|highest quality|cheapest|lowest cost|budget|good enough/.test(lower)) {
    inferredFields.push('quality');
  }

  return {
    lines: [
      {
        modelId: modelHit ? modelHit[1] : 'claude-sonnet-5-6',
        requestsPerMonth: requests ?? 50_000,
        avgInputTokens: inputTokens ?? 1_500,
        avgOutputTokens: outputTokens ?? 400,
        taskType: taskHit ? taskHit[1] : 'chat',
        quality,
        repeatedPrefixPct: prefixPct ? Number(prefixPct[1]) : 50,
        delayablePct: delayablePct ? Number(delayablePct[1]) : 20,
        inferredFields,
      },
    ],
  };
}
