# Metrics

No traffic or revenue exists yet (live since 24 Dec 2026), so this is the
measurement plan, not results. Nothing here should be read as measured.

**North star:** qualified reports per week — a completed report showing
>$1,000/month of savings with an email captured. That is the only number
that predicts Meterline revenue; raw visits and even raw reports can grow
while the business goes nowhere if the audience is hobbyists.

**Funnel metrics (weekly):** landing visitors → intake started (plain-English
or manual) → report viewed (results rendered with a non-default workload) →
share link copied → email captured → qualified (>$1,000/mo savings) → call
booked → capacity committed. Target hypotheses to test, not claims:
report completion ≥40% of visitors (no login, results first), email capture
≥10% of reports, qualified ≥20% of captures. If completion is low, the form
is the problem; if capture is low but shares are high, the report is good
and the ask is wrong.

**Quality / trust metrics:** share of reports finding <$50/month savings
(the honesty segment — if this is near zero, the engine is probably
overstating); intake fallback rate (LLM parse failure → on-device/manual);
inferred-field edit rate (how often users correct extracted values — a
proxy for parse quality); pricing staleness (days since PRICING_SOURCES.md
was re-verified; alert at 30 days).

**Cost guardrails:** LLM intake spend per day against the hard $5/day cap;
cost per report and per qualified lead; abuse signals (rate-limit hits,
oversized inputs rejected). A growth spike that breaches the cap must
degrade to the on-device parser, never to a bigger bill.

**Segmentation that matters:** savings band (<$50 / $50–$1,000 / >$1,000),
current provider/model, task type, and spend band from the lead form.
Cross-tabulating found savings against self-reported spend band checks
whether the engine's picture matches reality.

**Cadence:** review funnel + guardrails weekly; re-verify pricing monthly
or on any provider announcement; revisit the north-star threshold
($1,000/month) once real conversion data exists. Instrumentation plan:
privacy-respecting analytics (e.g. Plausible) for funnel events, server
logs for intake/lead endpoints, no workload contents stored with identity
unless the user asks to save a report.
