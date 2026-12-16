'use strict';
// Theme preferences use a separate key and never alter lead records.
const themeKey='polymer-prospect-theme-v1',systemTheme=window.matchMedia('(prefers-color-scheme: dark)');
let chosenTheme=null;
try{const saved=localStorage.getItem(themeKey);if(saved==='dark'||saved==='light')chosenTheme=saved}catch(e){}
function applyTheme(theme){
 document.documentElement.dataset.theme=theme;
 document.getElementById('theme-toggle').setAttribute('aria-checked',String(theme==='dark'));
}
// The DOM is available because the application script is deferred (or bundled last).
function setInitialTheme(){
 const toggle=document.getElementById('theme-toggle');
 document.documentElement.dataset.theme=chosenTheme||(systemTheme.matches?'dark':'light');
 toggle.setAttribute('aria-checked',String(document.documentElement.dataset.theme==='dark'));
 toggle.onclick=()=>{
  chosenTheme=document.documentElement.dataset.theme==='dark'?'light':'dark';applyTheme(chosenTheme);
  try{localStorage.setItem(themeKey,chosenTheme)}catch(e){}
 };
}
setInitialTheme();
systemTheme.addEventListener('change',e=>{if(!chosenTheme)applyTheme(e.matches?'dark':'light')});
const industries=[{name:'Packaging',icon:'▣',idea:'Protective packaging & industrial liners'},{name:'Agriculture',icon:'♧',idea:'HDPE nursery pots & reusable harvest bins; LDPE irrigation tubing & agricultural film. Blend suitability requires testing.'},{name:'Construction',icon:'▱',idea:'Non-structural panels & protective products'},{name:'Manufacturing',icon:'⚙',idea:'Reusable bins & molded components'},{name:'Recycling',icon:'♲',idea:'HDPE collection bins & LDPE collection liners; recovered HDPE/LDPE feedstock for non-food-contact products. Validate sorting, contamination & blend specifications.'}];
const seed=[['Aster Packaging Works','Packaging','Qualified','2026-11-02','2026-11-05'],['Meadowline Growers','Agriculture','Contacted','2026-11-01','2026-11-04'],['Ridgeform Materials','Construction','New','',''],['Northvale Industrial','Manufacturing','Proposal','2026-11-03','2026-11-09'],['Willow Wrap Concepts','Packaging','Contacted','2026-10-29','2026-11-05'],['Fieldcrest Nursery Supply','Agriculture','Qualified','2026-11-02','2026-11-06'],['Cobalt Container Studio','Packaging','New','',''],['Canyon Panel Works','Construction','Contacted','2026-10-28','2026-11-03'],['Oakfern Farm Products','Agriculture','New','',''],['Lumen Molded Goods','Manufacturing','Qualified','2026-11-04','2026-11-10'],['Clover Protective Pack','Packaging','Proposal','2026-11-01','2026-11-04'],['Sage Parcel Systems','Packaging','Closed','2026-10-24','']].map((r,i)=>({id:String(i),company:r[0],industry:r[1],status:r[2],contact:r[3],follow:r[4]}));
// Optional CRM fields preserve the existing v1 browser-storage format.
const crmDefaults={contactName:'',email:'',phone:'',notes:'',productInterest:'',opportunityValue:'',source:'',lastActivity:'',verified:false,verifiedSource:''};
function normalize(r){return {...crmDefaults,...r}}
const sampleNames=['Alex Sample','Jamie Example','Taylor Demo','Morgan Sample'];
seed.forEach((r,i)=>Object.assign(r,crmDefaults,{contactName:sampleNames[i%4],email:`sample${i+1}@example.com`,phone:`202-555-${String(100+i).padStart(4,'0')}`,productInterest:r.industry==='Agriculture'?'Nursery containers & agricultural components':industries.find(x=>x.name===r.industry).idea,opportunityValue:String((i+1)*500),notes:'Fictional interaction: discussed a possible application. Next step: validate material specifications. Not approved by Domino Plastics.'}));
// Stable IDs allow this sample update to be appended without replacing saved leads.
const recyclingSamples=[
 ['sample-recycling-1','Loopfern Recovery Works','New','HDPE collection bins',''],
 ['sample-recycling-2','Cedarcycle Film Recovery','Contacted','LDPE collection liners',''],
 ['sample-recycling-3','Fieldloop Polymer Reclaim','Qualified','Recovered HDPE/LDPE blend feedstock','2500'],
 ['sample-recycling-4','Greenarc Materials Sorting','Proposal','Non-food-contact recycled plastic components','4000']
].map((r,i)=>({...crmDefaults,id:r[0],company:r[1],industry:'Recycling',status:r[2],contact:r[2]==='New'?'':'2026-11-12',follow:r[2]==='New'?'':'2026-11-20',contactName:['Casey Sample','Riley Example','Jordan Demo','Avery Sample'][i],email:`recycling${i+1}@example.com`,phone:`202-555-01${20+i}`,productInterest:r[3],opportunityValue:r[4],notes:'Fictional prospect. Next step: discuss feedstock consistency, contamination limits and application testing. Product suitability is unverified.'}));
seed.push(...recyclingSamples);
// Add separate fictional examples for this week's calendar; never change saved dates.
const sampleWeekStart=new Date();sampleWeekStart.setHours(12,0,0,0);sampleWeekStart.setDate(sampleWeekStart.getDate()-(sampleWeekStart.getDay()+6)%7);
const weeklyFollowupSamples=[['Demo Orchard Containers','Agriculture','New',0],['Demo Circular Film Co.','Recycling','Contacted',1],['Demo Harvest Plastics','Agriculture','Qualified',3],['Demo Reuse Packaging','Packaging','Proposal',4]].map((row,i)=>{
 const follow=new Date(sampleWeekStart);follow.setDate(follow.getDate()+row[3]);
 return {...crmDefaults,id:`sample-weekly-followup-${i+1}`,company:row[0],industry:row[1],status:row[2],contact:'',follow:`${follow.getFullYear()}-${String(follow.getMonth()+1).padStart(2,'0')}-${String(follow.getDate()).padStart(2,'0')}`,notes:'Fictional calendar example added for this week. Not an actual customer or appointment.'};
});
seed.push(...weeklyFollowupSamples);
// Keep fictional attribution as display defaults so viewing never writes it to saved leads.
const sampleAttribution=new Map([
 ['0',['Website inquiry','Sent sample']],
 ['1',['Trade show','Sent introductory email']],
 ['2',['Cold outreach','Prepared introduction']],
 ['3',['Trade show','Sent proposal']],
 ['4',['LinkedIn','Shared product overview']],
 ['5',['Website inquiry','Sent sample']],
 ['6',['Email campaign','Received inquiry']],
 ['7',['Cold outreach','Made introductory call']],
 ['8',['Email campaign','Received inquiry']],
 ['9',['Website inquiry','Reviewed specifications']],
 ['10',['Referral','Sent proposal']],
 ['11',['Referral','Completed follow-up call']],
 ['sample-recycling-1',['Cold outreach','Prepared introduction']],
 ['sample-recycling-2',['Trade show','Sent introductory email']],
 ['sample-recycling-3',['Trade show','Reviewed specifications']],
 ['sample-recycling-4',['Website inquiry','Sent proposal']],
 ['sample-weekly-followup-1',['LinkedIn','Received inquiry']],
 ['sample-weekly-followup-2',['Email campaign','Shared product overview']],
 ['sample-weekly-followup-3',['Website inquiry','Sent sample']],
 ['sample-weekly-followup-4',['Website inquiry','Sent proposal']]
]);
function leadAttribution(lead){
 if(lead.source?.trim()||lead.lastActivity?.trim()||lead.verified===true)return lead;
 const attribution=sampleAttribution.get(lead.id);
 if(!attribution||!seed.some(sample=>sample.id===lead.id&&sample.company===lead.company))return lead;
 const [source,lastActivity]=attribution;
 return {source,lastActivity};
}
const $=id=>document.getElementById(id),key='polymer-prospect-v1';let leads=structuredClone(seed),editing=null;const statuses=['New','Contacted','Qualified','Proposal','Closed'];
const calendarStatusOptions=statuses.filter(status=>status!=='Closed');
const calendarStatuses=new Set(calendarStatusOptions);
let calendarView='week',calendarMonth=new Date();
function valid(r){return r&&(r.campaignId===undefined||typeof r.campaignId==='string')&&Object.keys(crmDefaults).every(k=>r[k]===undefined||typeof r[k]===typeof crmDefaults[k])&&typeof r.id==='string'&&typeof r.company==='string'&&industries.some(i=>i.name===r.industry)&&statuses.includes(r.status)&&['contact','follow'].every(k=>typeof r[k]==='string'&&(!r[k]||/^\d{4}-\d{2}-\d{2}$/.test(r[k])))}
try{
 const raw=localStorage.getItem(key),saved=JSON.parse(raw);
 if(raw!==null&&(!Array.isArray(saved)||!saved.every(valid)))throw new Error('Invalid saved records');
 if(Array.isArray(saved))leads=saved.map(normalize);
 const updateKey=key+'-recycling-samples-1';
 if(localStorage.getItem(updateKey)!=='done'){
  const occupied=new Set(leads.map(r=>r.id));
  for(const sample of recyclingSamples)if(!occupied.has(sample.id)){leads.push(structuredClone(sample));occupied.add(sample.id)}
  // Store records before the marker; stable IDs prevent duplicates if interrupted.
  localStorage.setItem(key,JSON.stringify(leads));
  localStorage.setItem(updateKey,'done');
 }
 const weeklyUpdateKey=key+'-weekly-followups-1';
 if(localStorage.getItem(weeklyUpdateKey)!=='done'){
  const occupied=new Set(leads.map(r=>r.id));
  for(const sample of weeklyFollowupSamples)if(!occupied.has(sample.id)){leads.push(structuredClone(sample));occupied.add(sample.id)}
  localStorage.setItem(key,JSON.stringify(leads));
  localStorage.setItem(weeklyUpdateKey,'done');
 }
}catch(e){$('storage-message').textContent='Browser storage unavailable or invalid. Existing stored data was not replaced. Export any displayed changes before leaving.'}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
const isDue=r=>r.status!=='Closed'&&r.follow&&r.follow<=today();
const date=s=>s?new Date(s+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'—';
// Pipeline observations are stored separately; existing lead records are not migrated.
const pipelineKey=key+'-pipeline-history-v1';
let pipelineHistory=null,pipelineWarning='';
function validPipeline(value){
 return value&&value.version===1&&Number.isFinite(Date.parse(value.startedAt))&&Array.isArray(value.events)&&value.events.every(e=>e&&typeof e.leadId==='string'&&typeof e.company==='string'&&Number.isFinite(Date.parse(e.at))&&['baseline','added','moved','removed','reset','sync'].includes(e.kind)&&(e.from===null||statuses.includes(e.from))&&(e.to===null||statuses.includes(e.to)));
}
function storePipeline(){
 try{localStorage.setItem(pipelineKey,JSON.stringify(pipelineHistory));pipelineWarning=''}
 catch(e){pipelineWarning='Pipeline history could not be saved. This session’s activity may be lost when you leave.'}
}
function latestPipelineEvents(){
 const latest=new Map();
 for(const event of pipelineHistory?.events||[])latest.set(event.leadId,event);
 return latest;
}
function recordPipeline(reason){
 if(!pipelineHistory)return;
 // Reload the separate log before appending so another tab’s saved events survive.
 try{
  const raw=localStorage.getItem(pipelineKey);
  if(raw!==null){const stored=JSON.parse(raw);if(!validPipeline(stored))throw new Error('Invalid history');pipelineHistory=stored}
 }catch(e){pipelineWarning='Existing pipeline history could not be read. It was left unchanged; history recording is paused.';pipelineHistory=null;return}
 const latest=latestPipelineEvents(),now=new Date().toISOString();
 const current=new Set(leads.map(r=>r.id));
 let changed=false;
 for(const lead of leads){
  const prior=latest.get(lead.id);
  if(prior?.to===lead.status)continue;
  const kind=reason==='reset'?'reset':reason==='baseline'?'baseline':reason==='sync'?'sync':!prior||prior.to===null?'added':'moved';
  pipelineHistory.events.push({leadId:lead.id,company:lead.company,from:prior?.to??null,to:lead.status,at:now,kind});changed=true;
 }
 for(const [id,prior] of latest)if(prior.to!==null&&!current.has(id)){
  pipelineHistory.events.push({leadId:id,company:prior.company,from:prior.to,to:null,at:now,kind:reason==='reset'?'reset':reason==='sync'?'sync':'removed'});changed=true;
 }
 if(changed||reason==='baseline')storePipeline();
}
try{
 const raw=localStorage.getItem(pipelineKey);
 if(raw===null){pipelineHistory={version:1,startedAt:new Date().toISOString(),events:[]};recordPipeline('baseline')}
 else{const stored=JSON.parse(raw);if(!validPipeline(stored))throw new Error('Invalid history');pipelineHistory=stored;recordPipeline('sync')}
}catch(e){pipelineWarning='Pipeline history is unavailable or invalid. Existing stored data was left unchanged; history recording is paused.';pipelineHistory=null}
// Fictional preview data exists in memory only and never enters saved lead/log keys.
function pipelineDemoData(){
 const now=new Date(),prospects=[],events=[],entries=[];
 const companies=['Aster Packaging Works','Meadowline Growers','Ridgeform Materials','Northvale Industrial','Fieldcrest Nursery Supply','Loopfern Recovery Works','Cedarcycle Film Recovery'];
 const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 for(let offset=6;offset>=0;offset--){
  const month=new Date(now.getFullYear(),now.getMonth()-offset,1);
  const monthLabel=month.toLocaleDateString('en-US',{month:'short',year:'numeric'});
  const when=day=>new Date(Math.min(new Date(month.getFullYear(),month.getMonth(),offset===0?Math.min(day,now.getDate()):day,10).getTime(),now.getTime()));
  for(let i=0;i<5+offset%3;i++){
   const lead={id:`demo-${month.getFullYear()}-${month.getMonth()+1}-${i}`,company:`${companies[i]} · ${monthLabel} (demo)`};
   prospects.push(lead);
   const finalStage=(i+offset)%statuses.length;
   for(let stage=0;stage<=finalStage;stage++){
    const at=when(2+stage*5),hundredths=50+25*((i+stage+offset)%7);
    events.push({leadId:lead.id,company:lead.company,from:stage?statuses[stage-1]:null,to:statuses[stage],at:at.toISOString(),kind:stage?'moved':'added'});
    entries.push({id:`${lead.id}-time-${stage}`,leadId:lead.id,company:lead.company,date:iso(at),hundredths,createdAt:at.toISOString()});
   }
  }
 }
 events.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
 return {prospects,history:{version:1,startedAt:new Date(now.getFullYear(),now.getMonth()-6,1).toISOString(),events},entries};
}
function showingPipelineDemo(){return $('pipeline-demo').checked}

$('pipeline-demo').checked=!!pipelineHistory&&!(pipelineHistory.events||[]).some(e=>e.kind==='moved'||e.kind==='added');
$('pipeline-demo').addEventListener('change',renderPipeline);
$('pipeline-month').value=today().slice(0,7);
function pipelinePeriod(){
 const selected=$('pipeline-month').value||today().slice(0,7);
 const [year,month]=selected.split('-').map(Number);
 return {start:new Date(year,month-1,1),end:new Date(year,month,1)};
}
function renderPipeline(){
 const demo=showingPipelineDemo(),history=demo?pipelineDemoData().history:pipelineHistory,events=history?.events||[];
 renderPipelineMonthPicker();
 const names=new Map(events.map(e=>[e.leadId,e.company]));
 if(!demo)for(const lead of leads)names.set(lead.id,lead.company);
 const {start,end}=pipelinePeriod(),fmt=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
 const relevant=events.filter(e=>Date.parse(e.at)>=start.getTime()&&Date.parse(e.at)<end.getTime());
 const entries=relevant.filter(e=>e.kind==='moved'||e.kind==='added');
 const covered=history&&start.getTime()>=Date.parse(history.startedAt);
 $('pipeline-range').textContent=`${fmt(start)} – ${fmt(new Date(end.getTime()-1))} • Local timezone${covered?'':' • Partial or unavailable history before tracking began'}`;
 $('pipeline-notice').classList.toggle('is-demo',demo);
 $('pipeline-notice').textContent=demo?'FICTIONAL DEMO — These stage counts are made up to demonstrate the dashboard. They are not company results and are never saved into your records.':pipelineWarning||(history?`Tracking began ${new Date(history.startedAt).toLocaleString()}. Earlier stage dates are unknown. Starting records are observations, not conversions. History stays in this browser; keep the same file location/origin. Closed does not distinguish a won sale from a lost lead.`:'History is unavailable.');
 const counts=statuses.map(status=>new Set(entries.filter(e=>e.to===status).map(e=>e.leadId)).size);
 $('pipeline-chart').innerHTML=statuses.map((status,i)=>`<div class="bar-row" data-lead-status="${status}"><span>${status}</span><div class="track"><div class="bar" style="width:${counts[i]/Math.max(1,...counts)*100}%"></div></div><strong>${counts[i]}</strong></div>`).join('');
 $('pipeline-chart').setAttribute('aria-label',statuses.map((status,i)=>`${status}: ${counts[i]} prospects entered this month`).join(', '));
 const activity={baseline:'First observed; earlier stage start unknown',sync:'Observed after reopening; exact change time unknown',reset:'Sample reset; not a sales movement',added:'Lead added',moved:'Status changed',removed:'Lead deleted; history retained'};
 $('pipeline-events').innerHTML=[...relevant].reverse().map(e=>`<tr><td>${esc(new Date(e.at).toLocaleString())}</td><td>${esc(names.get(e.leadId)||e.company)}</td><td>${e.from||'—'}</td><td>${e.to||'—'}</td><td>${activity[e.kind]}</td></tr>`).join('')||'<tr><td colspan="5">No recorded activity across prospects for this period. Earlier activity may be unknown.</td></tr>';
}
let pipelinePickerYear=new Date().getFullYear();
function renderPipelineMonthPicker(){
 const [year,month]=$('pipeline-month').value.split('-').map(Number);
 $('pipeline-month-toggle').textContent=new Date(year,month-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'})+' ▾';
 $('pipeline-picker-year').textContent=pipelinePickerYear;
 $('pipeline-picker-months').innerHTML=Array.from({length:12},(_,i)=>{
  const value=`${pipelinePickerYear}-${String(i+1).padStart(2,'0')}`;
  return `<button type="button" data-pipeline-month="${value}" aria-pressed="${value===$('pipeline-month').value}">${new Date(pipelinePickerYear,i,1).toLocaleDateString('en-US',{month:'short'})}</button>`;
 }).join('');
}
function closePipelineMonthPicker(){
 $('pipeline-month-panel').hidden=true;$('pipeline-month-toggle').setAttribute('aria-expanded','false');
}
$('pipeline-month-toggle').onclick=()=>{
 const open=$('pipeline-month-panel').hidden;
 if(open){pipelinePickerYear=Number($('pipeline-month').value.slice(0,4));renderPipelineMonthPicker()}
 $('pipeline-month-panel').hidden=!open;$('pipeline-month-toggle').setAttribute('aria-expanded',String(open));
};
$('pipeline-year-prev').onclick=()=>{pipelinePickerYear--;renderPipelineMonthPicker()};
$('pipeline-year-next').onclick=()=>{pipelinePickerYear++;renderPipelineMonthPicker()};
$('pipeline-picker-months').onclick=e=>{
 const button=e.target.closest('button[data-pipeline-month]');if(!button)return;
 $('pipeline-month').value=button.dataset.pipelineMonth;closePipelineMonthPicker();renderPipeline();$('pipeline-month-toggle').focus();
};
document.addEventListener('click',e=>{if(!e.target.closest('.pipeline-month-picker'))closePipelineMonthPicker()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('pipeline-month-panel').hidden){closePipelineMonthPicker();$('pipeline-month-toggle').focus()}});


function save(reason='save'){try{localStorage.setItem(key,JSON.stringify(leads));recordPipeline(reason)}catch(e){$('storage-message').textContent='Could not save to this browser. Export your leads before leaving.'}render();window.dispatchEvent(new Event('crm-leads-changed'))}
function filtered(){return leads.filter(r=>(!$('search').value||r.company.toLowerCase().includes($('search').value.toLowerCase()))&&(!$('industry').value||r.industry===$('industry').value)&&(!$('status').value||r.status===$('status').value)&&(!$('due').checked||isDue(r)))}
function renderIndustryTotals(list){
 const container=$('industry-totals');
 const existing=new Map([...container.children].map(row=>[row.dataset.industryTotal,row]));
 const totals=industries.map(industry=>({name:industry.name,count:list.filter(r=>r.industry===industry.name).length}));
 const max=Math.max(1,...totals.map(item=>item.count));
 for(const item of totals){
  let row=existing.get(item.name);
  if(!row){
   row=document.createElement('div');row.dataset.industryTotal=item.name;
   row.innerHTML=`<dt>${esc(item.name)}</dt><dd><span class="industry-bar-track" aria-hidden="true"><span class="industry-bar-fill"></span></span><strong class="industry-bar-count"></strong></dd>`;
   container.append(row);
  }
  row.querySelector('.industry-bar-count').textContent=item.count;
  row.querySelector('.industry-bar-fill').style.width=`${item.count/max*100}%`;
 }
}
function render(){const counts=industries.map(i=>leads.filter(r=>r.industry===i.name).length);const stats=[['Potential leads',leads.length,'Fictional business prospects','▤'],['Industries targeted',counts.filter(Boolean).length,'Represented in the lead list','◈'],['Active opportunities',leads.filter(r=>['Qualified','Proposal'].includes(r.status)).length,'Qualified or proposal stage','↗'],['Follow-ups needed',leads.filter(isDue).length,'Due today or overdue','◷']];$('stats').innerHTML=stats.map(s=>`<div class="stat"><div class="stat-top">${s[0]}<span class="stat-icon">${s[3]}</span></div><strong>${s[1].toString().padStart(2,'0')}</strong><small>${s[2]}</small></div>`).join('');$('chart').innerHTML=industries.map((i,n)=>`<div class="bar-row"><span>${i.name}</span><div class="track"><div class="bar" style="width:${counts[n]/Math.max(1,...counts)*100}%"></div></div><strong>${counts[n]}</strong></div>`).join('');$('chart').setAttribute('aria-label',industries.map((i,n)=>`${i.name}: ${counts[n]} leads`).join(', '));$('total-badge').textContent=leads.length;const list=filtered();renderIndustryTotals(list);$('rows').innerHTML=list.map(r=>`<tr><td><div class="company"><span class="avatar" aria-hidden="true">${esc(r.company.split(' ').map(w=>w[0]).slice(0,2).join(''))}</span>${esc(r.company)}</div></td><td>${esc(r.industry)}</td><td><span class="pill ${r.status}">${r.status}</span></td><td>${date(r.contact)}</td><td class="${isDue(r)?'due':''}">${date(r.follow)}${isDue(r)?' • Due':''}</td><td><button class="edit" data-id="${esc(r.id)}" aria-label="Edit ${esc(r.company)}">Edit ↗</button></td></tr>`).join('')||'<tr><td colspan="6">No leads match these filters. Try clearing them.</td></tr>';$('showing').textContent=`Showing ${list.length} of ${leads.length} fictional leads`;renderLeadViews()}
const priorityIndustries=['Agriculture','Recycling'];
$('targets').innerHTML=[...industries.filter(i=>priorityIndustries.includes(i.name)),...industries.filter(i=>!priorityIndustries.includes(i.name))].map(i=>`<div class="target"><div class="target-icon" aria-hidden="true">${i.icon}</div><div><strong>${i.name}${priorityIndustries.includes(i.name)?' · Priority focus':''}</strong><p>${i.idea}</p></div></div>`).join('');
for(const i of industries){$('industry').add(new Option(i.name,i.name));$('industry-field').add(new Option(i.name,i.name))}
for(const id of ['search','industry','status','due'])$(id).addEventListener('input',render);
$('clear').onclick=()=>{$('search').value='';$('industry').value='';$('status').value='';$('due').checked=false;render()};
function openEditor(r){
 editing=r?.id??null;
 $('dialog-title').textContent=r?'Edit lead':'Add lead';
 $('company-field').value=r?.company||'';
 $('industry-field').value=r?.industry||industries[0].name;
 $('status-field').value=r?.status||'New';
 $('contact-field').value=r?.contact||'';
 $('contact-field').max=today();
 $('follow-field').value=r?.follow||'';
 for(const [name,fallback] of Object.entries(crmDefaults)){
  const field=$(name+'-field');
  if(field.type==='checkbox')field.checked=r?.[name]??fallback;
  else field.value=r?.[name]??fallback;
 }
 const attribution=r?leadAttribution(r):null;
 const demo=attribution&&attribution!==r?attribution:null;
 $('source-field').options[0].textContent=demo?demo.source+' (fictional demo)':'Unknown';
 $('lastActivity-field').placeholder=demo?demo.lastActivity+' (fictional demo)':'For example, Sent sample or Site visit';
 $('campaignId-field').value=r?.campaignId||'';
 window.dispatchEvent(new CustomEvent('crm-lead-editor-open',{detail:r||null}));
 $('delete').hidden=!r;
 $('editor').showModal();
 $('company-field').focus();
}
$('add').onclick=()=>openEditor();$('add-customer').onclick=()=>openEditor();$('close').onclick=()=>$('editor').close();$('rows').onclick=e=>{const b=e.target.closest('button[data-id]');if(b)openEditor(leads.find(r=>r.id===b.dataset.id))};
$('form').onsubmit=e=>{
 e.preventDefault();
 const company=$('company-field').value.trim();
 if(!company){
  $('company-field').setCustomValidity('Enter a company name.');
  $('company-field').reportValidity();
  return;
 }
 const value=$('opportunityValue-field').value;
 if(value!==''&&(!Number.isFinite(Number(value))||Number(value)<0))return;
 const crmFields=Object.fromEntries(Object.keys(crmDefaults).map(name=>{
  const field=$(name+'-field');
  return [name,field.type==='checkbox'?field.checked:field.value.trim()];
 }));
 const r={...(leads.find(x=>x.id===editing)||{}),id:editing??crypto.randomUUID(),company,
  industry:$('industry-field').value,status:$('status-field').value,
  contact:$('contact-field').value,follow:$('follow-field').value,campaignId:$('campaignId-field').value,...crmFields};
 if(editing!==null)leads=leads.map(x=>x.id===editing?r:x);
 else leads.push(r);
 save();
 $('editor').close();
};
$('company-field').oninput=()=>$('company-field').setCustomValidity('');
$('delete').onclick=()=>{if(confirm('Delete this lead?')){leads=leads.filter(r=>r.id!==editing);save();$('editor').close()}};
$('reset').onclick=()=>{if(confirm('Replace browser changes with the original fictional sample data?')){leads=structuredClone(seed);save('reset')}};
$('export').onclick=()=>{const cell=v=>'"'+String(/^[=+\-@\t\r]/.test(v)?"'"+v:v).replaceAll('"','""')+'"';const text=[['FICTIONAL SAMPLE DATA - NOT DOMINO PLASTICS RECORDS'],['Company','Industry','Status','Last contact','Next follow-up','Contact name','Email','Phone','Interaction notes and next steps','Product interest (unverified)','Estimated opportunity value (USD, fictional)','source','lastActivity','verified','verifiedSource'],...filtered().map(r=>{
 const fields={...r,...leadAttribution(r)};
 return [r.company,r.industry,r.status,r.contact,r.follow,...Object.keys(crmDefaults).map(k=>fields[k]??'')];
})].map(r=>r.map(cell).join(',')).join('\r\n');const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));a.href=url;a.download='fictional-marketing-leads.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
// Relationship summaries read the existing leads only; no extra records or storage keys.
const relationshipCurrency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const relationshipPercent=new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1});
function relationshipValue(lead){
 const raw=lead.opportunityValue;
 if(typeof raw!=='string'||!raw.trim())return null;
 const value=Number(raw);
 return Number.isFinite(value)&&value>=0?value:null;
}
// Calendar-day arithmetic avoids daylight-saving 23/25-hour day errors.
function relationshipDay(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const parsed=new Date(value+'T00:00:00Z');
 return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value?parsed.getTime()/86400000:null;
}
const relationshipActiveStatuses=['Qualified','Proposal'];
function relationshipSummary(records,current=today()){
 const day=relationshipDay(current),open=records.filter(r=>r.status!=='Closed');
 const valueSummary=list=>({count:list.length,total:list.reduce((sum,r)=>sum+(relationshipValue(r)??0),0),missing:list.filter(r=>relationshipValue(r)===null).length});
 const active=records.filter(r=>relationshipActiveStatuses.includes(r.status));
 const bySource=new Map([['',[]]]);
 for(const lead of records){
  const source=leadAttribution(lead).source?.trim()||'';
  if(!bySource.has(source))bySource.set(source,[]);
  bySource.get(source).push(lead);
 }
 const sources=Array.from(bySource,([source,group])=>({
  source,count:group.length,
  qualified:group.filter(r=>relationshipActiveStatuses.includes(r.status)||r.status==='Closed').length,
  pipeline:valueSummary(group.filter(r=>relationshipActiveStatuses.includes(r.status)))
 })).sort((a,b)=>b.qualified-a.qualified||(a.source||'Unknown source').localeCompare(b.source||'Unknown source'));
 const activityCounts=new Map();
 for(const lead of active){
  const activity=leadAttribution(lead).lastActivity?.trim();
  if(!activity)continue;
  const key=activity.toLowerCase();
  if(!activityCounts.has(key))activityCounts.set(key,{activity,count:0});
  activityCounts.get(key).count++;
 }
 const activities=[...activityCounts.values()].sort((a,b)=>b.count-a.count||a.activity.localeCompare(b.activity)).slice(0,5);
 const stages=statuses.map(status=>({status,...valueSummary(records.filter(r=>r.status===status))}));
 const followups=[{title:'Overdue',leads:[]},{title:'Due today',leads:[]},{title:'Next 7 days',leads:[]}];
 let unscheduled=0;
 for(const lead of open){
  const follow=relationshipDay(lead.follow);
  if(follow===null){unscheduled++;continue}
  if(follow<day)followups[0].leads.push(lead);
  else if(follow===day)followups[1].leads.push(lead);
  else if(follow<=day+7)followups[2].leads.push(lead);
 }
 const byCompany=(a,b)=>a.company.localeCompare(b.company)||a.id.localeCompare(b.id);
 for(const group of followups)group.leads.sort((a,b)=>a.follow.localeCompare(b.follow)||byCompany(a,b));
 const stageRank=r=>r.status==='Proposal'?2:r.status==='Qualified'?1:0;
 const overdueDays=r=>{const follow=relationshipDay(r.follow);return follow!==null?Math.max(0,day-follow):0};
 const priorities=[...open].sort((a,b)=>{
  const av=relationshipValue(a),bv=relationshipValue(b);
  if((av===null)!==(bv===null))return av===null?1:-1;
  return (bv??0)-(av??0)||stageRank(b)-stageRank(a)||overdueDays(b)-overdueDays(a)||byCompany(a,b);
 }).slice(0,5);
 return {stages,active:valueSummary(active),sources,missingSource:bySource.get('').length,activities,followups,unscheduled,priorities,day,overdueDays};
}
function relationshipLeadButton(r){
 return `<button type="button" class="relationship-lead" data-relationship-id="${esc(r.id)}" aria-label="Edit ${esc(r.company)}">${esc(r.company)}</button>`;
}
function renderRelationships(){
 const summary=relationshipSummary(leads),money=value=>relationshipCurrency.format(value);
 const coverage=value=>`${value.count-value.missing} of ${value.count} leads valued • ${value.missing} missing an estimate`;
 const total=value=>value.count>0&&value.missing===value.count?'Unknown':money(value.total);

 const verifiedCount=leads.filter(r=>r.verified===true).length;
 $('relationship-verified-count').textContent=`${verifiedCount} of ${leads.length} leads verified`;
 $('relationship-fictional').hidden=verifiedCount===leads.length;
 $('relationship-sources').innerHTML=summary.sources.map(row=>{
  const rate=row.count?relationshipPercent.format(row.qualified/row.count):'—';
  return `<tr><th scope="row">${esc(row.source||'Unknown source')}</th><td>${row.count}</td><td>${row.qualified}</td><td>${rate}</td><td>${total(row.pipeline)}</td></tr>`;
 }).join('');
 $('relationship-missing-source').textContent=`${summary.missingSource} of ${leads.length} leads are missing a source.`;
 $('relationship-activities').innerHTML=summary.activities.map(({activity,count})=>`<li>${esc(activity)} <span class="count">${count}</span></li>`).join('')||'<li>No last activities recorded for active leads.</li>';
 $('relationship-funnel').innerHTML=summary.stages.map(stage=>`<li data-lead-status="${stage.status}"><span>${stage.status}</span><strong>${stage.count}</strong><small>leads</small></li>`).join('');
 $('relationship-active-value').innerHTML=`<span>Active pipeline • Qualified + Proposal</span><strong>${total(summary.active)}</strong><p>${coverage(summary.active)}. Known estimates only; missing values are excluded.</p>`;
 $('relationship-stage-values').innerHTML=summary.stages.map(stage=>`<div><dt>${stage.status}</dt><dd><strong>${total(stage)}</strong><span>${coverage(stage)}</span></dd></div>`).join('');
 const end=new Date();end.setDate(end.getDate()+7);
 $('relationship-followup-period').textContent=`As of ${date(today())} • local timezone • Closed leads excluded. Next 7 days means tomorrow through ${date(calendarDateKey(end))}, inclusive.`;
 $('relationship-followups').innerHTML=summary.followups.map(group=>`<section><h3>${group.title} <span class="count">${group.leads.length}</span></h3><ul>${group.leads.map(r=>`<li>${relationshipLeadButton(r)}<span>${date(r.follow)} • ${r.status}</span></li>`).join('')||'<li class="relationship-empty">No follow-ups in this period.</li>'}</ul></section>`).join('');
 $('relationship-unscheduled').textContent=`${summary.unscheduled} open leads have no valid next-contact date and are not included in these periods.`;
 $('relationship-priorities').innerHTML=summary.priorities.map(r=>{
  const overdue=summary.overdueDays(r),value=relationshipValue(r);
  const reason=`${value===null?'Value unknown':money(value)+' estimated'} • ${r.status} • ${overdue?overdue+' days overdue':relationshipDay(r.follow)===summary.day?'Follow-up due today':relationshipDay(r.follow)===null?'No follow-up scheduled':'Follow-up '+date(r.follow)}`;
  return `<li>${relationshipLeadButton(r)}<p>${esc(reason)}</p></li>`;
 }).join('')||'<li class="relationship-empty">No open leads to prioritize.</li>';
 renderRelationshipRows();
}
function renderRelationshipRows(){
 const filter=$('relationship-verification-filter').value;
 const list=filter==='all'?leads:leads.filter(r=>(r.verified===true)===(filter==='verified'));
 const day=relationshipDay(today());
 $('relationship-rows').innerHTML=list.map(r=>{
  const verified=r.verified===true;
  const {source,lastActivity}=leadAttribution(r);
  const last=relationshipDay(r.contact),elapsed=last===null?'Unknown':last>day?'Future date':String(day-last);
  return `<tr data-relationship-id="${esc(r.id)}"><td>${relationshipLeadButton(r)}</td><td>${esc(r.contactName||'—')}</td><td><span class="pill ${r.status}">${r.status}</span></td><td><span class="relationship-badge${verified?' verified':''}">${verified?'Verified':'Fictional sample'}</span></td><td class="relationship-detail">${esc(source?.trim()||'Unknown')}</td><td class="relationship-detail">${esc(lastActivity?.trim()||'Unknown')}</td><td>${last===null?'—':date(r.contact)}</td><td>${relationshipDay(r.follow)===null?'—':date(r.follow)}</td><td>${elapsed}</td></tr>`;
 }).join('')||`<tr><td colspan="9">${leads.length?'No leads match this verification filter.':'No leads yet. Add a lead in Business leads to get started.'}</td></tr>`;
}
$('relationship-verification-filter').onchange=renderRelationshipRows;
$('relationships').addEventListener('click',e=>{
 const target=e.target.closest('[data-relationship-id]');
 if(target){const lead=leads.find(r=>r.id===target.dataset.relationshipId);if(lead)openEditor(lead)}
});

