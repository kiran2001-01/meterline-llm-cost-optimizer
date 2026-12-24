# Go-to-market

Meterline sells discounted committed-use LLM API capacity. Nobody wakes up
wanting to buy committed capacity; they wake up annoyed at an invoice. So the
optimizer is the top of funnel: a free, no-login tool that turns "our OpenAI
bill doubled" into a specific, shareable number — current spend, optimised
spend, and exactly which levers produce the difference. The report is the
product demo, and the committed-capacity lever (flat 20%) is the one lever a
visitor cannot get by themselves, which is precisely why it is shown last and
separately: every other saving builds trust, and the final 20% is the reason
to talk to Meterline.

**Who we target first.** Engineering-led startups and scale-ups spending
roughly $1,000–$50,000/month on LLM APIs, where one person (founder, CTO, or
the engineer who owns the AI feature) both feels the bill and can change
models. Below ~$100/month there is nothing to sell; above ~$100k/month the
buyer already has negotiated enterprise pricing and a procurement process.
The tool is honest about this: under $50/month of found savings it says so
and offers price-drop alerts instead of inventing a pitch. That honesty is a
feature — developers screenshot and share tools that do not lie to them.

**Channels, in order.** (1) Developer communities where LLM bills are already
discussed: Hacker News ("Show HN" with a worked example), r/LocalLLaMA and
AI-engineering Discords/Slacks, Indie Hackers. The hook is a concrete
finding, e.g. "your support chatbot's repeated system prompt is 60% of your
input tokens — caching alone is $X." (2) Content that ranks for the pain:
"GPT vs Claude pricing", "prompt caching explained with real numbers",
"batch API savings calculator", each page embedding the optimizer. Pricing
pages change constantly, so dated, sourced comparisons (our
PRICING_SOURCES.md discipline) are defensible content. (3) Shareable report
links: every result is a public URL a champion can paste into Slack to get
budget approval, which puts Meterline in front of the finance approver for
free. (4) Partnerships with AI-agent frameworks, LLM observability tools and
cloud-cost dashboards, where "you spent X" naturally begs "you could spend
Y". (5) Direct outreach to companies visibly shipping AI features (job posts,
changelogs) with a pre-filled report based on their public workload shape.

**The funnel.** Cold visitor → report in under a minute (plain-English
intake, no login, results before any email ask) → email capture to save the
report → segmented follow-up: savings above $1,000/month get a Meterline
call offer within one business day; $50–$1,000 get a "how to implement these
levers" email sequence that ends with the committed-capacity offer;
under $50 get price-drop alerts only. Every email links back to their own
report, so the number stays in front of them.

**Why now.** Model prices fall and line-ups churn every few months, so a
workload priced once is mispriced within a quarter. A tool that re-prices
continuously — and a capacity product that absorbs that churn for the
customer — matches the market's rhythm. The risk is providers bundling
optimization themselves; the defence is being provider-neutral, which no
single provider can credibly be.
