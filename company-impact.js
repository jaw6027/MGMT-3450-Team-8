'use strict';

// Company Impact uses its original storage key, separate from CRM and theme data.
(() => {
  const key = 'polymer-prospect-company-impact-v1';
  const categories = [
    ['milestones', 'Milestone timeline', 'Add a milestone', 'Record company milestones and mark them complete as they happen.'],
    ['projects', 'Projects', 'Add a project', 'Track project descriptions, expected completion dates, and progress.'],
    ['accomplishments', 'Accomplishments', 'Add an accomplishment', 'Record a confirmed achievement or recognition.'],
    ['goals', 'Future goals', 'Add a future goal', 'Outline a company goal and how success will be measured.'],
    ['environment', 'Environmental impact', 'Add an environmental update', 'Add a measured result or a general environmental update.'],
    ['sustainability', 'Sustainability goals', 'Add a sustainability goal', 'Set a measurable goal, such as kilograms of waste avoided.'],
    ['gallery', 'Photo gallery', 'Add a photo', 'Upload a photo of materials, products, projects, equipment, or accomplishments.']
  ];
  const statuses = ['Planned', 'In progress', 'Completed'];
  const metrics = {
    collected: 'Collected',
    recycled: 'Recycled',
    reused: 'Reused',
    diverted: 'Kept out of landfills'
  };
  const photoCategories = ['Materials', 'Products', 'Projects', 'Equipment', 'Accomplishments'];
  const amountLimit = 1_000_000_000;
  const photoLimit = 350_000;
  const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 });
  const el = id => document.getElementById(id);
  const field = name => el('impact-' + name);
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const validDate = value => value === '' || (/^\d{4}-\d{2}-\d{2}$/.test(value)
    && value >= '0001-01-01' && value <= '9999-12-31'
    && Number.isFinite(Date.parse(value + 'T12:00:00Z'))
    && new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) === value);
  const validAmount = value => Number.isFinite(value) && value >= 0 && value <= amountLimit;
  const canFeature = category => category === 'Projects' || category === 'Accomplishments';
  const validPhoto = value => typeof value === 'string' && value.length <= photoLimit
    && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
  const byNewest = (a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title);
  const byMilestone = (a, b) => (a.date || '9999-12-32').localeCompare(b.date || '9999-12-32')
    || a.title.localeCompare(b.title);

  function valid(record) {
    if (!record || typeof record.id !== 'string' || !record.id
      || !categories.some(([id]) => id === record.category) || !statuses.includes(record.status)
      || !['title', 'details', 'source', 'date'].every(name => typeof record[name] === 'string')
      || !record.title.trim() || record.title.length > 120 || !record.details.trim()
      || record.details.length > 3000 || record.source.length > 300 || !validDate(record.date)
      || (record.sample !== undefined && typeof record.sample !== 'boolean')) return false;
    switch (record.category) {
      case 'projects':
        return (record.due === undefined || (typeof record.due === 'string' && validDate(record.due)))
          && (record.progress === undefined || (Number.isInteger(record.progress) && record.progress >= 0 && record.progress <= 100));
      case 'environment':
        return record.metric === undefined || (Object.hasOwn(metrics, record.metric) && validAmount(record.amount));
      case 'sustainability':
        return typeof record.unit === 'string' && record.unit.trim().length > 0 && record.unit.length <= 40
          && validAmount(record.current) && validAmount(record.target) && record.target >= 0.001
          && typeof record.due === 'string' && validDate(record.due);
      case 'gallery':
        return photoCategories.includes(record.photoCategory) && validPhoto(record.photo)
          && typeof record.featured === 'boolean' && (!record.featured || canFeature(record.photoCategory));
      default:
        return true;
    }
  }

  function readRecords() {
    const raw = localStorage.getItem(key);
    const saved = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(saved) || !saved.every(valid) || new Set(saved.map(record => record.id)).size !== saved.length) {
      throw new Error('Invalid company updates');
    }
    return saved;
  }

  let records = [];
  let editing = null;
  let readable = true;
  try {
    records = readRecords();
  } catch {
    readable = false;
    field('message').textContent = 'Company updates could not be read. Existing saved data was left unchanged. Restore access or recover the saved updates, then reload.';
  }

  const editor = field('editor');
  const form = field('form');
  field('category').innerHTML = categories.map(([id, title]) => `<option value="${id}">${title}</option>`).join('');
  field('category').querySelector('[value="milestones"]').textContent = 'Milestones';

  function weightTotals() {
    return Object.entries(metrics).map(([id, label]) => {
      const entries = records.filter(record => record.category === 'environment' && record.metric === id && !record.sample);
      return { label, amount: entries.reduce((total, record) => total + record.amount, 0), count: entries.length };
    });
  }

  function renderChart() {
    if (!readable) return '';
    const totals = weightTotals();
    const max = Math.max(1, ...totals.map(row => row.amount));
    return `<figure class="impact-chart">
      <figcaption>Recorded plastic by activity <span>(kg)</span></figcaption>
      <ul>${totals.map(({ label, amount, count }) => `<li>
        <span>${label}</span><strong>${count ? number.format(amount) + ' kg' : 'No entries'}</strong>
        <div class="impact-track" aria-hidden="true"><span style="width:${amount / max * 100}%"></span></div>
      </li>`).join('')}</ul>
      <p>The same plastic can appear in multiple activities. Sample entries are excluded.</p>
    </figure>`;
  }

  function progressDetails(record) {
    if (record.category === 'projects') {
      const value = record.status === 'Completed' ? 100 : record.progress;
      return `${record.due ? `<p>Expected completion: <time datetime="${record.due}">${record.due}</time></p>` : ''}
        ${value === undefined ? '' : `<div class="impact-progress"><span>${value}% complete</span>
        <progress aria-label="Project progress" max="100" value="${value}"></progress></div>`}`;
    }
    if (record.category === 'sustainability') {
      const percent = record.current / record.target * 100;
      return `<div class="impact-progress"><span>${number.format(record.current)} / ${number.format(record.target)} ${escape(record.unit)} · ${number.format(percent)}% of target</span>
        <progress aria-label="Progress toward sustainability goal" max="${record.target}" value="${Math.min(record.current, record.target)}"></progress></div>
        ${record.due ? `<p>Target date: <time datetime="${record.due}">${record.due}</time></p>` : ''}`;
    }
    if (record.category === 'environment' && record.metric) {
      return `<p class="impact-measurement">${metrics[record.metric]} · ${number.format(record.amount)} kg</p>`;
    }
    return '';
  }

  function entry(record, featured = false) {
    const photo = record.category === 'gallery';
    const status = photo ? record.photoCategory : record.status;
    return `<li>
      ${photo ? `<img class="impact-photo" src="${record.photo}" alt="${escape(record.title)}" loading="lazy">` : ''}
      <div class="impact-entry-meta"><span class="tag">${escape(status)}</span>
        ${record.date ? `<time datetime="${record.date}">${record.date}</time>` : ''}
        ${record.sample ? '<span class="tag">Sample data</span>' : ''}
      </div>
      <h3>${escape(record.title)}</h3><p class="impact-detail">${escape(record.details)}</p>
      ${progressDetails(record)}
      ${record.source ? `<p class="impact-source">Source: ${escape(record.source)}</p>` : ''}
      ${featured ? '' : `<div class="impact-entry-actions"><button type="button" data-impact-edit="${escape(record.id)}" aria-label="Edit ${escape(record.title)}">${photo ? 'Edit photo' : 'Edit update'}</button>
        ${record.category === 'milestones' && record.status !== 'Completed'
          ? `<button type="button" data-impact-complete="${escape(record.id)}" aria-label="Mark ${escape(record.title)} complete">Mark complete</button>` : ''}
      </div>`}
    </li>`;
  }

  function renderSection([id, title, action, hint]) {
    const items = records.filter(record => record.category === id).sort(id === 'milestones' ? byMilestone : byNewest);
    const gallery = id === 'gallery';
    const featured = gallery ? items.filter(record => record.featured) : [];
    return `<section class="panel impact-panel" aria-labelledby="impact-${id}-title">
      <div class="panel-head"><h2 id="impact-${id}-title" tabindex="-1">${title} <span class="count">${items.length}</span></h2></div>
      ${id === 'environment' ? renderChart() : ''}
      ${gallery && readable ? `<div class="impact-featured">
        <h3>Featured projects &amp; accomplishments</h3>
        ${featured.length ? `<ul class="impact-list impact-photo-grid">${featured.map(record => entry(record, true)).join('')}</ul>`
          : '<div class="impact-placeholder">Photo placeholder</div><p>Feature a project or accomplishment from its photo editor.</p>'}
      </div>` : ''}
      ${items.length ? `<ul class="impact-list ${gallery ? 'impact-photo-grid' : id === 'milestones' ? 'impact-timeline' : ''}">
        ${items.map(record => entry(record)).join('')}</ul>`
        : `<div class="impact-empty"><strong>${readable ? 'No updates yet' : 'Updates unavailable'}</strong><p>${hint}</p></div>`}
      <div class="impact-panel-footer"><button type="button" data-impact-add="${id}" ${readable ? '' : 'disabled'}>＋ ${action}</button></div>
    </section>`;
  }

  function render() {
    field('add').disabled = !readable;
    field('export').disabled = !readable || !records.length;
    field('report').disabled = !readable || !records.some(record => record.category !== 'gallery');
    field('summary').textContent = readable
      ? `${records.length} update${records.length === 1 ? '' : 's'} · ${records.filter(record => record.category !== 'gallery' && record.status === 'Completed').length} completed`
      : 'Updates unavailable';
    const actual = records.filter(record => !record.sample);
    const counts = [
      ['Accomplishments', actual.filter(record => record.category === 'accomplishments').length],
      ['Completed milestones', actual.filter(record => record.category === 'milestones' && record.status === 'Completed').length],
      ['Active projects', actual.filter(record => record.category === 'projects' && record.status === 'In progress').length]
    ];
    field('stats').innerHTML = counts.map(([label, count]) => `<div class="stat">
      <div class="stat-top">${label}</div><strong>${readable ? count : '—'}</strong></div>`).join('');
    field('sections').innerHTML = categories.map(renderSection).join('');
  }

  function syncEditor() {
    const category = field('category').value;
    const gallery = category === 'gallery';
    const sustainability = category === 'sustainability';
    const features = gallery && canFeature(field('photo-category').value);
    for (const group of form.querySelectorAll('[data-impact-fields]')) {
      group.hidden = group.disabled = group.dataset.impactFields !== category;
    }
    field('status-field').hidden = field('status').disabled = gallery || sustainability;
    field('source-field').hidden = field('source').disabled = gallery;
    const measurement = category === 'environment' && field('metric').value !== '';
    field('amount-field').hidden = field('amount').disabled = !measurement;
    field('amount').required = measurement;
    field('featured-field').hidden = field('featured').disabled = !features;
    field('date-label').textContent = gallery ? 'Photo date (optional)' : category === 'milestones'
      ? 'Milestone date (optional)' : measurement ? 'Measurement date (optional)' : 'Update date (optional)';
    field('details-label').textContent = gallery || category === 'projects' ? 'Description' : 'Details';
    field('photo').required = gallery && !editing?.photo;
    field('photo-help').textContent = editing?.photo
      ? 'Leave the file blank to keep the existing photo. Choose a JPEG, PNG, or WebP up to 15 MB to replace it.'
      : 'JPEG, PNG, or WebP up to 15 MB. Photos are resized for browser storage.';
  }

  function open(record = null, category = 'accomplishments') {
    editing = record;
    form.reset();
    field('dialog-title').textContent = record ? 'Edit company update' : 'Add company update';
    field('category').value = record?.category || category;
    field('category').disabled = record?.category === 'gallery';
    for (const [input, name] of [
      ['name', 'title'], ['status', 'status'], ['date', 'date'], ['details', 'details'], ['source', 'source'],
      ['due', 'due'], ['progress', 'progress'], ['metric', 'metric'], ['amount', 'amount'],
      ['unit', 'unit'], ['current', 'current'], ['target', 'target'], ['target-date', 'due'], ['photo-category', 'photoCategory']
    ]) {
      if (record?.[name] !== undefined) field(input).value = record[name];
    }
    if (!record && category === 'sustainability') field('current').value = '0';
    field('sample').checked = record?.sample === true;
    field('featured').checked = record?.featured === true;
    field('delete').hidden = !record;
    field('form-error').textContent = '';
    syncEditor();
    editor.showModal();
  }

  async function persist(next, message) {
    const save = () => {
      if (JSON.stringify(readRecords()) !== JSON.stringify(records)) throw new Error('stale');
      localStorage.setItem(key, JSON.stringify(next));
      records = next;
    };
    try {
      if (navigator.locks) await navigator.locks.request(key, save);
      else save();
    } catch (error) {
      const target = editor.open ? field('form-error') : field('message');
      target.textContent = error.name === 'QuotaExceededError'
        ? 'Browser storage is full. Export a backup and remove an unused photo, or try a smaller image.'
        : 'Updates could not be saved. Storage may be unavailable or another tab may have changed these updates. Copy any unsaved text before reloading.';
      return false;
    }
    editor.close();
    render();
    field('message').textContent = message;
    return true;
  }

  async function preparePhoto(file) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15_000_000) {
      throw new Error('Choose a JPEG, PNG, or WebP image up to 15 MB.');
    }
    let image;
    try {
      image = await createImageBitmap(file);
    } catch {
      throw new Error('That photo could not be opened. Choose a different image.');
    }
    try {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      for (const size of [1200, 850, 600, 400]) {
        const ratio = Math.min(1, size / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * ratio));
        canvas.height = Math.max(1, Math.round(image.height * ratio));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const photo = canvas.toDataURL('image/webp', 0.8);
        if (validPhoto(photo)) return photo;
      }
      throw new Error('That photo is too large to store. Choose a smaller image.');
    } finally {
      image.close();
    }
  }

  function download(contents, filename, type) {
    const url = URL.createObjectURL(new Blob([contents], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function summaryText() {
    const lines = ['Domino Plastics | Company Impact summary', '',
      'Recorded plastic by activity (sample data excluded):',
      ...weightTotals().map(({ label, amount, count }) => `- ${label}: ${count ? number.format(amount) + ' kg' : 'No entries'}`),
      'The same plastic can appear under multiple activities.'];
    for (const [id, title] of categories) {
      if (id === 'gallery') continue;
      const items = records.filter(record => record.category === id).sort(id === 'milestones' ? byMilestone : byNewest);
      lines.push('', title, ...items.map(record => {
        const details = [`- ${record.title}${record.sample ? ' [SAMPLE DATA]' : ''} · ${record.status}${record.date ? ' · ' + record.date : ''}`,
          `  ${record.details.replace(/\r?\n/g, '\n  ')}`];
        if (id === 'projects' && (record.progress !== undefined || record.status === 'Completed')) {
          details.push(`  Progress: ${record.status === 'Completed' ? 100 : record.progress}%`);
        }
        if ((id === 'projects' || id === 'sustainability') && record.due) {
          details.push(`  ${id === 'projects' ? 'Expected completion' : 'Target date'}: ${record.due}`);
        }
        if (id === 'environment' && record.metric) details.push(`  ${metrics[record.metric]}: ${number.format(record.amount)} kg`);
        if (id === 'sustainability') details.push(`  Progress: ${number.format(record.current)} / ${number.format(record.target)} ${record.unit}`);
        if (record.source) details.push(`  Source: ${record.source}`);
        return details.join('\n');
      }));
      if (!items.length) lines.push('No entries.');
    }
    return lines.join('\n') + '\n';
  }

  let saving = false;
  async function saveFromEditor() {
    const value = name => field(name).value.trim();
    const category = field('category').value;
    const record = {
      id: editing?.id || crypto.randomUUID(),
      category, title: value('name'), details: value('details'), date: value('date'),
      source: category === 'gallery' ? '' : value('source'),
      status: field('status').value
    };
    if (field('sample').checked) record.sample = true;
    if (category === 'projects') {
      record.due = value('due');
      if (value('progress') !== '') record.progress = Number(value('progress'));
      if (record.progress === 100 || record.status === 'Completed') {
        record.status = 'Completed';
        record.progress = 100;
      } else if (record.progress > 0) {
        record.status = 'In progress';
      }
    }
    if (category === 'environment' && value('metric')) {
      record.metric = value('metric');
      record.amount = Number(value('amount'));
    }
    if (category === 'sustainability') {
      record.unit = value('unit');
      record.current = Number(value('current'));
      record.target = Number(value('target'));
      record.due = value('target-date');
      record.status = record.current >= record.target ? 'Completed' : record.current > 0 ? 'In progress' : 'Planned';
    }
    if (category === 'gallery') {
      const file = field('photo').files[0];
      record.photo = file ? await preparePhoto(file) : editing?.photo;
      record.photoCategory = value('photo-category');
      record.featured = canFeature(record.photoCategory) && field('featured').checked;
      record.status = 'Completed';
    }
    if (!valid(record)) throw new Error('Enter a title and details, and check the dates and numeric values.');
    const next = editing ? records.map(item => item.id === editing.id ? record : item) : [...records, record];
    await persist(next, 'Company update saved in this browser.');
  }

  async function whileSaving(action) {
    if (!readable || saving) return;
    saving = true;
    try {
      await action();
    } catch (error) {
      field('form-error').textContent = error.message;
    } finally {
      saving = false;
    }
  }

  field('add').onclick = () => { if (!saving) open(); };
  field('sections').onclick = event => {
    if (!readable || saving) return;
    const button = event.target.closest('button');
    if (!button) return;
    const { impactAdd, impactEdit, impactComplete } = button.dataset;
    if (impactAdd) open(null, impactAdd);
    if (impactEdit) {
      const record = records.find(item => item.id === impactEdit);
      if (record) open(record);
    }
    if (impactComplete) {
      const next = records.map(item => item.id === impactComplete ? { ...item, status: 'Completed' } : item);
      void whileSaving(() => persist(next, 'Milestone marked complete.'));
    }
  };
  for (const button of document.querySelectorAll('[data-impact-jump]')) {
    button.onclick = () => el(`impact-${button.dataset.impactJump}-title`).focus();
  }
  for (const name of ['category', 'metric', 'photo-category']) field(name).onchange = syncEditor;
  field('status').onchange = () => {
    if (field('category').value !== 'projects') return;
    if (field('status').value === 'Completed') field('progress').value = '100';
    else if (field('progress').value === '100') field('progress').value = '';
  };
  field('progress').oninput = () => {
    const progress = field('progress').valueAsNumber;
    if (progress === 100) field('status').value = 'Completed';
    else if (progress > 0) field('status').value = 'In progress';
    else if (progress === 0 || field('status').value === 'Completed') field('status').value = 'Planned';
  };
  field('close').onclick = () => { if (!saving) editor.close(); };
  editor.oncancel = event => { if (saving) event.preventDefault(); };
  form.onsubmit = event => {
    event.preventDefault();
    field('form-error').textContent = '';
    void whileSaving(saveFromEditor);
  };
  field('delete').onclick = () => {
    if (editing && !saving && confirm('Delete this company update?')) {
      void whileSaving(() => persist(records.filter(item => item.id !== editing.id), 'Company update deleted.'));
    }
  };
  field('export').onclick = () => download(JSON.stringify(records, null, 2), 'company-impact.json', 'application/json');
  field('report').onclick = () => download(summaryText(), 'company-impact-summary.txt', 'text/plain;charset=utf-8');
  render();
})();
