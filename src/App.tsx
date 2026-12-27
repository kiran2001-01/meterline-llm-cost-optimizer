import { useEffect, useMemo, useState } from 'react';
import { MODELS } from './models';
import {
  optimise,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from './engine';
import {
  MAX_INTAKE_CHARS,
  parseWorkloadTextLocally,
  validateIntakePayload,
} from './intake';
import { linesFromLocationHash, reportUrl } from './share';
import { queueLeadLocally, validateLead } from './lead';
import { buildReportText } from './report';
import { CSV_TEMPLATE, MAX_CSV_CHARS, exportUsageCsv, parseUsageCsv } from './csv';

const STORAGE_KEY = 'meterline-workload-v1';

const TASK_TYPES: { value: TaskType; label: string }[] = [
  { value: 'chat', label: 'Chat' },
  { value: 'classification', label: 'Classification / extraction' },
  { value: 'summarisation', label: 'Summarisation' },
  { value: 'code', label: 'Code generation' },
  { value: 'rag', label: 'RAG / Q&A' },
  { value: 'agentic', label: 'Agentic / multi-step' },
];

const QUALITIES: { value: QualityRequirement; label: string }[] = [
  { value: 'frontier', label: 'Must stay frontier' },
  { value: 'good', label: 'Good enough' },
  { value: 'cheapest', label: 'Cheapest that works' },
];

let nextId = 2;
const defaultLine = (): WorkloadLine => ({
  id: `line-${nextId++}`,
  modelId: 'claude-sonnet-5-6',
  requestsPerMonth: 50_000,
  avgInputTokens: 1_500,
  avgOutputTokens: 400,
  taskType: 'chat',
  quality: 'good',
  repeatedPrefixPct: 50,
  delayablePct: 20,
});

const initialLines: WorkloadLine[] = [
  {
    id: 'line-1',
    modelId: 'claude-opus-5-6',
    requestsPerMonth: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: 'chat',
    quality: 'good',
    repeatedPrefixPct: 60,
    delayablePct: 30,
  },
];

function loadLines(): WorkloadLine[] {
  const shared = linesFromLocationHash();
  if (shared && shared.length > 0) return shared;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkloadLine[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    /* corrupted storage falls back to defaults */
  }
  return initialLines;
}

const money = (v: number) =>
  v.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: v < 100 ? 2 : 0,
  });

const LEVER_LABELS = [
  ['downgrade', 'Model downgrade'],
  ['routing', 'Routing easy requests'],
  ['caching', 'Prompt caching'],
  ['batch', 'Batch / delayable'],
  ['committed', 'Committed capacity (20%)'],
] as const;

type NumField =
  | 'requestsPerMonth'
  | 'avgInputTokens'
  | 'avgOutputTokens'
  | 'repeatedPrefixPct'
  | 'delayablePct';

