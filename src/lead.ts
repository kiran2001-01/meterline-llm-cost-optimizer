// Lead capture (Day 2 evening, 24 Dec 2026).
//
// Honest state: there is NO backend connected yet, so a submitted lead is
// validated here, then (a) attempted against the planned POST /api/leads
// endpoint and (b) queued in localStorage on this device only. The UI says
// exactly that — it never claims an email was sent or a server stored it.
// Planned backend: see ARCHITECTURE.md "Lead capture" (Supabase/Neon table +
// Resend transactional email, per-IP rate limit, honeypot + length caps).

export const SPEND_BANDS = [
  'under-100',
  '100-1000',
  '1000-10000',
  'over-10000',
  'not-sure',
] as const;
export type SpendBand = (typeof SPEND_BANDS)[number];

export interface Lead {
  email: string;
  company: string;
  role: string;
  spendBand: SpendBand;
  /** Snapshot of the report at capture time (no workload detail needed). */
  currentMonthly: number;
  monthlySavings: number;
  capturedAt: string;
}

export type LeadValidation =
  | { ok: true; lead: Omit<Lead, 'currentMonthly' | 'monthlySavings' | 'capturedAt'> }
  | { ok: false; errors: string[] };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateLead(input: {
  email: string;
  company: string;
  role: string;
  spendBand: string;
}): LeadValidation {
  const errors: string[] = [];
  const email = input.email.trim().toLowerCase();
  const company = input.company.trim().slice(0, 120);
  const role = input.role.trim().slice(0, 80);
  if (!EMAIL_RE.test(email) || email.length > 254) {
    errors.push('Enter a valid work email address.');
  }
  if (!(SPEND_BANDS as readonly string[]).includes(input.spendBand)) {
    errors.push('Pick a monthly spend band.');
  }
  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    lead: { email, company, role, spendBand: input.spendBand as SpendBand },
  };
}

const QUEUE_KEY = 'meterline-lead-queue-v1';

export function queueLeadLocally(lead: Lead): number {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    const queue: Lead[] = raw ? (JSON.parse(raw) as Lead[]) : [];
    // De-dupe by email: latest report wins, no duplicate rows.
    const next = [...queue.filter((l) => l.email !== lead.email), lead].slice(-20);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
    return next.length;
  } catch {
    return 0;
  }
}
