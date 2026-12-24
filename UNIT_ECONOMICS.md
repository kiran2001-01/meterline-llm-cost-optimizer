# Unit economics

All figures below are stated assumptions for the fictional Meterline, not
measured results — the tool launched 24 Dec 2026 and has no revenue yet.
The point is to show the maths a real version would be judged by.

**What Meterline earns.** A customer commits to monthly LLM capacity through
Meterline at 20% below provider list price (the committed lever in the
optimizer). Assume Meterline buys that capacity wholesale at 30% below list
(committed-use agreements with providers / pooled volume). On a customer
whose list-price bill is $10,000/month:

- Customer pays Meterline: $10,000 × 0.80 = **$8,000/month** (saves $2,000).
- Meterline's wholesale cost: $10,000 × 0.70 = **$7,000/month**.
- Gross profit: **$1,000/month**, i.e. 12.5% of revenue, 10% of list spend.

Sensitivity: if wholesale is only 25% below list, gross profit halves to
$500/month (6.25% of revenue); at 35% below list it rises to $1,500. The
business therefore lives or dies on the wholesale spread, not on software
costs — which is why the optimizer must find customers with large,
predictable, committable workloads rather than many tiny ones.

**What a customer costs to acquire.** The optimizer is free and static:
hosting is ~$0 at this scale (GitHub Pages today; a CDN + serverless backend
stays under ~$50/month until tens of thousands of reports/day). The only
variable cost per report is the plain-English LLM intake, capped by design:
2,000-character input, small model, hard $5/day spend cap (PROMPTS.md). At
an assumed $0.002 per parse and a 30% intake-usage rate, cost per report is
~$0.0006 — negligible. Real CAC is content/community time. Assume a launch
post + content programme costing ~$2,000/month of founder time produces
2,000 reports/month → $1.00 per report. If 10% leave an email (200 leads),
20% of those show >$1,000/month savings (40 qualified), and 10% of qualified
convert (4 customers), CAC = $2,000 / 4 = **$500 per customer**.

**Payback and LTV.** At the $10,000-list example, gross profit is
$1,000/month, so a $500 CAC pays back in **half a month**. Even a customer
one-tenth that size ($1,000 list → $100/month gross profit) pays back in
5 months. Assume 3% monthly logo churn (customers' workloads move, get
acquired, or renegotiate): expected lifetime ≈ 1 / 0.03 ≈ 33 months, so
LTV (gross profit) for the example customer ≈ $1,000 × 33 = **$33,000**
against $500 CAC — a 66:1 ratio that is obviously optimistic and entirely
driven by the assumed wholesale spread and conversion rates. The honest
reading: if even one assumption in ten is right (e.g. CAC is really $5,000),
payback is still ~5 months on a mid-size customer. The fragile assumption
is churn: if customers leave after the first commitment term (say 6 months),
LTV falls to $6,000 and the model still works at $500 CAC but not at $5,000.

**What would prove/disprove this.** Three numbers to measure first:
report→email conversion, share of reports with >$1,000/month savings, and
qualified-lead→call→commit conversion. If the >$1,000 segment is under 5%
of reports, the tool is attracting hobbyists and GTM must change before
any sales hiring.
