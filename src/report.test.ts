import { describe, expect, it } from 'vitest';
import { optimise, type WorkloadLine } from './engine';
import { buildReportText } from './report';

const line: WorkloadLine = {
  id: 'l1',
  modelId: 'claude-sonnet-5-6',
  requestsPerMonth: 50_000,
  avgInputTokens: 1_500,
  avgOutputTokens: 400,
  taskType: 'chat',
  quality: 'good',
  repeatedPrefixPct: 40,
  delayablePct: 20,
};

describe('buildReportText', () => {
  it('includes totals, every lever, per-line recommendation and share link', () => {
    const report = optimise([line]);
    const text = buildReportText(report, 'https://example.test/#r=abc');
    expect(text).toContain('Meterline LLM cost report');
    expect(text).toContain('Current monthly spend');
    expect(text).toContain('Model downgrade');
    expect(text).toContain('Committed-capacity discount');
    expect(text).toContain(report.lines[0].currentModel.name);
    expect(text).toContain('https://example.test/#r=abc');
    expect(text).not.toContain('@');
  });

  it('states a near-zero saving honestly instead of dressing it up', () => {
    const report = optimise([
      { ...line, requestsPerMonth: 10, avgInputTokens: 10, avgOutputTokens: 10 },
    ]);
    expect(report.monthlySavings).toBeLessThan(50);
    expect(buildReportText(report)).toContain('already looks efficient');
  });
});
