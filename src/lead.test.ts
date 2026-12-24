import { describe, expect, it } from 'vitest';
import { validateLead } from './lead';

describe('lead validation', () => {
  it('accepts a valid lead and normalises the email', () => {
    const r = validateLead({
      email: '  Founder@Example.COM ',
      company: 'Acme AI',
      role: 'CTO',
      spendBand: '1000-10000',
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.lead.email).toBe('founder@example.com');
  });

  it('rejects invalid email and unknown spend band', () => {
    const r = validateLead({
      email: 'not-an-email',
      company: '',
      role: '',
      spendBand: 'millions',
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toHaveLength(2);
  });
});
