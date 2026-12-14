'use strict';
// Company updates are independent of all CRM, sample, history, and theme records.
(() => {
 const key='polymer-prospect-company-impact-v1';
 const categories=[
  ['accomplishments','Accomplishments','Recognize meaningful progress.','Add a confirmed achievement, recognition, or business success.'],
  ['milestones','Milestones','Mark the moments that move the company forward.','Record a launch, a first delivery, or another important company moment.'],
  ['projects','Projects','Follow ideas from planning to completion.','Share a project, its current status, and the next step.'],
  ['environment','Environmental impact','Make progress measurable.','Record measured results with units, a reporting period, and a source. Keep estimates clearly labeled.'],
  ['goals','Future goals','Give the next chapter a direction.','Outline a goal, its target date, and how success will be measured.']
 ];
 const statuses=['Planned','In progress','Completed'];
 const el=id=>document.getElementById(id);
 const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const validDate=value=>value===''||(/^\d{4}-\d{2}-\d{2}$/.test(value)&&value>='0001-01-01'&&value<='9999-12-31'&&Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value);
 const valid=record=>record&&typeof record.id==='string'&&record.id.length>0&&categories.some(c=>c[0]===record.category)&&statuses.includes(record.status)&&['title','details','source','date'].every(field=>typeof record[field]==='string')&&record.title.trim().length>0&&record.title.length<=120&&record.details.trim().length>0&&record.details.length<=3000&&record.source.length<=300&&validDate(record.date);
 let records=[],editing=null,readable=true;
 try {
  const raw=localStorage.getItem(key);
  if(raw!==null){const parsed=JSON.parse(raw);if(!Array.isArray(parsed)||!parsed.every(valid)||new Set(parsed.map(r=>r.id)).size!==parsed.length)throw Error('Invalid updates');records=parsed;}
 } catch {
  readable=false;
  el('impact-message').textContent='Company updates could not be read. Existing saved data was left unchanged. Adding and editing are paused; restore access or recover the saved updates, then reload.';
 }
 const editor=el('impact-editor');
 el('impact-category').innerHTML=categories.map(([id,title])=>`<option value="${id}">${title}</option>`).join('');
 function render(){
  el('impact-add').disabled=!readable;
  el('impact-export').disabled=!readable||!records.length;
  el('impact-summary').textContent=readable?`${records.length} update${records.length===1?'':'s'} · ${records.filter(r=>r.status==='Completed').length} completed`:'Updates unavailable';
  el('impact-sections').innerHTML=categories.map(([id,title,subtitle,hint])=>{
   const items=records.filter(r=>r.category===id).sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title));
   return `<section class="panel impact-panel" aria-labelledby="impact-${id}-title"><div class="panel-head"><div><h2 id="impact-${id}-title">${title} <span class="count">${items.length}</span></h2><p>${subtitle}</p></div></div>${items.length?`<ul class="impact-list">${items.map(r=>`<li><div class="impact-entry-meta"><span class="tag">${escape(r.status)}</span>${r.date?`<time datetime="${r.date}">${escape(r.date)}</time>`:''}</div><h3>${escape(r.title)}</h3><p class="impact-detail">${escape(r.details)}</p>${r.source?`<p class="impact-source">Source: ${escape(r.source)}</p>`:''}<button type="button" data-impact-edit="${escape(r.id)}" aria-label="Edit ${escape(r.title)}">Edit update</button></li>`).join('')}</ul>`:`<div class="impact-empty"><strong>${readable?'No updates yet':'Updates unavailable'}</strong><p>${hint}</p></div>`}<div class="impact-panel-footer"><button type="button" data-impact-add="${id}" ${readable?'':'disabled'}>＋ Add ${id==='goals'?'goal':'update'}</button></div></section>`;
  }).join('');
 }
 function open(record=null,category='accomplishments'){
  editing=record?.id||null;el('impact-form').reset();
  el('impact-dialog-title').textContent=record?'Edit company update':'Add company update';
  el('impact-category').value=record?.category||category;
  for(const [field,name] of [['name','title'],['status','status'],['date','date'],['details','details'],['source','source']])el('impact-'+field).value=record?.[name]||(field==='status'?'Planned':'');
  el('impact-delete').hidden=!record;el('impact-form-error').textContent='';editor.showModal();
 }
 // Re-read before writing so stale tabs cannot silently replace another tab's work.
 function persist(next){
  try {
   const current=localStorage.getItem(key);
   if(JSON.stringify(current===null?[]:JSON.parse(current))!==JSON.stringify(records))throw Error('changed');
   localStorage.setItem(key,JSON.stringify(next));records=next;render();editor.close();return true;
  } catch {
   el('impact-form-error').textContent='Updates could not be saved. Storage may be unavailable or another tab may have changed these updates. Your entered text is still here; copy it before reloading.';return false;
  }
 }
 el('impact-add').onclick=()=>open();
 el('impact-sections').onclick=event=>{
  const add=event.target.closest('[data-impact-add]'),edit=event.target.closest('[data-impact-edit]');
  if(!readable)return;
  if(add)open(null,add.dataset.impactAdd);
  if(edit){const record=records.find(r=>r.id===edit.dataset.impactEdit);if(record)open(record);}
 };
 el('impact-close').onclick=()=>editor.close();
 el('impact-form').onsubmit=event=>{
  event.preventDefault();if(!readable)return;
  const record={id:editing||crypto.randomUUID(),category:el('impact-category').value,title:el('impact-name').value.trim(),status:el('impact-status').value,date:el('impact-date').value,details:el('impact-details').value.trim(),source:el('impact-source').value.trim()};
  if(!valid(record)){el('impact-form-error').textContent='Enter a title and details, and check the date.';return;}
  if(persist(editing?records.map(r=>r.id===editing?record:r):[...records,record]))el('impact-message').textContent='Company update saved in this browser.';
 };
 el('impact-delete').onclick=()=>{if(editing&&confirm('Delete this company update?')&&persist(records.filter(r=>r.id!==editing)))el('impact-message').textContent='Company update deleted.';};
 el('impact-export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='company-impact.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 render();
})();
