import { describe, expect, it } from 'vitest';
import { CSV_TEMPLATE, MAX_CSV_CHARS, parseUsageCsv, splitCsvRows } from './csv';

describe('usage CSV import (Day 4)', () => {
  it('imports the template: model names and ids, all fields read', () => {
    const result = parseUsageCsv(CSV_TEMPLATE);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines).toHaveLength(2);
    expect(result.lines[0].modelId).toBe('claude-opus-5-6');
    expect(result.lines[0].requestsPerMonth).toBe(100_000);
    expect(result.lines[1].modelId).toBe('gpt-6.1-terra');
    expect(result.lines[1].taskType).toBe('classification');
    expect(result.lines[1].quality).toBe('cheapest');
    expect(Object.values(result.inferred).flat()).toHaveLength(0);
  });

  it('handles quoted commas, k/m suffixes, % signs and task/quality synonyms', () => {
    const csv = [
      'model,requests_per_month,avg_input_tokens,avg_output_tokens,task_type,quality,repeated_prefix_pct,delayable_pct',
      '"Claude Sonnet 5.6","100k","2,000",500,summarization,good enough,60%,30%',
      'DeepSeek V4 Pro,1.5m,800,200,code generation,must stay frontier,0,0',
    ].join('\r\n');
    const result = parseUsageCsv(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0].requestsPerMonth).toBe(100_000);
    expect(result.lines[0].avgInputTokens).toBe(2_000);
    expect(result.lines[0].taskType).toBe('summarisation');
    expect(result.lines[0].repeatedPrefixPct).toBe(60);
    expect(result.lines[1].requestsPerMonth).toBe(1_500_000);
    expect(result.lines[1].quality).toBe('frontier');
  });

  it('missing optional columns default conservatively and are marked inferred', () => {
    const csv = [
      'model,requests_per_month,avg_input_tokens,avg_output_tokens',
      'gpt-6-luna,50000,1000,250',
    ].join('\n');
    const result = parseUsageCsv(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // 0% caching/batch: missing data must not invent savings.
    expect(result.lines[0].repeatedPrefixPct).toBe(0);
    expect(result.lines[0].delayablePct).toBe(0);
    const inferred = Object.values(result.inferred).flat();
    expect(inferred).toContain('repeatedPrefixPct');
    expect(inferred).toContain('delayablePct');
    expect(inferred).toContain('taskType');
    expect(inferred).toContain('quality');
  });

  it('rejects the whole import on a bad row — no silent partial import', () => {
    const csv = [
      'model,requests_per_month,avg_input_tokens,avg_output_tokens',
      'gpt-6-luna,50000,1000,250',
      'not-a-real-model,many,1000,250',
    ].join('\n');
    const result = parseUsageCsv(csv);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.join(' ')).toMatch(/row 3/);
    expect(result.errors.join(' ')).toMatch(/unknown or ambiguous model/);
    expect(result.errors.join(' ')).toMatch(/not a number/);
  });

  it('rejects missing required columns, empty files and oversized input', () => {
    expect(parseUsageCsv('model,requests_per_month\ngpt-6-luna,10').ok).toBe(false);
    expect(parseUsageCsv('').ok).toBe(false);
    expect(parseUsageCsv('x'.repeat(MAX_CSV_CHARS + 1)).ok).toBe(false);
    const tooMany = [
      'model,requests_per_month,avg_input_tokens,avg_output_tokens',
      ...Array.from({ length: 11 }, () => 'gpt-6-luna,1000,100,50'),
    ].join('\n');
    expect(parseUsageCsv(tooMany).ok).toBe(false);
  });

  it('splitCsvRows honours escaped quotes inside quoted fields', () => {
    expect(splitCsvRows('a,"b ""quoted"", c",d\n1,2,3')).toEqual([
      ['a', 'b "quoted", c', 'd'],
      ['1', '2', '3'],
    ]);
  });
});

describe('usage CSV export (Day 5)', () => {
  it('round-trips: exported CSV re-imports to the same workload, nothing inferred', async () => {
    const { exportUsageCsv } = await import('./csv');
    const lines = [
      {
        id: 'line-1', modelId: 'claude-opus-5-6', requestsPerMonth: 100_000,
        avgInputTokens: 2_000, avgOutputTokens: 500, taskType: 'chat' as const,
        quality: 'good' as const, repeatedPrefixPct: 60, delayablePct: 30,
      },
      {
        id: 'line-2', modelId: 'gpt-6-luna', requestsPerMonth: 5_000,
        avgInputTokens: 800, avgOutputTokens: 120, taskType: 'classification' as const,
        quality: 'cheapest' as const, repeatedPrefixPct: 0, delayablePct: 90,
      },
    ];
    const result = parseUsageCsv(exportUsageCsv(lines));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines.map(({ id: _id, ...rest }) => rest)).toEqual(
      lines.map(({ id: _id, ...rest }) => rest),
    );
    expect(Object.values(result.inferred).flat()).toHaveLength(0);
  });

  it('export contains only workload fields — no personal or report data', async () => {
    const { exportUsageCsv } = await import('./csv');
    const csv = exportUsageCsv([{
      id: 'x', modelId: 'gpt-6-luna', requestsPerMonth: 10, avgInputTokens: 100,
      avgOutputTokens: 50, taskType: 'rag', quality: 'frontier',
      repeatedPrefixPct: 10, delayablePct: 0,
    }]);
    expect(csv).not.toMatch(/@|email|company|\$/i);
    expect(csv.trim().split('\n')).toHaveLength(2);
  });
});
