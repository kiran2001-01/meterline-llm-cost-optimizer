import { describe, expect, it } from 'vitest';
import {
  MAX_INTAKE_LINES,
  parseWorkloadTextLocally,
  validateIntakePayload,
} from './intake';
import { decodeReport, encodeReport } from './share';
import type { WorkloadLine } from './engine';

const validLine = {
  modelId: 'claude-opus-5-6',
  requestsPerMonth: 100_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskType: 'chat',
  quality: 'good',
  repeatedPrefixPct: 60,
  delayablePct: 30,
  inferredFields: ['delayablePct'],
};

describe('LLM-output validation (intake schema)', () => {
  it('accepts a well-formed payload and reports inferred fields', () => {
    const r = validateIntakePayload({ lines: [validLine] });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.lines).toHaveLength(1);
      expect(r.lines[0].modelId).toBe('claude-opus-5-6');
      expect(r.inferred[r.lines[0].id]).toEqual(['delayablePct']);
    }
  });

  it('rejects unknown models, bad enums and out-of-range numbers', () => {
    const r = validateIntakePayload({
      lines: [
        {
          ...validLine,
          modelId: 'gpt-99-ultra',
          taskType: 'poetry',
          quality: 'perfect',
          requestsPerMonth: -5,
          repeatedPrefixPct: 140,
        },
      ],
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.join(' ')).toMatch(/not a known model/);
      expect(r.errors.join(' ')).toMatch(/not a known task type/);
      expect(r.errors.join(' ')).toMatch(/outside the allowed range/);
    }
  });

  it('rejects malformed payloads (non-object, missing/empty/oversized lines)', () => {
    expect(validateIntakePayload('just text').ok).toBe(false);
    expect(validateIntakePayload({}).ok).toBe(false);
    expect(validateIntakePayload({ lines: [] }).ok).toBe(false);
    expect(
      validateIntakePayload({ lines: Array(MAX_INTAKE_LINES + 1).fill(validLine) }).ok,
    ).toBe(false);
    expect(
      validateIntakePayload({ lines: [{ ...validLine, avgInputTokens: 'lots' }] }).ok,
    ).toBe(false);
  });
});

describe('local fallback parser (AI off)', () => {
  it('extracts model, volume, tokens and task from plain English', () => {
    const payload = parseWorkloadTextLocally(
      'We run a support chatbot on Claude Opus, about 100k requests per month, ' +
        '2000 input tokens and 500 output tokens each. 60% repeated prefix, ' +
        '30% can wait overnight.',
    );
    const r = validateIntakePayload(payload);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.lines[0].modelId).toBe('claude-opus-5-6');
      expect(r.lines[0].requestsPerMonth).toBe(100_000);
      expect(r.lines[0].avgInputTokens).toBe(2_000);
      expect(r.lines[0].avgOutputTokens).toBe(500);
      expect(r.lines[0].taskType).toBe('chat');
      expect(r.lines[0].repeatedPrefixPct).toBe(60);
      expect(r.lines[0].delayablePct).toBe(30);
    }
  });

  it('marks unstated fields as inferred instead of pretending to know them', () => {
    const payload = parseWorkloadTextLocally('We use an LLM for summarisation.');
    expect(payload.lines[0].taskType).toBe('summarisation');
    expect(payload.lines[0].inferredFields).toContain('modelId');
    expect(payload.lines[0].inferredFields).toContain('requestsPerMonth');
    expect(validateIntakePayload(payload).ok).toBe(true);
  });
});

describe('shareable report link', () => {
  it('round-trips a workload and rejects tampered payloads', () => {
    const lines: WorkloadLine[] = [
      { id: 'x', ...validLine, taskType: 'chat', quality: 'good' },
    ];
    const decoded = decodeReport(encodeReport(lines));
    expect(decoded).toHaveLength(1);
    expect(decoded?.[0].requestsPerMonth).toBe(100_000);
    expect(decodeReport('not-valid-base64!!!')).toBeNull();
    expect(decodeReport(encodeReport([]))).toBeNull();
  });
});
