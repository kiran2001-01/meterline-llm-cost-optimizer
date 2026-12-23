# Tests

Run with `npm test` (Vitest). Current suite: `src/engine.test.ts` — 7 tests.

1. Current monthly cost computed from list prices (hand-checked arithmetic).
2. Downgrade picks a cheaper model meeting the quality tier.
3. Frontier quality requirement blocks routing below frontier.
4. Caching saves only on the repeated-prefix share (0% prefix → $0).
5. Batch savings are zero when nothing is delayable.
6. **No double-counting proof**: lever contributions sum exactly to total
   savings across three varied lines; annual = monthly × 12.
7. Already-cheapest workload: no invented savings — only the flat 20%
   committed-capacity lever remains.

TODO: LLM-output validation tests (≥2) when plain-English intake lands;
reach ≥8 tests total.
