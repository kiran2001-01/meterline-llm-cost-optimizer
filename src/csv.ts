import type { QualityRequirement, TaskType, WorkloadLine } from './engine';
import {
  MAX_INTAKE_LINES,
  validateIntakePayload,
  type IntakeLine,
  type IntakeResult,
} from './intake';
import { MODELS } from './models';

/**
 * Day 4 bonus feature: usage CSV import.
 *
 * The file is read entirely in the browser — nothing is uploaded. Parsing is
 * deliberately strict: a bad row rejects the whole import (no silent partial
 * import), and the resulting payload still goes through the same schema
 * validator as LLM intake output. Optional columns that are absent get
 * conservative defaults (0% caching / 0% batch, so savings are never invented
 * from missing data) and are marked as inferred for review.
 */

export const MAX_CSV_CHARS = 100_000;

export const CSV_TEMPLATE = [
  'model,requests_per_month,avg_input_tokens,avg_output_tokens,task_type,quality,repeated_prefix_pct,delayable_pct',
  'Claude Opus 5.6,100000,2000,500,chat,good,60,30',
  'gpt-6.1-terra,50000,1200,300,classification,cheapest,40,80',
  '',
].join('\n');

const HEADER_ALIASES: Record<string, string> = {
  model: 'model',
  modelid: 'model',
  currentmodel: 'model',
  requestspermonth: 'requestsPerMonth',
  monthlyrequests: 'requestsPerMonth',
  requests: 'requestsPerMonth',
  callspermonth: 'requestsPerMonth',
  avginputtokens: 'avgInputTokens',
  inputtokens: 'avgInputTokens',
  prompttokens: 'avgInputTokens',
  avgoutputtokens: 'avgOutputTokens',
  outputtokens: 'avgOutputTokens',
  completiontokens: 'avgOutputTokens',
  tasktype: 'taskType',
  task: 'taskType',
  quality: 'quality',
  qualityrequirement: 'quality',
  repeatedprefixpct: 'repeatedPrefixPct',
  repeatedprefixpercent: 'repeatedPrefixPct',
  repeatedprefix: 'repeatedPrefixPct',
  delayablepct: 'delayablePct',
  delayablepercent: 'delayablePct',
  delayable: 'delayablePct',
  batchpct: 'delayablePct',
};

const REQUIRED = ['model', 'requestsPerMonth', 'avgInputTokens', 'avgOutputTokens'] as const;

const normalise = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Split CSV text into rows of fields, honouring quotes and CRLF. */
export function splitCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim());
      field = '';
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

/** Parse "100,000", "100k", "1.5m", "60%" into a number; null if not numeric. */
function parseNumber(raw: string): number | null {
  const m = raw.trim().match(/^\$?([\d][\d,]*\.?\d*)\s*(k|m|%)?$/i);
  if (!m) return null;
  const base = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(base)) return null;
  const suffix = (m[2] ?? '').toLowerCase();
  if (suffix === 'k') return base * 1_000;
  if (suffix === 'm') return base * 1_000_000;
  return base;
}

/** Resolve a model cell by exact id/name, or a unique name fragment. */
function resolveModel(raw: string): string | null {
  const key = normalise(raw);
  if (!key) return null;
  const exact = MODELS.find(
    (m) => normalise(m.id) === key || normalise(m.name) === key ||
      normalise(`${m.provider} ${m.name}`) === key,
  );
  if (exact) return exact.id;
  const partial = MODELS.filter(
    (m) => normalise(m.name).includes(key) || normalise(m.id).includes(key),
  );
  return partial.length === 1 ? partial[0].id : null;
}

function resolveTask(raw: string): TaskType | null {
  const key = normalise(raw);
  if (/^(chat|chatbot|conversation|support)$/.test(key)) return 'chat';
  if (/classif|extract|label|tagging/.test(key)) return 'classification';
  if (/summar/.test(key)) return 'summarisation';
  if (/code|coding|programming/.test(key)) return 'code';
  if (/rag|retrieval|qa|questionanswering/.test(key)) return 'rag';
  if (/agent|multistep/.test(key)) return 'agentic';
  return null;
}

function resolveQuality(raw: string): QualityRequirement | null {
  const key = normalise(raw);
  if (/frontier|best|highest/.test(key)) return 'frontier';
  if (/cheap|lowest|budget/.test(key)) return 'cheapest';
  if (/good|mid|standard/.test(key)) return 'good';
  return null;
}

