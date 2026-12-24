import type { WorkloadLine } from './engine';
import { validateIntakePayload } from './intake';

/**
 * Shareable report link (Day 2 version): the workload is encoded in the URL
 * hash (#r=...), so a link reproduces the exact report with no backend and
 * no personal data. Email/company are never part of a workload line, so
 * nothing private can leak into a shared link. A stored-slug URL with a
 * dynamically generated OG image needs the backend (planned Days 3–4);
 * static OG/Twitter tags are in index.html meanwhile.
 *
 * Decoded payloads go through the same schema validator as LLM output —
 * a tampered link is rejected and the manual form loads instead.
 */

export function encodeReport(lines: WorkloadLine[]): string {
  const payload = JSON.stringify({
    lines: lines.map(({ id: _id, ...rest }) => rest),
  });
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeReport(encoded: string): WorkloadLine[] | null {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));
    const result = validateIntakePayload(payload);
    return result.ok ? result.lines : null;
  } catch {
    return null;
  }
}

export function reportUrl(lines: WorkloadLine[]): string {
  return `${window.location.origin}${window.location.pathname}#r=${encodeReport(lines)}`;
}

export function linesFromLocationHash(): WorkloadLine[] | null {
  const match = window.location.hash.match(/#r=([A-Za-z0-9_-]+)/);
  return match ? decodeReport(match[1]) : null;
}