function renderLeadViews(){
 renderRelationships();
 const counts=statuses.map(status=>leads.filter(r=>r.status===status).length);
 $('status-chart').innerHTML=statuses.map((status,i)=>`<button type="button" class="bar-row" data-lead-status="${status}" data-filter-status="${status}" aria-controls="rows" aria-label="Show ${counts[i]} ${status} leads in company list"><span>${status}</span><span class="track"><span class="bar" style="width:${counts[i]/Math.max(1,...counts)*100}%"></span></span><strong>${counts[i]}</strong></button>`).join('');
 $('status-chart').setAttribute('aria-label',statuses.map((status,i)=>`${status}: ${counts[i]} leads`).join(', '));
 $('status-summary').textContent=`${leads.length} total leads • Select a status above to view matching companies. Calendar has its own status filters; filters below apply to the table and CSV.`;
 renderCalendar();
 renderPipeline();
}
$('status-chart').onclick=e=>{
 const button=e.target.closest('button[data-filter-status]');if(!button)return;
 $('search').value='';$('industry').value='';$('due').checked=false;$('status').value=button.dataset.filterStatus;
 render();
 $('search').focus({preventScroll:true});
 $('lead-filters').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
};
function calendarDateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function renderCalendar(){
 const weekly=calendarView==='week',year=calendarMonth.getFullYear(),month=calendarMonth.getMonth();
 const start=new Date(year,month,weekly?calendarMonth.getDate():1);
 if(weekly)start.setDate(start.getDate()-(start.getDay()+6)%7);
 const end=weekly?new Date(start.getFullYear(),start.getMonth(),start.getDate()+7):new Date(year,month+1,1);
 const label=weekly?`${date(calendarDateKey(start))} – ${date(calendarDateKey(new Date(end.getFullYear(),end.getMonth(),end.getDate()-1)))}`:calendarMonth.toLocaleDateString('en-US',{month:'long',year:'numeric'});
 $('calendar-month').textContent=label;
 $('calendar-weekly').setAttribute('aria-pressed',String(weekly));$('calendar-monthly').setAttribute('aria-pressed',String(!weekly));
 $('follow-calendar').classList.toggle('weekly-view',weekly);
 $('follow-calendar').setAttribute('aria-label',`${weekly?'Weekly':'Monthly'} follow-ups for ${label}`);
 const periodLeads=leads.filter(r=>calendarStatusOptions.includes(r.status)&&r.follow>=calendarDateKey(start)&&r.follow<calendarDateKey(end));
 const scheduled=periodLeads.filter(r=>calendarStatuses.has(r.status));
 for(const button of $('calendar-status-filters').querySelectorAll('button')){
  const status=button.dataset.calendarStatus;
  const total=status==='all'?periodLeads.length:periodLeads.filter(r=>r.status===status).length;
  const selected=status==='all'?calendarStatuses.size===calendarStatusOptions.length:calendarStatuses.has(status);
  const count=button.querySelector('.calendar-status-count');
  count.textContent=total;
  count.hidden=!selected;
  button.setAttribute('aria-label',`${status==='all'?'All open statuses':status}${selected?`: ${total} leads with follow-ups this ${calendarView}`:''}`);
  button.setAttribute('aria-pressed',String(selected));
 }
 const selectedTotal=scheduled.length;
 $('calendar-selection-total').innerHTML=`<strong>This ${calendarView} total: ${selectedTotal} lead${selectedTotal===1?'':'s'}</strong><span>Selected statuses with a follow-up date in the displayed ${calendarView}. Closed leads are excluded.</span>`;

 const byDate=new Map();
 for(const lead of scheduled){if(!byDate.has(lead.follow))byDate.set(lead.follow,[]);byDate.get(lead.follow).push(lead)}
 const offset=(start.getDay()+6)%7,days=new Date(year,month+1,0).getDate();
 const displayStart=new Date(start);if(!weekly)displayStart.setDate(displayStart.getDate()-offset);
 let html=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div class="calendar-weekday">${d}</div>`).join('');
 const cells=weekly?7:Math.ceil((offset+days)/7)*7;
 for(let i=0;i<cells;i++){
  const d=new Date(displayStart.getFullYear(),displayStart.getMonth(),displayStart.getDate()+i),iso=calendarDateKey(d);
  if(!weekly&&(d<start||d>=end)){html+='<div class="calendar-day empty" aria-hidden="true"></div>';continue}
  const events=(byDate.get(iso)||[]).sort((a,b)=>a.company.localeCompare(b.company));
  html+=`<div class="calendar-day${iso===today()?' is-today':''}"><time class="calendar-date" datetime="${iso}" aria-label="${date(iso)}"${iso===today()?' aria-current="date"':''}>${d.getDate()}</time>${events.map(r=>`<button class="calendar-event${isDue(r)?' overdue':''}" data-lead-id="${esc(r.id)}" data-lead-status="${r.status}" aria-label="${esc(r.company)} — ${r.status}, follow-up ${date(iso)}${isDue(r)?', due or overdue':''}">${esc(r.company)}<span class="calendar-event-status">${r.status}${isDue(r)?' · Due / overdue':''}</span></button>`).join('')}</div>`;
 }
 $('follow-calendar').innerHTML=html;
 const unscheduled=leads.filter(r=>calendarStatuses.has(r.status)&&!r.follow).length;
 const selection=calendarStatuses.size===calendarStatusOptions.length?'All open statuses':calendarStatuses.size?[...calendarStatuses].join(', '):'No statuses selected';
 $('calendar-summary').textContent=`${scheduled.length?`${scheduled.length} follow-up${scheduled.length===1?'':'s'}`:'No follow-ups'} in this ${calendarView}. ${selection}. ${unscheduled} matching lead${unscheduled===1?' has':'s have'} no follow-up date. Closed leads are excluded. Weeks run Monday–Sunday. Companies beginning with “Demo” are fictional calendar examples.`;
}
$('calendar-status-filters').onclick=e=>{
 const button=e.target.closest('button[data-calendar-status]');if(!button)return;
 const status=button.dataset.calendarStatus;
 if(status==='all'){for(const value of calendarStatusOptions)calendarStatuses.add(value)}
 else if(calendarStatuses.size===calendarStatusOptions.length){calendarStatuses.clear();calendarStatuses.add(status)}
 else if(calendarStatuses.has(status))calendarStatuses.delete(status);
 else calendarStatuses.add(status);
 renderCalendar();
};
$('calendar-weekly').onclick=()=>{calendarView='week';calendarMonth=new Date();renderCalendar()};
$('calendar-monthly').onclick=()=>{calendarView='month';calendarMonth=new Date();renderCalendar()};
$('follow-calendar').onclick=e=>{const button=e.target.closest('button[data-lead-id]');if(button)openEditor(leads.find(r=>r.id===button.dataset.leadId))};
render();

// Hash navigation keeps each section on its own view and supports Back/Forward.
const pageNames={overview:'Overview',customers:'Business leads',relationships:'Customer relationships',industries:'Target industries',impact:'Company Impact',campaigns:'Campaigns',guide:'Project guide'};
function showPage(focus=false){
 const requested=location.hash.slice(1),page=Object.hasOwn(pageNames,requested)?requested:'overview';
 if(page==='relationships')renderRelationships();
 for(const section of document.querySelectorAll('[data-page]'))section.hidden=section.id!==page;
 for(const link of document.querySelectorAll('nav a')){
  const active=link.getAttribute('href')==='#'+page;
  link.classList.toggle('selected',active);
  if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 }
 document.title=pageNames[page]+' • Polymer Prospect';
 if(focus)$(page).focus({preventScroll:true});
 window.scrollTo({top:0,behavior:'instant'});
}
window.addEventListener('hashchange',()=>showPage(true));
showPage();

// Read access and editor action for campaign results; lead writes stay in the CRM form.
window.campaignCRM={getLeads:()=>structuredClone(leads),openLead:id=>{const lead=leads.find(r=>r.id===id);if(lead)openEditor(lead)}};
