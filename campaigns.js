'use strict';
(() => {
  const key = 'polymer-prospect-campaigns-v1';
  const $ = id => document.getElementById('campaign-' + id);
  const fields = ['name', 'channel', 'status', 'start', 'end', 'budget', 'leads', 'notes'];
  const channels = ['Email', 'LinkedIn', 'Trade show', 'Website', 'Phone outreach', 'Other'];
  const statuses = ['Planned', 'Active', 'Paused', 'Completed'];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const money = value => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'}).format(value);
  const validDate = value => value === '' || (/^\d{4}-\d{2}-\d{2}$/.test(value) && value.slice(0,4) !== '0000' && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value);
  const valid = record => record && typeof record.id === 'string' && fields.every(field => typeof record[field] === 'string') && record.name.trim() && record.name.length <= 120 && record.notes.length <= 3000 && channels.includes(record.channel) && statuses.includes(record.status) && validDate(record.start) && validDate(record.end) && (!record.start || !record.end || record.end >= record.start) && (record.budget === '' || (record.budget.trim() !== '' && Number.isFinite(Number(record.budget)) && Number(record.budget) >= 0 && Number(record.budget) <= 1e9)) && record.leads.trim() !== '' && Number.isInteger(Number(record.leads)) && Number(record.leads) >= 0 && Number(record.leads) <= 1e9;
  let records = [], editing = null, readable = true;
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '[]');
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
  function render() {
    const totals = [['Campaigns', records.length], ['Active campaigns', records.filter(r => r.status === 'Active').length], ['Planned budget', money(records.reduce((n,r) => n + Number(r.budget), 0))], ['Reported leads', records.reduce((n,r) => n + Number(r.leads), 0)]];
    $('stats').innerHTML = totals.map(([label,value]) => `<div class="stat"><div class="stat-top">${label}</div><strong>${value}</strong></div>`).join('');
    $('rows').innerHTML = records.map(r => `<tr><td><strong>${escape(r.name)}</strong>${r.notes ? `<p class="campaign-note">${escape(r.notes)}</p>` : ''}</td><td>${escape(r.channel)}</td><td>${escape(r.status)}</td><td>${r.start || 'Unscheduled'}${r.end ? ' → ' + r.end : ''}</td><td>${r.budget === '' ? 'Not estimated' : money(Number(r.budget))}</td><td>${Number(r.leads)}</td><td><button type="button" data-campaign-id="${escape(r.id)}" aria-label="Edit ${escape(r.name)}">Edit</button></td></tr>`).join('');
    $('empty').hidden = records.length > 0;
  }
  function open(record) {
    editing = record?.id ?? null;
    $('form').reset();
    $('error').textContent = '';
    $('end').setCustomValidity('');
    $('name').setCustomValidity('');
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
    const record = {...records.find(r => r.id === editing), id: editing || crypto.randomUUID(), ...Object.fromEntries(fields.map(field => [field, $(field).value.trim()]))};
    if (!valid(record)) { $('error').textContent = 'Check the campaign fields and try again.'; return; }
    if (persist(editing ? records.map(r => r.id === editing ? record : r) : [...records, record])) {
      $('editor').close();
      $('message').textContent = 'Campaign saved in this browser.';
    }
  };
  $('delete').onclick = () => {
    if (editing && confirm('Delete this campaign?') && persist(records.filter(r => r.id !== editing))) {
      $('editor').close();
      $('message').textContent = 'Campaign deleted.';
    }
  };
  render();
})();
