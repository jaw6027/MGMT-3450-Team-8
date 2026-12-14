// Run against the same local static server as browser-regression.mjs.
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PROSPECT_PLAYWRIGHT_MODULE || 'playwright');
const url = process.argv[2] || 'http://127.0.0.1:8765';
const browser = await chromium.launch({
  executablePath: process.env.PROSPECT_CHROMIUM_EXECUTABLE || undefined,
  headless: true,
});
const campaignName = 'Demo nursery packaging trade show';
const leadKey = 'polymer-prospect-v1';
const campaignKey = 'polymer-prospect-campaigns-v1';
const impactKey = 'polymer-prospect-company-impact-v1';
const errors = [];

async function navigate(page, id) {
  await page.locator(`nav a[href="#${id}"]`).click();
  await page.locator(`#${id}`).waitFor({ state: 'visible' });
}

async function snapshot(page, campaignId) {
  return page.evaluate(id => {
    const cells = row => [...row.cells].map(cell => cell.textContent);
    const text = (selector, root = document) => root.querySelector(selector).textContent;
    const source = name => cells([...document.querySelectorAll('#source-performance-rows tr')]
      .find(row => row.cells[0].textContent === name)).slice(1, 4);
    const agriculture = [...document.querySelectorAll('#targets article')]
      .find(card => text('strong', card).startsWith('Agriculture'));
    const segment = [...agriculture.querySelectorAll('tbody tr')]
      .find(row => row.cells[0].textContent === 'Nursery supplies');
    const stage = status => text(`#status-chart [data-lead-status="${status}"] strong`);
    const calendarLead = document.querySelector('.calendar-event[data-lead-id="1"]');
    const campaign = [...document.querySelectorAll('[data-campaign-id]')].find(card => card.dataset.campaignId === id);
    return {
      website: source('Website Inquiry'),
      tradeShow: source('Trade Show'),
      agriculture: [...agriculture.querySelectorAll('dd')].map(cell => cell.textContent),
      industryValue: [...document.querySelectorAll('#industry-value-chart .analysis-bar-row')]
        .find(row => text('span', row) === 'Agriculture').querySelector('strong').textContent,
      nurserySupplies: cells(segment).slice(1, 4),
      overall: [stage('Qualified'), stage('Proposal'), text('#analysis-summary').match(/Known open estimated value: (\$[\d,.]+)/)[1]],
      week: text('#calendar-month'),
      weekTotal: Number(text('#calendar-selection-total strong').match(/\d+/)[0]),
      weekQualified: Number(text('[data-calendar-status="Qualified"] .calendar-status-count')),
      overallDue: Number(document.querySelectorAll('#stats .stat strong')[3].textContent),
      meadowlineCalendar: calendarLead?.getAttribute('aria-label') ?? null,
      campaign: [...campaign.querySelectorAll('[data-campaign-result]')].map(value => value.textContent),
    };
  }, campaignId);
}

