'use strict';
(() => {
  const key = 'polymer-prospect-campaigns-v1';
  const $ = id => document.getElementById('campaign-' + id);
  const fields = ['name', 'channel', 'status', 'start', 'end', 'budget', 'notes', 'industry', 'goal', 'targetLeads'];
  const channels = ['Email', 'LinkedIn', 'Trade show', 'Website', 'Phone outreach', 'Other'];
  const targetIndustries = Array.from(document.getElementById('industry-field').options, option => option.value);
  targetIndustries.forEach(industry => $('industry').add(new Option(industry, industry)));
  const nonnegativeInteger = value => value.trim() !== '' && Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 1e9;
  const statuses = ['Planned', 'Active', 'Paused', 'Completed'];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const money = value => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'}).format(value);
  const validDate = value => value === '' || (/^\d{4}-\d{2}-\d{2}$/.test(value) && value.slice(0,4) !== '0000' && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value);
  const valid = record => record && typeof record.leads === 'string' && (record.sampleLinks === undefined || (Array.isArray(record.sampleLinks) && record.sampleLinks.every(link => link && typeof link.id === 'string' && typeof link.company === 'string'))) && typeof record.id === 'string' && fields.every(field => typeof record[field] === 'string') && record.name.trim() && record.name.length <= 120 && record.notes.length <= 3000 && record.goal.length <= 1000 && (record.industry === '' || targetIndustries.includes(record.industry)) && (record.targetLeads === '' || nonnegativeInteger(record.targetLeads)) && channels.includes(record.channel) && statuses.includes(record.status) && validDate(record.start) && validDate(record.end) && (!record.start || !record.end || record.end >= record.start) && (record.budget === '' || (record.budget.trim() !== '' && Number.isFinite(Number(record.budget)) && Number(record.budget) >= 0 && Number(record.budget) <= 1e9)) && record.leads.trim() !== '' && Number.isInteger(Number(record.leads)) && Number(record.leads) >= 0 && Number(record.leads) <= 1e9;
  let records = [], editing = null, readable = true;
  try {
    let stored = JSON.parse(localStorage.getItem(key) || '[]');
    // Older campaigns gain optional planning fields in memory; storage changes only on save.
    if (Array.isArray(stored)) stored = stored.map(record => record && typeof record === 'object' ? {...record, ...Object.fromEntries(['industry', 'goal', 'targetLeads'].map(field => [field, record[field] === undefined ? '' : record[field]]))} : record);
    if (!Array.isArray(stored) || !stored.every(valid) || new Set(stored.map(r => r.id)).size !== stored.length) throw new Error('Invalid data');
    records = stored;
  } catch {
    readable = false;
    $('message').textContent = 'Saved campaigns could not be read. Existing data has been preserved; campaign changes are disabled in this browser.';
    $('add').disabled = true;
  }
  let snapshot;
  try { snapshot = localStorage.getItem(key); } catch { /* Read error already reported above. */ }
  function persist(next) {
    if (!readable) return false;
    try {
      if (localStorage.getItem(key) !== snapshot) {
        $('error').textContent = 'Campaigns changed in another tab. Reload this page before saving.';
        return false;
      }
      const serialized = JSON.stringify(next);
      localStorage.setItem(key, serialized);
      snapshot = serialized;
      records = next;
      render();
      return true;
    } catch {
      $('error').textContent = 'Could not save campaigns. Browser storage may be full or unavailable. Your entered values are still here.';
      return false;
    }
  }
  const sampleMarker = key + '-linked-examples-v1';
  const examples = [
    {id:'fictional-campaign-packaging',name:'Fictional · Packaging email introduction',channel:'Email',industry:'Packaging',targetLeads:'6',budget:'350',goal:'Introduce recycled packaging materials to potential buyers.',sampleLinks:[{id:'0',company:'Aster Packaging Works'},{id:'6',company:'Cobalt Container Studio'},{id:'10',company:'Clover Protective Pack'}]},
    {id:'fictional-campaign-agriculture',name:'Fictional · Agriculture trade show',channel:'Trade show',industry:'Agriculture',targetLeads:'5',budget:'800',goal:'Explore nursery container and agricultural film opportunities.',sampleLinks:[{id:'1',company:'Meadowline Growers'},{id:'5',company:'Fieldcrest Nursery Supply'},{id:'8',company:'Oakfern Farm Products'}]},
    {id:'fictional-campaign-recycling',name:'Fictional · Recycling partner outreach',channel:'LinkedIn',industry:'Recycling',targetLeads:'5',budget:'200',goal:'Identify potential recycling partners and discuss material requirements.',sampleLinks:[{id:'sample-recycling-1',company:'Loopfern Recovery Works'},{id:'sample-recycling-2',company:'Cedarcycle Film Recovery'},{id:'sample-recycling-3',company:'Fieldloop Polymer Reclaim'},{id:'sample-recycling-4',company:'Greenarc Materials Sorting'}]}
  ].map(record => ({status:'Active',start:'2026-11-01',end:'2026-12-31',leads:'0',notes:'Fictional demonstration campaign. All linked sample companies and opportunity values are illustrative.',...record}));
  const campaignFor = lead => {
    if (typeof lead.campaignId === 'string') return lead.campaignId;
    if (lead.verified === true) return '';
    return records.find(record => record.sampleLinks?.some(link => link.id === lead.id && link.company === lead.company))?.id || '';
  };
  function result(record) {
    const linked = window.campaignCRM.getLeads().filter(lead => campaignFor(lead) === record.id);
    const active = linked.filter(lead => ['Qualified','Proposal'].includes(lead.status));
    const valued = active.filter(lead => typeof lead.opportunityValue === 'string' && lead.opportunityValue.trim() !== '' && Number.isFinite(Number(lead.opportunityValue)) && Number(lead.opportunityValue) >= 0);
    return {linked,count:linked.length,active:active.length,qualified:linked.filter(lead => ['Qualified','Proposal','Closed'].includes(lead.status)).length,pipeline:valued.reduce((total,lead) => total+Number(lead.opportunityValue),0),valued:valued.length};
  }
  function fillCampaignSelector(lead) {
    const selector = document.getElementById('campaignId-field');
    const selected = lead ? campaignFor(lead) : '';
    selector.replaceChildren(new Option('No campaign',''));
    records.forEach(record => selector.add(new Option(record.name,record.id)));
    if (selected && !records.some(record => record.id === selected)) selector.add(new Option('Removed campaign (excluded from results)',selected));
    selector.value = selected;
    selector.disabled = !readable;
  }
  window.addEventListener('crm-lead-editor-open', event => fillCampaignSelector(event.detail));
  window.addEventListener('crm-leads-changed', () => render());
  $('comparison-cards').onclick = event => {
    const button = event.target.closest('button[data-linked-lead]');
    if (button) window.campaignCRM.openLead(button.dataset.linkedLead);
  };
  // Compare all campaigns by default; exclusions last for this page session only.
  const excluded = new Set();
  function renderComparison() {
    const selected = records.filter(record => !excluded.has(record.id));
    $('comparison-options').innerHTML = records.map(record => `<label><input type="checkbox" data-compare-id="${escape(record.id)}" ${excluded.has(record.id) ? '' : 'checked'}> <span>${escape(record.name)}</span></label>`).join('');
    $('comparison-picker').hidden = records.length === 0;
    $('select-all').disabled = records.length === 0;
    $('clear-selection').disabled = selected.length === 0;
    const leads = selected.reduce((total,record) => total + result(record).count, 0);
    const budgets = selected.filter(record => record.budget !== '');
    $('comparison-summary').textContent = !records.length ? 'Add campaigns to compare their results here.' : !selected.length ? 'Select at least one campaign to see its results.' : `${selected.length} of ${records.length} campaigns selected · ${leads} linked leads · ${money(budgets.reduce((total,record) => total + Number(record.budget), 0))} planned budget (${budgets.length} of ${selected.length} provided).`;
    const maxLeads = Math.max(1, ...selected.map(record => result(record).count));
    $('comparison-cards').innerHTML = selected.map(record => {
      const metrics = result(record);
      const hasGoal = record.targetLeads !== '';
      const goal = Number(record.targetLeads), leads = result(record).count;
      const percent = hasGoal && goal > 0 ? Math.round(leads / goal * 100) : null;
      const progress = !hasGoal ? 'No lead goal set' : goal === 0 ? 'Goal met (target: 0 leads)' : `${percent}% of lead goal · ${leads} / ${goal} leads`;
      return `<article class="campaign-result" data-result-campaign="${escape(record.id)}"><h3>${escape(record.name)}</h3><p>${escape(record.channel)} · ${escape(record.industry || 'All industries')}</p><p>${escape(record.status)} · ${record.start || 'No start date'}${record.end ? ' → ' + record.end : ''}</p>
      <div class="campaign-result-leads"><strong>${leads}</strong> linked leads</div><div class="campaign-lead-track" aria-hidden="true"><span style="width:${leads / maxLeads * 100}%"></span></div><p class="campaign-scale-note">Lead bars share the same scale across selected campaigns.</p>
      <p class="campaign-result-progress">${progress}</p>${percent === null ? '' : `<meter min="0" max="100" value="${Math.min(100,percent)}" aria-label="${escape(record.name)} lead goal progress">${percent}%</meter>`}
      <dl><dt>Qualified or later</dt><dd>${metrics.qualified} / ${metrics.count} (${metrics.count ? Math.round(metrics.qualified / metrics.count * 100) : 0}%)</dd><dt>Active opportunities</dt><dd>${metrics.active}</dd><dt>Estimated active pipeline (USD)</dt><dd>${money(metrics.pipeline)} (${metrics.valued} of ${metrics.active} active leads have values; not revenue)</dd><dt>Campaign goal</dt><dd>${escape(record.goal || 'Not set')}</dd><dt>Planned budget</dt><dd>${record.budget === '' ? 'Not estimated' : money(Number(record.budget))}</dd></dl><details><summary>Linked leads (${metrics.count})</summary>${metrics.count ? `<ul class="campaign-linked-leads">${metrics.linked.map(lead => `<li><button type="button" data-linked-lead="${escape(lead.id)}">${escape(lead.company)}</button><span>${escape(lead.status)}</span></li>`).join('')}</ul>` : '<p>No linked leads. Choose this campaign in a lead’s editor.</p>'}</details></article>`;
    }).join('');
  }
  $('comparison-options').onchange = event => {
    const checkbox = event.target.closest('input[data-compare-id]');
    if (!checkbox) return;
    if (checkbox.checked) excluded.delete(checkbox.dataset.compareId); else excluded.add(checkbox.dataset.compareId);
    // Keep keyboard focus when the selection controls are rebuilt.
    const id = checkbox.dataset.compareId;
    renderComparison();
    Array.from($('comparison-options').querySelectorAll('input')).find(input => input.dataset.compareId === id)?.focus({preventScroll:true});
  };
  $('select-all').onclick = () => { excluded.clear(); renderComparison(); };
  $('clear-selection').onclick = () => { records.forEach(record => excluded.add(record.id)); renderComparison(); };
  function render() {
    const totals = [['Campaigns', records.length], ['Active campaigns', records.filter(r => r.status === 'Active').length], ['Planned budget', money(records.reduce((n,r) => n + Number(r.budget), 0))], ['Linked leads', records.reduce((n,r) => n + result(r).count, 0)]];
    $('stats').innerHTML = totals.map(([label,value]) => `<div class="stat"><div class="stat-top">${label}</div><strong>${value}</strong></div>`).join('');
    $('rows').innerHTML = records.map(r => `<tr><td><strong>${escape(r.name)}</strong>${r.notes ? `<p class="campaign-note">${escape(r.notes)}</p>` : ''}</td><td>${escape(r.channel)}</td><td>${escape(r.industry || 'All industries')}</td><td class="campaign-goal">${escape(r.goal || 'Not set')}</td><td>${escape(r.status)}</td><td>${r.start || 'Unscheduled'}${r.end ? ' → ' + r.end : ''}</td><td>${r.budget === '' ? 'Not estimated' : money(Number(r.budget))}</td><td>${result(r).count}${r.targetLeads === '' ? '<p>No lead goal</p>' : `<p>Goal: ${Number(r.targetLeads)} leads</p><p>${result(r).count >= Number(r.targetLeads) ? 'Goal met' : `${Number(r.targetLeads) - result(r).count} to go`}</p>`}</td><td><button type="button" data-campaign-id="${escape(r.id)}" aria-label="Edit ${escape(r.name)}">Edit</button></td></tr>`).join('');
    $('empty').hidden = records.length > 0;
    renderComparison();
  }
  function open(record) {
    editing = record?.id ?? null;
    $('form').reset();
    $('error').textContent = '';
    $('end').setCustomValidity('');
    $('name').setCustomValidity('');
    $('leads').value = record ? result(record).count : 0;
    $('legacy-total').textContent = record && Number(record.leads) > 0 ? `Previous manual total: ${record.leads} (preserved, excluded from linked results).` : '';
    if (record) fields.forEach(field => { $(field).value = record[field]; });
    $('dialog-title').textContent = record ? 'Edit campaign' : 'Add campaign';
    $('delete').hidden = !record;
    $('editor').showModal();
    $('name').focus();
  }
  $('add').onclick = () => open();
  $('close').onclick = () => $('editor').close();
  $('rows').onclick = event => {
    const button = event.target.closest('button[data-campaign-id]');
    if (button) open(records.find(r => r.id === button.dataset.campaignId));
  };
  $('name').oninput = () => $('name').setCustomValidity('');
  const validateDates = () => $('end').setCustomValidity($('start').value && $('end').value && $('end').value < $('start').value ? 'End date must be on or after the start date.' : '');
  $('start').oninput = validateDates;
  $('end').oninput = validateDates;
  $('form').onsubmit = event => {
    event.preventDefault();
    $('name').setCustomValidity($('name').value.trim() ? '' : 'Enter a campaign name.');
    validateDates();
    if (!$('form').reportValidity()) return;
    const record = {...records.find(r => r.id === editing), leads: records.find(r => r.id === editing)?.leads || '0', id: editing || crypto.randomUUID(), ...Object.fromEntries(fields.map(field => [field, $(field).value.trim()]))};
    if (!valid(record)) { $('error').textContent = 'Check the campaign fields and try again.'; return; }
    if (persist(editing ? records.map(r => r.id === editing ? record : r) : [...records, record])) {
      $('editor').close();
      $('message').textContent = 'Campaign saved in this browser.';
    }
  };
  $('delete').onclick = () => {
    if (editing && confirm('Delete this campaign? Its linked leads will remain in the CRM and will no longer count toward campaign results.') && persist(records.filter(r => r.id !== editing))) {
      $('editor').close();
      $('message').textContent = 'Campaign deleted.';
    }
  };
  // Only append fictional campaigns; sample links are identity-checked display defaults.
  // Explicit No campaign or a different assignment on a lead always wins.
  if (readable) {
    try {
      if (localStorage.getItem(sampleMarker) !== 'done') {
        const next = [...records, ...examples.filter(example => !records.some(record => record.id === example.id))];
        if (persist(next)) localStorage.setItem(sampleMarker,'done');
      }
    } catch { $('message').textContent = 'Fictional examples could not be saved. Existing records were preserved.'; }
  }
  render();
})();
