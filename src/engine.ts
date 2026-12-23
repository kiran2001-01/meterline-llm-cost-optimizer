import { MODELS, modelById, type ModelPrice, type QualityTier } from './models';

export type TaskType =
  | 'chat'
  | 'classification'
  | 'summarisation'
  | 'code'
  | 'rag'
  | 'agentic';

export type QualityRequirement = 'frontier' | 'good' | 'cheapest';

export interface WorkloadLine {
  id: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** % of input tokens that are a repeated prefix (0-100) */
  repeatedPrefixPct: number;
  /** % of requests that can wait up to 24h (0-100) */
  delayablePct: number;
}

export interface LeverBreakdown {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  committed: number;
}

export interface LineResult {
  line: WorkloadLine;
  currentModel: ModelPrice;
  recommendedModel: ModelPrice;
  routingModel: ModelPrice | null;
  easyShare: number;
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  levers: LeverBreakdown;
  reason: string;
  topAlternatives: { model: ModelPrice; monthly: number }[];
}

/**
 * Share of requests assumed "easy" (routable to a small model) per task type.
 * Assumption, stated in the UI: most classification/extraction is formulaic,
 * while agentic/code work mostly needs the stronger model. Day 2: validate
 * against customer conversations.
 */
export const EASY_SHARE: Record<TaskType, number> = {
  classification: 0.8,
  summarisation: 0.6,
  chat: 0.5,
  rag: 0.4,
  code: 0.3,
  agentic: 0.2,
};

const REQUIRED_TIER: Record<QualityRequirement, QualityTier> = {
  frontier: 3,
  good: 2,
  cheapest: 1,
};

/** Meterline committed-capacity discount, flat 20% off list (assignment spec). */
export const COMMITTED_DISCOUNT = 0.2;

const clampPct = (v: number) => Math.min(100, Math.max(0, Number.isFinite(v) ? v : 0));

/** Monthly list-price cost of a line's full volume on one model. */
export function monthlyCost(line: WorkloadLine, model: ModelPrice): number {
  const inM = (line.requestsPerMonth * line.avgInputTokens) / 1e6;
  const outM = (line.requestsPerMonth * line.avgOutputTokens) / 1e6;
  return inM * model.inputPerM + outM * model.outputPerM;
}

function cheapestAtOrAbove(line: WorkloadLine, minTier: QualityTier): ModelPrice {
  const candidates = MODELS.filter((m) => m.tier >= minTier);
  return candidates.reduce((best, m) =>
    monthlyCost(line, m) < monthlyCost(line, best) ? m : best,
  );
}

interface Segment {
  model: ModelPrice;
  share: number; // fraction of the line's volume
}

/**
 * Cost of segments after prompt caching. Repeated-prefix input tokens are
 * billed at the cache-read rate where published (cache-write cost assumed
 * amortised across many requests — see ARCHITECTURE.md). Returns total and
 * the non-cached portion (output + uncached input), which is the only part
 * batch discounts are applied to, so caching and batch never double-count
 * the same tokens.
 */
function costWithCaching(
  line: WorkloadLine,
  segments: Segment[],
): { total: number; batchableBase: number } {
  const prefixShare = clampPct(line.repeatedPrefixPct) / 100;
  let total = 0;
  let batchableBase = 0;
  for (const seg of segments) {
    const inM = (line.requestsPerMonth * line.avgInputTokens * seg.share) / 1e6;
    const outM = (line.requestsPerMonth * line.avgOutputTokens * seg.share) / 1e6;
    const cacheRate = seg.model.cacheReadPerM;
    const cachedInM = cacheRate === null ? 0 : inM * prefixShare;
    const freshInM = inM - cachedInM;
    const freshCost = freshInM * seg.model.inputPerM + outM * seg.model.outputPerM;
    total += freshCost + (cacheRate === null ? 0 : cachedInM * cacheRate);
    batchableBase += freshCost;
  }
  return { total, batchableBase };
}

/**
 * Lever order (each lever acts only on what the previous levers left, so
 * contributions sum exactly to total savings — no double-counting):
 * 1. Downgrade to cheapest model meeting the quality tier (full volume).
 * 2. Routing: easy share moves to cheapest small model (skipped if the user
 *    requires frontier quality, or if it would not be cheaper).
 * 3. Prompt caching on the repeated-prefix share of input tokens.
 * 4. Batch discount on the delayable share of the non-cached cost only.
 * 5. Committed capacity: flat 20% off the remaining total.
 */
