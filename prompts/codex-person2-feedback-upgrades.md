# Codex prompt – Person 2 (Customer relationships) feedback upgrades

Paste everything below the line into Codex.

---

Follow AGENTS.md. First run `git fetch` and `git pull` on main, and confirm you can see index.html, app.js, style.css, PROTOTYPE.md, README.md and tests/customer-relationships.cjs. Build ON TOP of the existing app. Do not remove or rewrite teammates' work, do not change the localStorage key `polymer-prospect-v1`, and do not break existing features or tests.

CONTEXT: I am Person 2 and I own the **Customer relationships** page (funnel, pipeline value, follow-ups, customer status table, priority customers). Instructor feedback said the CRM is a solid foundation, but two things touch my part:
1. The app should show which activities and inquiry sources produced qualified opportunities.
2. Sample companies should be replaced with verified target customers when they're available.

Campaign planning, campaign results and the marketing dashboard belong to teammates. Do NOT build or edit those sections. Only read lead data from them if it already exists.

TASK – upgrade only the Customer relationships page and the lead record it reads:

1. **Lead source and activity fields (backward compatible).** Leads currently have no source/channel field. Pull first and check again in case a teammate has since added one (for example `source`, `leadSource`, `channel` or a campaign link). If one exists, use it as is. If none exists, add optional fields through the existing `crmDefaults` pattern in app.js (so `openEditor` fills them the same way as the other CRM fields): `source` (dropdown: Website inquiry, Trade show, Referral, Cold outreach, LinkedIn, Email campaign, Other) and `lastActivity` (free text, for example "Sent sample" or "Site visit") to the existing Edit dialog. Old records without these fields must still load and show as "Unknown". Do not rename or remove existing fields.

2. **"Where qualified opportunities came from" panel** on the Customer relationships page. For each source, show: total leads, leads that reached Qualified or later (Qualified, Proposal, Closed), conversion rate to Qualified, and estimated pipeline value of active leads (Qualified + Proposal). Sort by qualified count. Show an "Unknown source" row and a note on how many leads are missing a source. If a teammate's campaign data exists in the same storage, show the campaign name next to each source where it is linked, read-only.

3. **Activity → outcome view.** In the customer status table, add a Source column and a Last activity column. Add a small summary listing the most common last activities among Qualified and Proposal leads.

4. **Verified vs. fictional customers.** Add an optional `verified` flag (checkbox "Verified real target customer" plus an optional `verifiedSource` note, such as a website or the person contacted) to the Edit dialog. On the Customer relationships page, show a badge on each row (Fictional sample / Verified). Add a count at the top ("X of Y leads verified"). Keep the "data is fictional" label whenever any fictional records remain. Add a filter for All / Verified only / Fictional only. Do NOT invent real company names or contact details. Leave the existing sample records as they are, marked fictional, so we can replace them by hand with verified targets.

5. **CSV export.** Make the existing CSV export include the new fields (source, lastActivity, verified, verifiedSource) without changing the order of the existing columns. The header row in the export handler is hard-coded, so add the new header names at the end to match the values. Keep the "FICTIONAL SAMPLE DATA" first line.

6. Match the existing style, including dark mode and mobile layout. Update PROTOTYPE.md with the new definitions (what counts as "qualified", how conversion rate is calculated, what "verified" means).

TESTING: Extend tests/customer-relationships.cjs to cover: old records with no new fields still load, the source panel counts and conversion rates, the verified filter and badge count, CSV export including the new columns, and data persisting after reload. Run all existing tests too and confirm they still pass.

Then commit with a descriptive message. DO NOT push or open a pull request yet. When done, show me a summary of the changed files and the diff, and wait for my approval.
