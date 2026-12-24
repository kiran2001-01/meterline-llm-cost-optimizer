# Prompts — plain-English intake

Status (Day 2, 24 Dec 2026): intake UI, JSON schema and code-side validation
are built and tested. **No LLM API key is configured yet**, so the planned
serverless endpoint `POST /api/parse-workload` does not exist in this
deployment. The UI tries that endpoint first (8s timeout); on any failure it
falls back to a deterministic on-device parser (`src/intake.ts`,
`parseWorkloadTextLocally`), clearly labelled in the UI as not-AI, whose
output passes through the exact same validator. The manual form always works
with AI off. Nothing here claims an LLM ran when it did not.

## Planned LLM prompt (server-side, once a key is configured)

System prompt:

> You extract LLM workload facts from a user's description for a cost
> calculator. Return ONLY JSON matching this schema, no prose:
> `{"lines":[{"modelId":string,"requestsPerMonth":number,"avgInputTokens":number,"avgOutputTokens":number,"taskType":"chat"|"classification"|"summarisation"|"code"|"rag"|"agentic","quality":"frontier"|"good"|"cheapest","repeatedPrefixPct":number,"delayablePct":number,"inferredFields":string[]}]}`
> `modelId` must be one of the ids in the provided model list. If a field is
> not stated, use these defaults and list the field name in `inferredFields`:
> requestsPerMonth 50000, avgInputTokens 1500, avgOutputTokens 400,
> repeatedPrefixPct 50, delayablePct 20, quality "good", taskType "chat".
> Never invent a model that is not in the list. Percentages are 0-100.

User prompt: the visitor's text, capped at 2,000 characters
(`MAX_INTAKE_CHARS`), plus the current model id list from `src/models.ts`.

## Schema and validation (implemented, `src/intake.ts`)

- `validateIntakePayload()` treats model output as untrusted: object with a
  non-empty `lines` array (max 10); every `modelId` must exist in
  `src/models.ts`; `taskType`/`quality` must be known enums; numbers finite
  and inside bounds (requests 1-1e9, tokens 0/1-2e6, percentages 0-100).
  Out-of-range values are **rejected, not clamped**, so a hallucinating model
  cannot silently change the maths.
- `inferredFields` are shown in the UI ("Inferred — not in your description,
  please check"); the user reviews/edits before trusting results.
- Failure/timeout/invalid JSON -> clear message + manual form (already the
  behaviour today when the endpoint is absent).

## Cost/abuse bounds (design, to enforce at the endpoint)

- Key server-side only (serverless env var), never in client or repo.
- Max input 2,000 chars; one small-model call per request; per-IP rate limit
  (e.g. 10/hour); hard daily spend cap returning 503 with UI fallback to the
  on-device parser, so a visitor cannot run up more than $5/day. Exact cap
  behaviour to be documented here when the endpoint ships.

## Rationale / failed attempts

- Validation-first because extraction errors directly change money numbers;
  rejecting beats clamping.
- On-device regex parser makes the feature demonstrable/testable before any
  key is set up and remains the AI-off fallback. Honest limits: one workload
  line, simple phrasings; multi-line descriptions are the LLM endpoint's job.
- No prompt has been run against a live LLM yet (no key); no failed live
  attempts to report. Updated truthfully when it is.
