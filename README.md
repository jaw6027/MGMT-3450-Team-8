# domino-plastics-dashboard
MGMT 3450 Marketing and CRM Dashboard Project

Use Campaigns to plan outreach by channel, target industry, dates, campaign goal,
optional lead target, planned budget in USD, and notes. In a lead’s editor, choose
its campaign or No campaign. Each lead is attributed to one campaign. Campaign
cards list linked leads and open their editors directly.

Campaign results calculate from linked CRM leads: total leads, lead-goal progress,
Qualified or later (Qualified, Proposal, Closed), active opportunities (Qualified
and Proposal), and estimated active pipeline value with value coverage. Closed is
not a confirmed sale; opportunity values are estimates, not revenue. Campaign
dates are planning fields; totals include all linked leads. Budgets are planned
amounts, so no actual-spend ROI or cost per lead is inferred. Previous manual
campaign lead totals remain preserved and are excluded from automatic results.

Three clearly labeled fictional campaigns are appended once, with identity-checked
links to existing, unverified fictional sample leads. This does not rewrite CRM
records. Explicit assignments (including No campaign) override sample defaults.
Deleting a campaign keeps its leads and excludes its attribution from results;
deleted example campaigns do not reappear on reload. Resetting CRM sample data
restores original fictional leads and their default sample attribution.

Compare all campaigns or select a subset using checkboxes. Lead bars share a
scale across the selected campaigns. Selection lasts until the page is reloaded.
Records save in this browser; there is no outreach service or shared database.
Creating a campaign does not send messages.

With Playwright and Chromium installed, run:

- `node tests/campaigns.cjs`
- `node tests/customer-relationships.cjs`
- `node tests/company-impact.cjs`

Set `PORTABLE_HTML` to a standalone export path to run campaign tests against it.
