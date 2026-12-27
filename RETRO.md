# Retro

Draft written 24 Dec 2026 (Day 2 evening) so the remaining days can focus on
customer conversations and the backend; to be finalised by Sai Kiran before
submission on/before 27 Dec. AI disclosure: this project was built with AI
coding assistance (Muse) throughout — code, tests and docs were drafted
with AI help, reviewed against the assignment brief, and verified by running
lint, typecheck, tests and the production build. Pricing and benchmark claims
were checked against official/public sources and excluded when unverifiable.
No customer conversations, metrics or revenue have been invented.

## 1. What went well?
Shipping a real, deployed product early instead of polishing locally. By the
end of Day 2 the optimizer was live on GitHub Pages with a deterministic cost
engine, plain-English intake with schema validation and an on-device
fallback, shareable report links, and 13 passing tests including a
no-double-counting proof. Deciding the lever order (downgrade → routing →
caching → batch → committed) and making each lever act only on what previous
levers left gave the whole product a defensible spine: every number in the
report can be traced, and the lever chart sums exactly to total savings.
Verifying all 18 model prices on official pages on Day 1, and excluding
Llama-on-Groq when no public price existed, kept the data honest from the
start. Deploying static-first removed hosting risk before tackling the
harder backend pieces. The test suite also paid for itself immediately: when intake and share-link code arrived on Day 2, the engine tests proved the money maths had not moved, so new features could be added without re-auditing every lever by hand. Keeping docs updated in the same commits as code meant reasoning was recorded while fresh, not reconstructed at the deadline.

## 2. What went badly / was hardest?
The moving target: model line-ups, names and prices in December 2026 did not
match what I expected, leaderboard scores for the same model differed by
index version and date, and several "obvious" choices (Llama hosted pricing,
Mistral batch rates) could not be verified publicly. That forced slower,
source-by-source checking and honest gaps in MODEL_TIERS.md instead of a
tidy table. The second hard part is everything that needs accounts and keys
I do not control: a live LLM endpoint, lead-capture backend, transactional
email and dynamic OG images all wait on Vercel/Netlify + API-key decisions,
so Day 2 shipped well-designed fallbacks rather than the real services.
Finally, customer conversations depend on other people's replies during
Christmas week, which no amount of coding can accelerate. There was also a sequencing mistake: media and Lighthouse checks were left until after the features, so they now compete with backend work and submission prep in the final days. None of these were fatal, but each converted a Day-1 decision into end-of-week pressure, which is exactly what the build log should expose honestly rather than hide.

## 3. What did you learn?
That "savings" claims are an accounting problem before they are a marketing
problem: without a fixed lever order, caching and batch discounts
double-count the same tokens and the total becomes fiction — Groq explicitly
not stacking batch with caching was the detail that shaped the engine. I
also learned to treat AI output as untrusted input: the intake validates
structured output against a schema (known models/enums, bounded numbers,
reject-not-clamp) and marks inferred fields, because a confident wrong parse
is worse than asking the user to use the manual form. And I learned that
honesty is a product feature: telling a user "under $50/month, you're
already efficient" is what makes the >$1,000/month reports believable. More generally, I learned to separate deterministic code from AI judgement: the LLM may parse language, but pricing, recommendations and savings must come from tested code with sourced inputs. That boundary is the difference between a demo and a tool a finance-minded buyer could trust with a real invoice decision.

## 4. What would you do differently?
Start customer outreach on Day 1, before writing code — conversations are
the longest-lead-time item and Christmas week makes replies slower. I would
also set up hosting with serverless functions (Vercel/Netlify) and an LLM
key on Day 1 so the intake, lead capture and OG images could be real from
the start instead of designed-and-documented. On the product side, I would
add usage-CSV import earlier, because asking users to estimate average token
counts is the weakest input in the model. And I would screenshot/record the
demo as features land, rather than leaving README media to the end of the
week when time is tightest. I would also write the entrepreneurial docs (GTM, unit economics, metrics) earlier, because they forced useful product decisions — who the tool is for, what counts as qualified, and why the email ask comes after results. Finally, I would keep a running list of assumptions in one place from the first commit, instead of scattering them across README, architecture and UI copy.

## 5. What is still missing / what next?
Still missing at this draft: three real customer conversations (outreach
sent/pending — nothing invented), the connected backend (lead storage,
transactional email, stored share URLs with dynamic OG images), the live
LLM intake endpoint with rate limiting and a hard daily spend cap,
screenshots/demo video and a Lighthouse run. (Update 27 Dec: commits now
span five distinct days, 23-27 Dec, and CSV usage import (Day 4) plus
workload CSV export with a round-trip test (Day 5) have shipped.) Next, in
order: follow up conversation replies daily; connect hosting + backend +
email; wire the LLM endpoint behind the existing validator; capture
screenshots and a short demo; run Lighthouse and fix what it flags; final
docs pass and submit early, not at 23:59 on 27 Dec. If time remains after that, the highest-value extras are a live spot-check of current vs recommended model on a capped budget, and price-change alerts for the under-$50 segment. What I will not do is fill gaps with invented conversations, metrics or screenshots: an honest partial submission beats a complete-looking fabricated one, and the brief says so explicitly.
