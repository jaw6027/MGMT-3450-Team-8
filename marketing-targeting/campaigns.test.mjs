import assert from 'node:assert/strict';
import test from 'node:test';
import './analytics-core.js';
import './lead-adapter.js';
import './campaigns.js';

const { readDefinitions, campaignResults } = globalThis.ProspectCampaigns;

test('hypothetical definitions have complete plans and stable IDs', () => {
  const samples = readDefinitions(null);
  assert.equal(samples.length, 2);
  assert.deepEqual(readDefinitions(null), samples);
  assert.notEqual(readDefinitions(null)[0], samples[0]);

  const [first, second] = samples;
  const completed = { ...first, name: 'Renamed demo', status: 'Completed' };
  assert.deepEqual(readDefinitions(JSON.stringify([completed, second])), [completed, second]);
  assert.equal(completed.id, first.id);
  for (const records of [
    [first, first],
    [{ ...first, id: '' }],
    [{ ...first, name: '  ' }],
    [{ ...first, channel: '' }],
    [{ ...first, target: '' }],
    [{ ...first, objective: '' }],
    [{ ...first, start: '2026-02-30' }],
    [{ ...first, end: '2026-01-01' }],
    [{ ...first, status: 'Archived' }],
  ]) {
    assert.throws(() => readDefinitions(JSON.stringify(records)), /Invalid campaign definitions/);
  }
  assert.throws(() => readDefinitions('broken JSON'), SyntaxError);
});

test('campaign results reuse open and active stage rules and preserve inputs', () => {
  const campaigns = readDefinitions(null).map(Object.freeze);
  const [first, second] = campaigns;
  const lead = (id, status, opportunityValue, campaignId = first.id) =>
    Object.freeze({ id, status, opportunityValue, leadSource: 'Referral', campaignId });

  const records = Object.freeze([
    lead('new', 'New', '100.25'),
    lead('contacted', 'Contacted', ''),
    lead('qualified', 'Qualified', 0),
    lead('proposal', 'Proposal', '900.50'),
    lead('closed', 'Closed', '5000'),
    lead('closed-no-estimate', 'Closed', ''),
    lead('unassigned', 'Qualified', '2040', ''),
    lead('unavailable-campaign', 'New', '67', 'missing-id'),
    Object.freeze({ id: 'legacy', status: 'Proposal', opportunityValue: '323' }),
    lead('second-campaign', 'New', '', second.id),
  ]);
  Object.freeze(campaigns);
  const before = structuredClone({ campaigns, records });
  assert.deepEqual(campaignResults(campaigns, records), [
    {
      id: first.id, linkedLeads: 6, activeOpportunities: 2,
      estimated_open_pipeline: 1000.75, currency: 'USD', open_leads: 4, missing_estimates: 1, value_available: true,
    },
    {
      id: second.id, linkedLeads: 1, activeOpportunities: 0,
      estimated_open_pipeline: 0, currency: 'USD', open_leads: 1, missing_estimates: 1, value_available: false,
    },
  ]);
  assert.deepEqual({ campaigns, records }, before);
});

test('numeric zero is known, blank is missing, and no links produce zero results', () => {
  const [first, second] = readDefinitions(null);
  const records = [
    { id: 'zero', campaignId: first.id, status: 'Qualified', opportunityValue: 0 },
    { id: 'blank', campaignId: first.id, status: 'Proposal', opportunityValue: '   ' },
  ];
  const [linked, empty] = campaignResults([first, second], records);
  assert.deepEqual(
    [linked.linkedLeads, linked.activeOpportunities, linked.estimated_open_pipeline, linked.missing_estimates, linked.value_available],
    [2, 2, 0, 1, true],
  );
  assert.deepEqual(
    [empty.linkedLeads, empty.activeOpportunities, empty.estimated_open_pipeline, empty.missing_estimates, empty.value_available],
    [0, 0, 0, 0, true],
  );
});
