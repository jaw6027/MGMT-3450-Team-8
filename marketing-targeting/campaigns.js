/* Hypothetical campaign planning uses its own store; results come from saved leads. */
(function (root) {
  'use strict';

  const storageKey = 'polymer-prospect-campaigns-v1';
  const statuses = ['Planned', 'Active', 'Completed'];
  const fieldNames = ['name', 'channel', 'target', 'objective', 'start', 'end', 'status'];
  const textLimits = { name: 100, channel: 100, target: 120, objective: 500 };
  const samples = [
    {
      id: 'demo-grower-webinar', name: 'Grower packaging webinar', channel: 'Website',
      target: 'Agriculture · Growers', objective: 'Invite growers to discuss reusable harvest containers.',
      start: '2026-12-15', end: '2026-12-18', status: 'Planned',
    },
    {
      id: 'demo-recycling-outreach', name: 'Recycling facility outreach', channel: 'Direct Outreach',
      target: 'Recycling · Material processing', objective: 'Ask processors about their material handling needs.',
      start: '2026-12-07', end: '2026-12-18', status: 'Active',
    },
  ];

  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01') return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function validDefinition(record) {
    return !!record && typeof record.id === 'string' && !!record.id.trim() &&
      Object.entries(textLimits).every(([field, limit]) =>
        typeof record[field] === 'string' && record[field].trim().length > 0 && record[field].length <= limit) &&
      statuses.includes(record.status) && validDate(record.start) && validDate(record.end) && record.start <= record.end;
  }

  function readDefinitions(raw) {
    if (raw === null) return samples.map(record => ({ ...record }));
    const records = JSON.parse(raw);
    if (!Array.isArray(records) || !records.every(validDefinition) || new Set(records.map(record => record.id)).size !== records.length) {
      throw new TypeError('Invalid campaign definitions.');
    }
    return records;
  }

  function campaignResults(definitions, leads) {
    const analytics = root.ProspectAnalytics;
    const groups = new Map(definitions.map(record => [record.id, []]));
    for (const lead of leads) groups.get(lead.campaignId)?.push(lead);
    return definitions.map(({ id }) => {
      const linked = root.ProspectLeadAdapter.mapLeads(groups.get(id));
      return {
        id,
        linkedLeads: analytics.totalLeadCount(linked),
        activeOpportunities: analytics.qualifiedActiveOpportunityCount(linked),
        ...analytics.pipelineSummary(linked),
      };
    });
  }

  function create({ getLeads }) {
    const el = id => document.getElementById(id);
    const list = el('campaign-list');
    const editor = el('campaign-editor');
    const form = el('campaign-form');
    const picker = el('campaignId-field');
    const add = el('campaign-add');
    const storageMessage = el('campaign-storage-message');
    const formError = el('campaign-form-error');
    const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
    const escape = value => String(value).replace(/[&<>"']/g, character =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

    let baseline, definitions = [], editing = null;
    try {
      baseline = localStorage.getItem(storageKey);
      definitions = readDefinitions(baseline);
    } catch {
      add.disabled = true;
      storageMessage.textContent = 'Campaign plans could not be read. Saved data has been preserved. Restore access or recover the plans, then reload.';
    }

    function render() {
      let results = [];
      try {
        results = campaignResults(definitions, getLeads());
        el('campaign-results-message').textContent = '';
      } catch {
        el('campaign-results-message').textContent = 'Campaign results are unavailable. Check linked lead records and estimates.';
      }
      list.innerHTML = definitions.map((record, index) => {
        const result = results[index];
        const metrics = result ? `<dl class="campaign-metrics">
          <div><dt>Linked leads / inquiries</dt><dd data-campaign-result="linked">${result.linkedLeads}</dd></div>
          <div><dt>Active opportunities</dt><dd data-campaign-result="active">${result.activeOpportunities}</dd></div>
          <div><dt>Known open estimated opportunity value</dt><dd data-campaign-result="value">${result.value_available ? money.format(result.estimated_open_pipeline) : 'Value unavailable'}</dd></div>
          <div><dt>Open leads missing estimates</dt><dd data-campaign-result="missing">${result.missing_estimates}</dd></div>
        </dl>` : '';
        return `<article class="campaign-card" data-campaign-id="${escape(record.id)}">
          <div class="campaign-card-head"><h3>${escape(record.name)}</h3><span>${escape(record.status)}</span></div>
          <p>${escape(record.objective)}</p>
          <dl class="campaign-plan">
            <div><dt>Channel</dt><dd>${escape(record.channel)}</dd></div>
            <div><dt>Target industry or segment</dt><dd>${escape(record.target)}</dd></div>
            <div><dt>Planned dates</dt><dd><time datetime="${record.start}">${record.start}</time> to <time datetime="${record.end}">${record.end}</time></dd></div>
          </dl>
          ${metrics}
          <button type="button" data-campaign-edit="${escape(record.id)}" aria-label="Edit ${escape(record.name)}">Edit plan</button>
        </article>`;
      }).join('') || (add.disabled ? '' : '<p>No campaign plans yet.</p>');
    }

    function setLeadCampaign(id = '') {
      picker.replaceChildren(new Option('No campaign', ''));
      for (const { id: campaignId, name, status } of definitions) {
        picker.add(new Option(`${name} (${status})`, campaignId));
      }
      if (id && !definitions.some(record => record.id === id)) {
        picker.add(new Option('Saved campaign unavailable', id));
      }
      picker.value = id;
    }

    function open(record = null) {
      editing = record?.id ?? null;
      form.reset();
      formError.textContent = '';
      el('campaign-editor-title').textContent = record ? 'Edit hypothetical campaign or activity' : 'Plan a hypothetical campaign or activity';
      if (record) {
        for (const field of fieldNames) form.elements.namedItem(field).value = record[field];
      }
      editor.showModal();
    }

    add.addEventListener('click', () => open());
    list.addEventListener('click', event => {
      const button = event.target.closest('[data-campaign-edit]');
      if (button) {
        const record = definitions.find(item => item.id === button.dataset.campaignEdit);
        if (record) open(record);
      }
    });
    el('campaign-close').addEventListener('click', () => editor.close());
    form.addEventListener('submit', event => {
      event.preventDefault();
      const fields = Object.fromEntries(fieldNames.map(field => [field, form.elements.namedItem(field).value.trim()]));
      const record = { id: editing ?? crypto.randomUUID(), ...fields };
      if (!validDefinition(record)) {
        formError.textContent = 'Complete the plan and enter an end date on or after its start date.';
        return;
      }
      const next = editing ? definitions.map(item => item.id === editing ? record : item) : [...definitions, record];
      try {
        if (localStorage.getItem(storageKey) !== baseline) {
          formError.textContent = 'Campaign plans changed in another tab. Copy your changes before reloading to see the latest plans.';
          return;
        }
        const saved = JSON.stringify(next);
        localStorage.setItem(storageKey, saved);
        baseline = saved;
      } catch {
        formError.textContent = 'Could not save the campaign plan to this browser.';
        return;
      }
      definitions = next;
      render();
      editor.close();
      storageMessage.textContent = 'Hypothetical plan saved in this browser.';
    });

    return { render, setLeadCampaign, getLeadCampaign: () => picker.value };
  }

  root.ProspectCampaigns = Object.freeze({ readDefinitions, campaignResults, create });
})(globalThis);