/**
 * Parse a usage CSV into validated workload lines. Required columns:
 * model, requests_per_month, avg_input_tokens, avg_output_tokens.
 * Optional: task_type, quality, repeated_prefix_pct, delayable_pct.
 */
export function parseUsageCsv(text: string): IntakeResult {
  if (text.length > MAX_CSV_CHARS) {
    return { ok: false, errors: [`CSV is too large (max ${MAX_CSV_CHARS} characters)`] };
  }
  const rows = splitCsvRows(text.replace(/^\uFEFF/, ''));
  if (rows.length < 2) {
    return { ok: false, errors: ['CSV needs a header row and at least one data row'] };
  }

  const headers = rows[0].map((h) => HEADER_ALIASES[normalise(h)] ?? null);
  const missing = REQUIRED.filter((f) => !headers.includes(f));
  if (missing.length > 0) {
    return {
      ok: false,
      errors: [
        `missing required column(s): ${missing.join(', ')} — download the template for the expected headers`,
      ],
    };
  }

  const dataRows = rows.slice(1);
  if (dataRows.length > MAX_INTAKE_LINES) {
    return {
      ok: false,
      errors: [`CSV has ${dataRows.length} data rows; max is ${MAX_INTAKE_LINES}`],
    };
  }

  const errors: string[] = [];
  const lines: IntakeLine[] = [];

  dataRows.forEach((cells, i) => {
    const rowNo = i + 2; // 1-based, counting the header
    const cell = (field: string): string => {
      const idx = headers.indexOf(field);
      return idx >= 0 ? (cells[idx] ?? '') : '';
    };
    const inferredFields: string[] = [];

    const modelId = resolveModel(cell('model'));
    if (!modelId) errors.push(`row ${rowNo}: unknown or ambiguous model "${cell('model')}"`);

    const numeric = (field: string, required: boolean): number => {
      const raw = cell(field);
      if (raw === '') {
        if (required) errors.push(`row ${rowNo}: ${field} is empty`);
        else inferredFields.push(field);
        return 0;
      }
      const value = parseNumber(raw);
      if (value === null) {
        errors.push(`row ${rowNo}: ${field} "${raw}" is not a number`);
        return 0;
      }
      return value;
    };

    let taskType: TaskType = 'chat';
    if (cell('taskType') === '') {
      inferredFields.push('taskType');
    } else {
      const resolved = resolveTask(cell('taskType'));
      if (resolved) taskType = resolved;
      else errors.push(`row ${rowNo}: unknown task_type "${cell('taskType')}"`);
    }

    let quality: QualityRequirement = 'good';
    if (cell('quality') === '') {
      inferredFields.push('quality');
    } else {
      const resolved = resolveQuality(cell('quality'));
      if (resolved) quality = resolved;
      else errors.push(`row ${rowNo}: unknown quality "${cell('quality')}"`);
    }

    lines.push({
      modelId: modelId ?? MODELS[0].id,
      requestsPerMonth: numeric('requestsPerMonth', true),
      avgInputTokens: numeric('avgInputTokens', true),
      avgOutputTokens: numeric('avgOutputTokens', true),
      taskType,
      quality,
      // Conservative defaults: missing data must not invent caching/batch savings.
      repeatedPrefixPct: numeric('repeatedPrefixPct', false),
      delayablePct: numeric('delayablePct', false),
      inferredFields,
    });
  });

  if (errors.length > 0) return { ok: false, errors };
  return validateIntakePayload({ lines });
}

/**
 * Day 5: export the current workload back to CSV, in exactly the template
 * format parseUsageCsv accepts — so a workload built in the form (or from
 * plain-English intake) can be saved, edited in a spreadsheet, shared with
 * a teammate, and re-imported later with no field loss. Model ids are
 * written verbatim (they resolve exactly on re-import); no personal data,
 * report figures or inferred-field markers are included.
 */
export function exportUsageCsv(lines: WorkloadLine[]): string {
  const header =
    'model,requests_per_month,avg_input_tokens,avg_output_tokens,task_type,quality,repeated_prefix_pct,delayable_pct';
  const rows = lines.map((l) =>
    [
      l.modelId,
      l.requestsPerMonth,
      l.avgInputTokens,
      l.avgOutputTokens,
      l.taskType,
      l.quality,
      l.repeatedPrefixPct,
      l.delayablePct,
    ].join(','),
  );
  return [header, ...rows, ''].join('\n');
}