try {
  const context = await browser.newContext({ timezoneId: 'UTC' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00Z'));
  await page.goto(url);
  await page.locator('#campaign-list article').first().waitFor();
  assert.equal(await page.locator('#campaign-list article').count(), 2);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), campaignKey), null);
  const getLeadStorage = () => page.evaluate(key => localStorage.getItem(key), leadKey);
  const originalLeads = await getLeadStorage();
  assert.ok(JSON.parse(originalLeads).every(row => !Object.hasOwn(row, 'campaignId')));

  await page.locator('#campaign-add').click();
  const form = page.locator('#campaign-form');
  const savePlan = form.getByRole('button', { name: 'Save plan' });
  for (const [name, value] of Object.entries({
    name: campaignName, channel: 'Trade Show', target: 'Agriculture / Nursery supplies',
    objective: 'Discuss hypothetical nursery packaging needs.',
    start: '2026-12-14', end: '2026-12-13',
  })) {
    await form.locator(`[name="${name}"]`).fill(value);
  }
  await savePlan.click();
  assert.match(await page.locator('#campaign-form-error').textContent(), /on or after/);
  await form.locator('[name="end"]').fill('2026-12-20');
  await form.locator('[name="status"]').selectOption('Active');
  await savePlan.click();
  const card = page.locator('#campaign-list article').filter({ has: page.getByRole('heading', { name: campaignName, exact: true }) });
  const campaignId = await card.getAttribute('data-campaign-id');
  assert.ok(campaignId);
  assert.equal(await getLeadStorage(), originalLeads);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), impactKey), null);

  await page.locator('#industry-measure').selectOption('value');
  const before = await snapshot(page, campaignId);
  assert.deepEqual(before, {
    website: ['4', '1', '$5,000.00'],
    tradeShow: ['3', '1', '$8,500.00'],
    agriculture: ['5', '2', '$8,500.00', '1'],
    industryValue: '$8,500.00',
    nurserySupplies: ['2', '1', '$4,000.00'],
    overall: ['5', '4', '$39,500.00'],
    week: 'Dec 14, 2026 – Dec 20, 2026',
    weekTotal: 4, weekQualified: 1, overallDue: 12, meadowlineCalendar: null,
    campaign: ['0', '0', '$0.00', '0'],
  });

  await navigate(page, 'customers');
  const meadowlineEditor = page.locator('#rows').getByRole('button', { name: 'Edit Meadowline Growers' });
  await meadowlineEditor.click();
  const field = name => page.locator(`#${name}-field`);
  const original = {
    campaignId: '', leadSource: 'Website Inquiry', status: 'Contacted',
    opportunityValue: '1000', priority: 'Medium', follow: '2026-11-04',
  };
  const changed = {
    campaignId, leadSource: 'Trade Show', status: 'Qualified',
    opportunityValue: '2500', priority: 'High', follow: '2026-12-14',
  };
  const assertFields = async values => {
    for (const [name, value] of Object.entries({ ...values, industry: 'Agriculture', customerSegment: 'Nursery supplies' })) {
      assert.equal(await field(name).inputValue(), value, name);
    }
  };
  const saveLead = async values => {
    for (const [name, value] of Object.entries(values)) {
      if (name === 'opportunityValue' || name === 'follow') await field(name).fill(value);
      else await field(name).selectOption(value);
    }
    await page.locator('#form').getByRole('button', { name: 'Save lead' }).click();
  };

  await assertFields(original);
  await field('campaignId').selectOption(campaignId);
  assert.equal(await field('leadSource').inputValue(), 'Website Inquiry');
  await saveLead(changed);

  const after = await snapshot(page, campaignId);
  assert.deepEqual(after, {
    website: ['3', '1', '$4,000.00'],
    tradeShow: ['4', '2', '$11,000.00'],
    agriculture: ['5', '3', '$10,000.00', '2'],
    industryValue: '$10,000.00',
    nurserySupplies: ['2', '2', '$5,500.00'],
    overall: ['6', '4', '$41,000.00'],
    week: before.week,
    weekTotal: 5, weekQualified: 2, overallDue: 12,
    meadowlineCalendar: 'Meadowline Growers — Qualified, follow-up Dec 14, 2026, due or overdue',
    campaign: ['1', '1', '$2,500.00', '0'],
  });

  await page.reload();
  await meadowlineEditor.click();
  await assertFields(changed);
  await page.locator('#close').click();
  assert.deepEqual(await snapshot(page, campaignId), after);

  await navigate(page, 'overview');
  // Source filters remain scoped to the original analytical panels.
  await page.locator('#overview-analysis-filters-lead_source').selectOption('Website Inquiry');
  assert.match(await page.locator('#analysis-summary').textContent(), /^3 matching/);
  assert.deepEqual(await card.locator('[data-campaign-result]').allTextContents(), after.campaign);
  await page.locator('#overview-analysis-filters [data-reset-analysis]').click();
  // Completion keeps a linked campaign resolvable under its original ID.
  await card.getByRole('button', { name: `Edit ${campaignName}` }).click();
  await form.locator('[name="status"]').selectOption('Completed');
  await savePlan.click();
  assert.equal(await card.getAttribute('data-campaign-id'), campaignId);
  assert.deepEqual(await card.locator('[data-campaign-result]').allTextContents(), after.campaign);

  await navigate(page, 'customers');
  await meadowlineEditor.click();
  await assertFields(changed);
  await saveLead(original);
  await page.reload();
  const restored = await snapshot(page, campaignId);
  assert.deepEqual(restored, before);
  assert.deepEqual(JSON.parse(await getLeadStorage()), JSON.parse(originalLeads));

  await navigate(page, 'overview');
  await page.setViewportSize({ width: 390, height: 844 });
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#theme-toggle').click();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await card.getByRole('button', { name: `Edit ${campaignName}` }).click();
    assert.ok(await page.locator('#campaign-editor').evaluate(dialog => dialog.getBoundingClientRect().width <= innerWidth));
    assert.equal(await form.locator('[name="status"]').inputValue(), 'Completed');
    await page.locator('#campaign-close').click();
  }

  // Check an unreadable plan store in a separate context from the restored demo.
  const recoveryContext = await browser.newContext({ timezoneId: 'UTC' });
  const recovery = await recoveryContext.newPage();
  recovery.on('pageerror', error => errors.push(error.message));
  await recovery.addInitScript(({ key, planKey, serialized, id }) => {
    if (localStorage.getItem(key) !== null) return;
    const records = JSON.parse(serialized);
    records.find(record => record.id === '1').campaignId = id;
    localStorage.setItem(key, JSON.stringify(records));
    localStorage.setItem(key + '-recycling-samples-1', 'done');
    localStorage.setItem(key + '-weekly-followups-1', 'done');
    localStorage.setItem(planKey, 'broken JSON');
  }, { key: leadKey, planKey: campaignKey, serialized: originalLeads, id: campaignId });
  await recovery.goto(url);
  assert.equal(await recovery.locator('#campaign-add').isDisabled(), true);
  await navigate(recovery, 'customers');
  await recovery.locator('#rows').getByRole('button', { name: 'Edit Meadowline Growers' }).click();
  assert.equal(await recovery.locator('#campaignId-field').inputValue(), campaignId);
  assert.equal(await recovery.locator('#campaignId-field option:checked').textContent(), 'Saved campaign unavailable');
  await recovery.locator('#form').getByRole('button', { name: 'Save lead' }).click();
  const recovered = await recovery.evaluate(key => JSON.parse(localStorage.getItem(key)), leadKey);
  assert.equal(recovered.find(record => record.id === '1').campaignId, campaignId);
  assert.equal(await recovery.evaluate(key => localStorage.getItem(key), campaignKey), 'broken JSON');
  await recoveryContext.close();
  assert.deepEqual(errors, []);

  console.log(JSON.stringify({ before, after, restored }, null, 2));
  console.log('PASS: hypothetical plans, date validation, stable IDs, optional associations, source independence, live results, reload/restoration, filter scope, safe storage, and mobile themes.');
} finally {
  await browser.close();
}
