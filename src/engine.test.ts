import { describe, expect, it } from 'vitest';
import { monthlyCost, optimise, optimiseLine, type WorkloadLine } from './engine';
import { modelById } from './models';

const base: WorkloadLine = {
  id: 'l1',
  modelId: 'claude-opus-5-6',
  requestsPerMonth: 100_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskType: 'chat',
  quality: 'good',
  repeatedPrefixPct: 60,
  delayablePct: 30,
};

describe('cost engine', () => {
  it('computes current monthly cost from list prices', () => {
    // 100k * 2000 = 200M input tokens @ $4/M = $800; 100k*500=50M output @ $20/M = $1000
    expect(monthlyCost(base, modelById('claude-opus-5-6'))).toBeCloseTo(1800, 6);
  });

  it('downgrades to a cheaper model meeting the quality tier', () => {
    const r = optimiseLine(base);
    expect(r.recommendedModel.tier).toBeGreaterThanOrEqual(2);
    expect(r.levers.downgrade).toBeGreaterThan(0);
    expect(r.optimisedMonthly).toBeLessThan(r.currentMonthly);
  });

  it('never routes below frontier when frontier quality is required', () => {
    const r = optimiseLine({ ...base, quality: 'frontier' });
    expect(r.routingModel).toBeNull();
    expect(r.levers.routing).toBe(0);
    expect(r.recommendedModel.tier).toBe(3);
  });

  it('caching saves only on the repeated-prefix share', () => {
    const noPrefix = optimiseLine({ ...base, repeatedPrefixPct: 0 });
    const withPrefix = optimiseLine({ ...base, repeatedPrefixPct: 60 });
    expect(noPrefix.levers.caching).toBeCloseTo(0, 6);
    expect(withPrefix.levers.caching).toBeGreaterThan(0);
  });

  it('batch savings are zero when nothing is delayable', () => {
    const r = optimiseLine({ ...base, delayablePct: 0 });
    expect(r.levers.batch).toBeCloseTo(0, 6);
  });

  it('lever contributions sum exactly to total savings (no double-counting)', () => {
    const report = optimise([
      base,
      { ...base, id: 'l2', modelId: 'gpt-6.3-astra', taskType: 'classification', quality: 'cheapest', repeatedPrefixPct: 90, delayablePct: 100 },
      { ...base, id: 'l3', modelId: 'gemini-4-carbon', taskType: 'agentic', quality: 'frontier', repeatedPrefixPct: 40, delayablePct: 10 },
    ]);
    const leverSum =
      report.levers.downgrade +
      report.levers.routing +
      report.levers.caching +
      report.levers.batch +
      report.levers.committed;
    expect(leverSum).toBeCloseTo(report.monthlySavings, 6);
    expect(report.currentMonthly - report.optimisedMonthly).toBeCloseTo(report.monthlySavings, 6);
    expect(report.annualSavings).toBeCloseTo(report.monthlySavings * 12, 6);
    for (const r of report.lines) {
      const s =
        r.levers.downgrade + r.levers.routing + r.levers.caching + r.levers.batch + r.levers.committed;
      expect(s).toBeCloseTo(r.monthlySavings, 6);
      expect(r.optimisedMonthly).toBeGreaterThanOrEqual(0);
    }
  });

  it('does not invent savings for an already-cheapest workload beyond committed discount', () => {
    const cheap: WorkloadLine = {
      ...base,
      modelId: 'ministral-3-3b',
      quality: 'cheapest',
      repeatedPrefixPct: 0,
      delayablePct: 0,
    };
    const r = optimiseLine(cheap);
    expect(r.levers.downgrade).toBeCloseTo(0, 6);
    expect(r.levers.routing).toBeCloseTo(0, 6);
    expect(r.levers.caching).toBeCloseTo(0, 6);
    expect(r.levers.batch).toBeCloseTo(0, 6);
    // only the flat 20% committed-capacity lever remains
    expect(r.optimisedMonthly).toBeCloseTo(r.currentMonthly * 0.8, 6);
  });
});
