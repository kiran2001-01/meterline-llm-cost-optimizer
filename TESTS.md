# Tests

Run with `npm test` (Vitest). Current suite: 17 tests in 4 files.

## Cost engine — `src/engine.test.ts` (7 tests)
1. Current monthly cost computed from list prices (hand-checked arithmetic).
2. Downgrade picks a cheaper model meeting the quality tier.
3. Frontier quality requirement blocks routing below frontier.
4. Caching saves only on the repeated-prefix share (0% prefix -> $0).
5. Batch savings are zero when nothing is delayable.
6. **No double-counting proof**: lever contributions sum exactly to total
   savings across three varied lines; annual = monthly x 12.
7. Already-cheapest workload: no invented savings — only the flat 20%
   committed-capacity lever remains.

## Intake / LLM-output validation — `src/intake.test.ts` (6 tests, Day 2)
8. Well-formed structured payload accepted; inferred fields reported.
9. Unknown model, bad task/quality enums and out-of-range numbers rejected
   with human-readable errors (LLM-output validation).
10. Malformed payloads rejected: non-object, missing/empty/oversized
    `lines`, non-numeric token counts (LLM-output validation).
11. Local fallback parser extracts model, volume, tokens, task, prefix and
    delayable share from a plain-English example; result passes validation.
12. Unstated fields are marked inferred, not pretended to be known.
13. Shareable report link round-trips a workload; tampered/empty payloads
    are rejected by the same validator.

## Lead capture — `src/lead.test.ts` (2 tests, Day 2 evening)
14. Valid lead accepted; email trimmed/lowercased.
15. Invalid email and unknown spend band rejected with both errors reported.

## Report export — `src/report.test.ts` (2 tests, Day 3)
16. Report text includes totals, every lever, per-line recommendation and
    share link, with no email/company data.
17. Near-zero saving is stated honestly ("already looks efficient").