export function optimiseLine(line: WorkloadLine): LineResult {
  const currentModel = modelById(line.modelId);
  const currentMonthly = monthlyCost(line, currentModel);

  // 1. Downgrade — never recommend something more expensive than current
  let recommended = cheapestAtOrAbove(line, REQUIRED_TIER[line.quality]);
  if (monthlyCost(line, recommended) > currentMonthly) recommended = currentModel;
  const afterDowngrade = monthlyCost(line, recommended);

  // 2. Routing
  const easyShare = line.quality === 'frontier' ? 0 : EASY_SHARE[line.taskType];
  let routingModel: ModelPrice | null = null;
  let segments: Segment[] = [{ model: recommended, share: 1 }];
  if (easyShare > 0) {
    const small = cheapestAtOrAbove(line, 1);
    if (monthlyCost(line, small) < afterDowngrade) {
      routingModel = small;
      segments = [
        { model: recommended, share: 1 - easyShare },
        { model: small, share: easyShare },
      ];
    }
  }
  const afterRouting = segments.reduce(
    (sum, s) => sum + monthlyCost(line, s.model) * s.share,
    0,
  );

  // 3. Caching
  const { total: afterCaching, batchableBase } = costWithCaching(line, segments);

  // 4. Batch — delayable share of non-cached cost, weighted by segment rate
  const delayableShare = clampPct(line.delayablePct) / 100;
  const weightedBatchRate =
    batchableBase > 0
      ? segments.reduce((sum, s) => {
          const segFresh =
            costWithCaching(line, [s]).batchableBase;
          return sum + (segFresh / batchableBase) * s.model.batchDiscount;
        }, 0)
      : 0;
  const batchSavings = batchableBase * delayableShare * weightedBatchRate;
  const afterBatch = afterCaching - batchSavings;

  // 5. Committed capacity
  const optimisedMonthly = afterBatch * (1 - COMMITTED_DISCOUNT);

  const levers: LeverBreakdown = {
    downgrade: currentMonthly - afterDowngrade,
    routing: afterDowngrade - afterRouting,
    caching: afterRouting - afterCaching,
    batch: batchSavings,
    committed: afterBatch - optimisedMonthly,
  };

  const topAlternatives = MODELS.filter(
    (m) => m.tier >= REQUIRED_TIER[line.quality],
  )
    .map((model) => ({ model, monthly: monthlyCost(line, model) }))
    .sort((a, b) => a.monthly - b.monthly)
    .slice(0, 3);

  const reason =
    recommended.id === currentModel.id && !routingModel
      ? `${currentModel.name} is already the cheapest model meeting your quality bar; savings come from caching, batch and committed capacity.`
      : `${recommended.name} meets your ${line.quality} quality bar at a lower list price than ${currentModel.name}` +
        (routingModel
          ? `, and ${Math.round(easyShare * 100)}% of ${line.taskType} requests are assumed easy enough for ${routingModel.name}.`
          : '.');

  return {
    line,
    currentModel,
    recommendedModel: recommended,
    routingModel,
    easyShare: routingModel ? easyShare : 0,
    currentMonthly,
    optimisedMonthly,
    monthlySavings: currentMonthly - optimisedMonthly,
    levers,
    reason,
    topAlternatives,
  };
}

export interface Report {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  levers: LeverBreakdown;
}

export function optimise(lines: WorkloadLine[]): Report {
  const results = lines.map(optimiseLine);
  const sum = (f: (r: LineResult) => number) => results.reduce((a, r) => a + f(r), 0);
  const monthlySavings = sum((r) => r.monthlySavings);
  return {
    lines: results,
    currentMonthly: sum((r) => r.currentMonthly),
    optimisedMonthly: sum((r) => r.optimisedMonthly),
    monthlySavings,
    annualSavings: monthlySavings * 12,
    levers: {
      downgrade: sum((r) => r.levers.downgrade),
      routing: sum((r) => r.levers.routing),
      caching: sum((r) => r.levers.caching),
      batch: sum((r) => r.levers.batch),
      committed: sum((r) => r.levers.committed),
    },
  };
}