export default function App() {
  const [lines, setLines] = useState<WorkloadLine[]>(loadLines);
  const [intakeText, setIntakeText] = useState('');
  const [intakeMsg, setIntakeMsg] = useState<string | null>(null);
  const [inferred, setInferred] = useState<Record<string, string[]>>({});
  const [copied, setCopied] = useState(false);
  const [lead, setLead] = useState({ email: '', company: '', role: '', spendBand: '100-1000' });
  const [leadMsg, setLeadMsg] = useState<string | null>(null);

  const submitLead = async () => {
    const v = validateLead(lead);
    if (!v.ok) { setLeadMsg(v.errors[0]); return; }
    const record = { ...v.lead, currentMonthly: Math.round(report.currentMonthly),
      monthlySavings: Math.round(report.monthlySavings), capturedAt: new Date().toISOString() };
    let sent = false;
    try {
      const res = await fetch('/api/leads', { method: 'POST',
        headers: { 'content-type': 'application/json' }, body: JSON.stringify(record),
        signal: AbortSignal.timeout(8000) });
      sent = res.ok;
    } catch { /* backend not connected yet */ }
    if (sent) {
      setLeadMsg('Saved — we will email your report link shortly.');
    } else {
      queueLeadLocally(record);
      setLeadMsg('Saved on this device only — our email backend is not connected yet, so no email has been sent. Your shareable report link above works right now.');
    }
  };

  const applyIntake = async () => {
    const text = intakeText.trim().slice(0, MAX_INTAKE_CHARS);
    if (!text) return;
    setIntakeMsg('Reading your description…');
    // Planned serverless LLM endpoint (key stays server-side; see PROMPTS.md).
    // Not configured yet, so this fails fast and we fall back on-device.
    let payload: unknown = null;
    let source = 'on-device parser (AI endpoint not configured yet)';
    try {
      const res = await fetch('/api/parse-workload', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        payload = await res.json();
        source = 'AI intake';
      }
    } catch {
      /* endpoint unavailable — local fallback below */
    }
    if (payload === null) payload = parseWorkloadTextLocally(text);
    const result = validateIntakePayload(payload);
    if (!result.ok) {
      setIntakeMsg(
        `Couldn't read that reliably (${result.errors[0]}). Please use the manual form below — it always works.`,
      );
      return;
    }
    setLines(result.lines);
    setInferred(result.inferred);
    const inferredCount = Object.values(result.inferred).flat().length;
    setIntakeMsg(
      `Filled the form from your description via ${source}. ` +
        (inferredCount > 0
          ? `${inferredCount} field(s) were inferred (marked below) — please review and edit before trusting the numbers.`
          : 'Please review the fields below before trusting the numbers.'),
    );
  };

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(reportUrl(lines));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setIntakeMsg(`Share link: ${reportUrl(lines)}`);
    }
  };

  const [csvMsg, setCsvMsg] = useState<string | null>(null);

  const importCsv = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_CSV_CHARS) {
      setCsvMsg('That CSV is too large — please import at most 10 workload lines.');
      return;
    }
    const result = parseUsageCsv(await file.text());
    if (!result.ok) {
      setCsvMsg(`Couldn't import that CSV (${result.errors[0]}). Nothing was changed — fix the file or use the form below.`);
      return;
    }
    setLines(result.lines);
    setInferred(result.inferred);
    const inferredCount = Object.values(result.inferred).flat().length;
    setCsvMsg(
      `Imported ${result.lines.length} workload line(s) from ${file.name} — read on this device only, nothing uploaded.` +
        (inferredCount > 0
          ? ` ${inferredCount} missing field(s) defaulted conservatively (marked below) — please review.`
          : ''),
    );
  };

  const downloadCsvTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meterline-usage-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadWorkloadCsv = () => {
    const blob = new Blob([exportUsageCsv(lines)], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meterline-my-workload.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadReport = () => {
    const blob = new Blob([buildReportText(report, reportUrl(lines))], {
      type: 'text/markdown',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meterline-llm-cost-report.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* storage unavailable; form still works in-memory */
    }
  }, [lines]);

  const report = useMemo(() => optimise(lines), [lines]);
  const maxLever = Math.max(1, ...LEVER_LABELS.map(([k]) => report.levers[k]));

  const update = (id: string, patch: Partial<WorkloadLine>) =>
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const numField = (line: WorkloadLine, field: NumField, label: string, max?: number) => (
    <label className="block text-sm">
      <span className="text-slate-600">{label}</span>
      <input
        type="number"
        min={0}
        max={max}
        value={line[field]}
        onChange={(e) => update(line.id, { [field]: Number(e.target.value) })}
        className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 focus:border-emerald-600 focus:outline-none"
      />
    </label>
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 text-slate-900">
      <header>
        <p className="text-sm font-semibold tracking-wide text-emerald-700">METERLINE</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">
          What is your LLM bill really costing you?
        </h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Describe your workload. We price it at published list rates (checked 23 Dec 2026), then
          apply model downgrades, routing, prompt caching, batch processing and committed
          capacity — in that order, with no double-counting. No login.
        </p>
      </header>

      <section aria-label="Describe your workload" className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <label className="block text-sm font-semibold" htmlFor="intake">
          Describe your workload in plain English
        </label>
        <p className="mt-1 text-sm text-slate-600">
          e.g. “Support chatbot on Claude Opus, 100k requests per month, 2000 input tokens,
          500 output tokens, 60% repeated prefix, 30% can wait overnight.”
        </p>
        <textarea
          id="intake"
          value={intakeText}
          maxLength={MAX_INTAKE_CHARS}
          onChange={(e) => setIntakeText(e.target.value)}
          rows={3}
          className="mt-2 w-full rounded-md border border-slate-300 bg-white px-3 py-2 focus:border-emerald-600 focus:outline-none"
          placeholder="We use … for …, about … requests per month…"
        />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={applyIntake}
            className="rounded-md bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800"
          >
            Fill the form for me
          </button>
          <span className="text-xs text-slate-500">
            Extracted fields are schema-validated in code and shown for review; if anything
            fails, the manual form below still works.
          </span>
        </div>
        {intakeMsg && (
          <p role="status" className="mt-2 text-sm text-emerald-900">
            {intakeMsg}
          </p>
        )}
      </section>

      <section aria-label="Import usage CSV" className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Or import your usage as CSV</h2>
        <p className="mt-1 text-sm text-slate-600">
          One row per workload line: model, requests/month, average input/output tokens
          (task, quality, repeated-prefix % and delayable % optional). The file is read
          on this device only — nothing is uploaded.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="cursor-pointer rounded-md border border-emerald-700 px-4 py-2 font-medium text-emerald-800 hover:bg-emerald-50">
            Choose CSV file
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => {
                void importCsv(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
          >
            Download CSV template
          </button>
          <button
            type="button"
            onClick={downloadWorkloadCsv}
            className="rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
          >
            Export my workload as CSV
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Export saves the workload below in the same format, so you can edit it
          in a spreadsheet or re-import it later.
        </p>
        {csvMsg && (
          <p role="status" className="mt-2 text-sm text-emerald-900">
            {csvMsg}
          </p>
        )}
      </section>

      <section aria-label="Your workload" className="mt-8 space-y-4">
        {lines.map((line, i) => (
          <fieldset
            key={line.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <legend className="px-1 font-semibold">Workload line {i + 1}</legend>
            {inferred[line.id]?.length > 0 && (
              <p className="mb-2 text-xs font-medium text-amber-800">
                Inferred (not in your description — please check):{' '}
                {inferred[line.id].join(', ')}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="col-span-2 block text-sm">
                <span className="text-slate-600">Current model</span>
                <select
                  value={line.modelId}
                  onChange={(e) => update(line.id, { modelId: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5"
                >
                  {MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.provider} — {m.name} (${m.inputPerM}/${m.outputPerM} per 1M)
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="text-slate-600">Task type</span>
                <select
                  value={line.taskType}
                  onChange={(e) => update(line.id, { taskType: e.target.value as TaskType })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5"
                >
                  {TASK_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="text-slate-600">Quality requirement</span>
                <select
                  value={line.quality}
                  onChange={(e) =>
                    update(line.id, { quality: e.target.value as QualityRequirement })
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5"
                >
                  {QUALITIES.map((q) => (
                    <option key={q.value} value={q.value}>
                      {q.label}
                    </option>
                  ))}
                </select>
              </label>
              {numField(line, 'requestsPerMonth', 'Requests / month')}
              {numField(line, 'avgInputTokens', 'Avg input tokens')}
              {numField(line, 'avgOutputTokens', 'Avg output tokens')}
              {numField(line, 'repeatedPrefixPct', 'Repeated prefix %', 100)}
              {numField(line, 'delayablePct', 'Delayable up to 24h %', 100)}
            </div>
            {lines.length > 1 && (
              <button
                type="button"
                onClick={() => setLines((ls) => ls.filter((l) => l.id !== line.id))}
                className="mt-3 text-sm text-red-700 underline"
              >
                Remove line
              </button>
            )}
          </fieldset>
        ))}
        <button
          type="button"
          onClick={() => setLines((ls) => [...ls, defaultLine()])}
          className="rounded-md border border-emerald-700 px-4 py-2 font-medium text-emerald-800 hover:bg-emerald-50"
        >
          + Add workload line
        </button>
      </section>

      <section aria-label="Results" className="mt-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-900 p-5 text-white">
            <p className="text-sm text-slate-300">Current monthly spend</p>
            <p className="mt-1 text-3xl font-bold">{money(report.currentMonthly)}</p>
          </div>
          <div className="rounded-xl bg-emerald-700 p-5 text-white">
            <p className="text-sm text-emerald-100">Optimised monthly spend</p>
            <p className="mt-1 text-3xl font-bold">{money(report.optimisedMonthly)}</p>
          </div>
          <div className="rounded-xl border-2 border-emerald-700 p-5">
            <p className="text-sm text-slate-600">You could save per year</p>
            <p className="mt-1 text-3xl font-bold text-emerald-800">
              {money(report.annualSavings)}
            </p>
            <p className="text-sm text-slate-600">{money(report.monthlySavings)} / month</p>
          </div>
        </div>

        {report.monthlySavings > 1000 ? (
          <p className="mt-4 rounded-lg bg-emerald-50 p-4 font-medium text-emerald-900">
            Savings above $1,000/month — a Meterline committed-capacity plan could lock in the 20%
            lever. Talk to us before your next invoice.
          </p>
        ) : report.monthlySavings < 50 ? (
          <p className="mt-4 rounded-lg bg-slate-100 p-4 text-slate-700">
            Honestly, your workload already looks efficient — under $50/month of savings found. We
            won't invent numbers; sign up for price-drop alerts instead (coming soon).
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={copyShareLink}
            className="rounded-md border border-emerald-700 px-4 py-2 font-medium text-emerald-800 hover:bg-emerald-50"
          >
            {copied ? 'Link copied ✓' : 'Copy shareable report link'}
          </button>
          <button
            type="button"
            onClick={downloadReport}
            className="rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
          >
            Download report (.md)
          </button>
          <span className="text-xs text-slate-500">
            The link encodes only models, volumes and settings — no email or company data.
          </span>
        </div>

        <h2 className="mt-8 text-xl font-bold">Where the savings come from</h2>
        <div
          className="mt-3 space-y-2"
          role="img"
          aria-label="Bar chart of monthly savings by lever"
        >
          {LEVER_LABELS.map(([key, label]) => (
            <div key={key} className="flex items-center gap-3 text-sm">
              <span className="w-44 shrink-0 text-slate-600">{label}</span>
              <div className="h-5 flex-1 rounded bg-slate-100">
                <div
                  className="h-5 rounded bg-emerald-600"
                  style={{ width: `${Math.max(0, (report.levers[key] / maxLever) * 100)}%` }}
                />
              </div>
              <span className="w-24 shrink-0 text-right font-medium">
                {money(report.levers[key])}/mo
              </span>
            </div>
          ))}
        </div>

        <h2 className="mt-8 text-xl font-bold">Per-line recommendations</h2>
        <ul className="mt-3 space-y-3">
          {report.lines.map((r, i) => (
            <li
              key={r.line.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <p className="font-semibold">
                Line {i + 1}: {r.currentModel.name} {money(r.currentMonthly)}/mo →{' '}
                {r.recommendedModel.name}
                {r.routingModel ? ` + ${r.routingModel.name} for easy requests` : ''}{' '}
                {money(r.optimisedMonthly)}/mo
              </p>
              <p className="mt-1 text-sm text-slate-600">{r.reason}</p>
              <p className="mt-2 text-sm text-slate-600">
                Cheapest suitable alternatives at list price:{' '}
                {r.topAlternatives
                  .map((a) => `${a.model.name} ${money(a.monthly)}/mo`)
                  .join(' · ')}
              </p>
            </li>
          ))}
        </ul>

        <section aria-label="Save your report" className="mt-10 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-bold">
            {report.monthlySavings > 1000
              ? 'Lock in these savings with Meterline'
              : report.monthlySavings < 50
                ? 'Get price-drop alerts instead'
                : 'Save this report by email'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Results first, email second — no login needed to see your numbers. We only use this
            to send your report and, for high savings, offer a Meterline call.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm"><span className="text-slate-600">Work email *</span>
              <input type="email" autoComplete="email" value={lead.email}
                onChange={(e) => setLead({ ...lead, email: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 focus:border-emerald-600 focus:outline-none"
                placeholder="you@company.com" /></label>
            <label className="block text-sm"><span className="text-slate-600">Company (optional)</span>
              <input value={lead.company} maxLength={120}
                onChange={(e) => setLead({ ...lead, company: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 focus:border-emerald-600 focus:outline-none" /></label>
            <label className="block text-sm"><span className="text-slate-600">Role (optional)</span>
              <input value={lead.role} maxLength={80}
                onChange={(e) => setLead({ ...lead, role: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 focus:border-emerald-600 focus:outline-none" /></label>
            <label className="block text-sm"><span className="text-slate-600">Monthly LLM spend</span>
              <select value={lead.spendBand} onChange={(e) => setLead({ ...lead, spendBand: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5">
                <option value="under-100">Under $100/mo</option>
                <option value="100-1000">$100–$1,000/mo</option>
                <option value="1000-10000">$1,000–$10,000/mo</option>
                <option value="over-10000">Over $10,000/mo</option>
                <option value="not-sure">Not sure</option>
              </select></label>
          </div>
          <button type="button" onClick={submitLead}
            className="mt-4 rounded-md bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800">
            Email me this report
          </button>
          {leadMsg && <p role="status" className="mt-2 text-sm text-emerald-900">{leadMsg}</p>}
        </section>

        <p className="mt-6 text-xs text-slate-500">
          Assumptions: list prices checked 23 Dec 2026 (see PRICING_SOURCES.md in the repo);
          routing easy-share by task type (classification 80%, summarisation 60%, chat 50%, RAG
          40%, code 30%, agentic 20%); cache-write cost amortised; batch discount applied only to
          non-cached cost; committed capacity is a flat 20% off the remaining total.
        </p>
      </section>
    </main>
  );
}
