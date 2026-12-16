# domino-plastics-dashboard
MGMT 3450 Marketing and CRM Dashboard Project

Campaigns: use the Campaigns tab to plan outreach by channel, status, dates,
target industry, a campaign goal, an optional lead target, optional planned budget
in USD, manually reported leads, and notes. Campaigns
save in this browser separately from CRM and Company Impact records. Creating a
campaign does not send outreach. Run `node tests/campaigns.cjs` with Playwright
and Chromium installed to verify campaign behavior.

Compare campaigns: all campaigns appear together by default. Use the checkboxes
to compare a subset, with shared-scale lead bars, individual lead-goal progress,
and selected campaign totals. Selection lasts until the page is reloaded.
Budgets remain planned amounts; results are manually reported.
