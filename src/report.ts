import type { Report } from './engine';

const money = (n: number) =>
  `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

const LEVER_LABELS: [keyof Report['levers'], string][] = [
  ['downgrade', 'Model downgrade'],
  ['routing', 'Routing easy requests to a small model'],
  ['caching', 'Prompt caching'],
  ['batch', 'Batch API for delayable requests'],
  ['committed', 'Committed-capacity discount (20%)'],
];

/**
 * Day 3: a portable savings report the user can paste into Slack/email or
 * download and forward to whoever owns the LLM bill. Built only from the
 * computed report — no email/company data — so it is as safe to share as
 * the report link. Honest by construction: a near-zero saving is stated as
 * such instead of being dressed up.
 */
export function buildReportText(report: Report, shareUrl?: string): string {
  const lines: string[] = [
    '# Meterline LLM cost report',
    '',
    `- Current monthly spend: ${money(report.currentMonthly)}`,
    `- Optimised monthly spend: ${money(report.optimisedMonthly)}`,
    `- Estimated savings: ${money(report.monthlySavings)}/month (${money(report.annualSavings)}/year)`,
    '',
  ];

  if (report.monthlySavings < 50) {
    lines.push(
      'Honestly, this workload already looks efficient — under $50/month of savings found. No numbers invented.',
      '',
    );
  }

  lines.push('## Where the savings come from', '');
  for (const [key, label] of LEVER_LABELS) {
    lines.push(`- ${label}: ${money(report.levers[key])}/month`);
  }

  lines.push('', '## Per-line recommendations', '');
  report.lines.forEach((r, i) => {
    lines.push(
      `${i + 1}. ${r.currentModel.name} ${money(r.currentMonthly)}/mo -> ${r.recommendedModel.name}` +
        `${r.routingModel ? ` + ${r.routingModel.name} for easy requests` : ''} ${money(r.optimisedMonthly)}/mo`,
      `   ${r.reason}`,
    );
  });

  lines.push(
    '',
    'Estimates use published list prices (see PRICING_SOURCES.md in the Meterline repo) and stated routing/caching/batch assumptions — validate on a sample of real traffic before switching models.',
  );
  if (shareUrl) lines.push('', `Reproduce this report: ${shareUrl}`);

  return lines.join('\n');
}
