// Run with Node.js, Playwright, and Chromium installed: node tests/customer-relationships.cjs
// Optional CHROMIUM_PATH selects a different Chromium executable.
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const key = 'polymer-prospect-v1';
const records = [
 ['a','Aster Fictional','Proposal','1000','2026-03-07','2026-03-07'],
 ['b','Birch Fictional','Qualified','1000','2026-03-01','2026-03-08'],
 ['c','Cedar Fictional','New','2000','','2026-03-15'],
 ['d','Daisy Fictional','Contacted','','','2026-03-09'],
 ['e','Elm Fictional','Closed','9000','2026-03-01','2026-03-07'],
 ['f','Fern Fictional','Qualified','0','2026-03-09','2026-03-16'],
 ['g','Grove Fictional','Proposal','','','2026-03-08'],
 ['h','Hazel Fictional','Contacted','1000','','2026-03-06'],
 ['i','Iris Fictional','Proposal','1000','','2026-03-05'],
 ['j','Juniper Fictional','Qualified','1000','','2026-03-04']
].map(([id,company,status,opportunityValue,contact,follow]) => ({id,company,status,opportunityValue,contact,follow,industry:'Packaging',contactName:'Fictional Contact',teammateField:'preserve me'}));
const fixture = JSON.stringify(records);
let server, browser;
(async () => {
 server = http.createServer(async (req,res) => {
  const file = req.url.split(/[?#]/)[0];
  if (!['/','/index.html','/app.js','/style.css'].includes(file)) {res.writeHead(404).end();return;}
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
  res.end(await fs.readFile(path.join(root,file==='/'?'index.html':file.slice(1))));
 });
 await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
 const url = `http://127.0.0.1:${server.address().port}`;
 browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const context = await browser.newContext({timezoneId:'America/Los_Angeles',viewport:{width:1440,height:1000}});
 const page = await context.newPage();
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.clock.install({time:new Date('2026-03-08T19:00:00Z')});
 await page.addInitScript(({key,fixture}) => {
  if (localStorage.getItem(key)===null) {
   localStorage.setItem(key,fixture);
   localStorage.setItem(key+'-recycling-samples-1','done');
   localStorage.setItem(key+'-weekly-followups-1','done');
  }
 },{key,fixture});
 await page.goto(url);
 const storedBefore = await page.evaluate(()=>({...localStorage}));
 const links=await page.locator('nav a').allTextContents();
 assert(links[links.findIndex(s=>s.includes('Business leads'))+1].includes('Customer relationships'));
 await page.getByRole('link',{name:/Customer relationships/}).click();
 assert.equal(await page.title(),'Customer relationships • Polymer Prospect');
 assert.equal(await page.locator('[data-page]:visible').getAttribute('id'),'relationships');
 assert.deepEqual(await page.locator('#relationship-funnel strong').allTextContents(),['1','2','3','3','1']);
 assert.match(await page.locator('#relationship-active-value').innerText(),/\$4,000\.00/);
 assert.match(await page.locator('#relationship-active-value').innerText(),/5 of 6 leads valued • 1 missing/);
 assert.match((await page.locator('#relationship-stage-values > div').allTextContents())[0],/\$2,000\.00/);
 assert.deepEqual(await page.locator('#relationship-followups h3 .count').allTextContents(),['4','2','2']);
 assert.deepEqual(await page.locator('#relationship-followups section').nth(2).locator('button').allTextContents(),['Daisy Fictional','Cedar Fictional']);
 assert.deepEqual(await page.locator('#relationship-priorities button').allTextContents(),['Cedar Fictional','Iris Fictional','Aster Fictional','Juniper Fictional','Birch Fictional']);
 assert.match(await page.locator('#relationship-priorities').innerText(),/3 days overdue/);
 assert.equal(await page.locator('#relationship-rows tr').count(),10);
 assert.equal(await page.locator('#relationship-rows tr').first().locator('td').last().innerText(),'1');
 assert.equal(await page.locator('#relationship-rows tr').nth(1).locator('td').last().innerText(),'7');
 assert.equal(await page.locator('#relationship-rows tr').nth(2).locator('td').last().innerText(),'Unknown');
 assert.equal(await page.locator('#relationship-rows tr').nth(5).locator('td').last().innerText(),'Future date');
 assert.deepEqual(await page.evaluate(()=>({...localStorage})),storedBefore,'Viewing relationships must not write storage');
 // Calendar boundaries, missing/zero estimates, deterministic rank ties, no data, invalid dates.
 const boundaries=await page.evaluate(()=>{
  const make=(id,status,value,follow)=>({id,company:id,status,opportunityValue:value,follow,contact:''});
  const result=relationshipSummary([
   make('zero','New','0','2026-12-31'),make('unknown','Proposal',' ','2027-01-07'),
   make('outside','Qualified','','2027-01-08'),make('closed','Closed','999','2026-12-30')
  ],'2026-12-31');
  const empty=relationshipSummary([],'2026-12-31');
  return {counts:result.followups.map(g=>g.leads.length),priority:result.priorities.map(r=>r.id),active:result.active,
   empty:empty.stages.map(s=>s.count),leap:relationshipDay('2024-02-29'),bad:relationshipDay('2026-02-30')};
 });
 assert.deepEqual(boundaries.counts,[0,1,1]);
 assert.deepEqual(boundaries.priority,['zero','unknown','outside']);
 assert.deepEqual(boundaries.active,{count:2,total:0,missing:2});
 assert.deepEqual(boundaries.empty,[0,0,0,0,0]);assert.equal(boundaries.bad,null);assert.equal(typeof boundaries.leap,'number');
 // Whole-row click and keyboard company activation both use the original editor.
 await page.locator('#relationship-rows tr').first().locator('td').nth(1).click();
 assert.equal(await page.locator('#editor').evaluate(d=>d.open),true);
 assert.equal(await page.locator('#company-field').inputValue(),'Aster Fictional');
 await page.locator('#opportunityValue-field').fill('1500');
 await page.locator('#form').getByRole('button',{name:'Save lead'}).click();
 assert.match(await page.locator('#relationship-active-value').innerText(),/\$4,500\.00/);
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 assert.equal(saved[0].teammateField,'preserve me');assert.equal(saved[0].opportunityValue,'1500');
 for(let i=1;i<records.length;i++)for(const [name,value] of Object.entries(records[i]))assert.equal(saved[i][name],value);
 await page.reload();
 assert.match(await page.locator('#relationship-active-value').innerText(),/\$4,500\.00/);
 await page.locator('#relationship-rows button').first().focus();await page.keyboard.press('Enter');
 assert.equal(await page.locator('#editor').evaluate(d=>d.open),true);await page.locator('#close').click();
 // Existing lead filters, calendar, CSV and add/delete still operate on the same data.
 await page.getByRole('link',{name:/Business leads/}).click();
 await page.locator('#search').fill('Birch');assert.equal(await page.locator('#rows tr').count(),1);
 const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();const download=await downloadPromise;
 const csv=await fs.readFile(await download.path(),'utf8');assert.match(csv,/Birch Fictional/);assert(!csv.includes('Aster Fictional'));
 await page.locator('#calendar-monthly').click();assert.match(await page.locator('#calendar-month').innerText(),/March 2026/);
 await page.locator('#follow-calendar button').first().click();assert.equal(await page.locator('#editor').evaluate(d=>d.open),true);await page.locator('#close').click();
 await page.locator('#clear').click();await page.locator('#add-customer').click();
 await page.locator('#company-field').fill('Added Fictional');await page.locator('#form').getByRole('button',{name:'Save lead'}).click();
 assert.equal(await page.locator('#rows tr').count(),11);
 await page.getByRole('link',{name:/Customer relationships/}).click();assert.equal(await page.locator('#relationship-rows tr').count(),11);
 await page.getByRole('button',{name:'Edit Added Fictional',exact:true}).last().click();
 page.once('dialog',dialog=>dialog.accept());await page.locator('#delete').click();assert.equal(await page.locator('#relationship-rows tr').count(),10);
 await page.goBack();assert.equal(await page.locator('[data-page]:visible').getAttribute('id'),'customers');await page.goForward();
 // Mobile wrapping, contained table scroll, dark/light and dialog fit.
 for(const width of [1440,768,390]) {
  await page.setViewportSize({width,height:900});
  for(const dark of [false,true]) {
   const isDark=await page.locator('html').getAttribute('data-theme')==='dark';if(isDark!==dark)await page.locator('#theme-toggle').click();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),`No page overflow at ${width}, dark=${dark}`);
   assert.equal(await page.locator('#relationship-funnel li').count(),5);
   if(width===390)await page.screenshot({path:`/tmp/customer-relationships-${dark?'dark':'light'}.png`,fullPage:true});
  }
 }
 await page.locator('#relationship-rows button').first().click();
 assert(await page.locator('#editor').evaluate(d=>d.getBoundingClientRect().width<=innerWidth));await page.locator('#close').click();
 // Existing reset still refreshes relationships, and fresh sample data loads normally.
 await page.getByRole('link',{name:/Project guide/}).click();await page.locator('#guide details').evaluate(d=>d.open=true);
 page.once('dialog',dialog=>dialog.accept());await page.locator('#reset').click();
 await page.getByRole('link',{name:/Customer relationships/}).click();
 assert.equal(await page.locator('#relationship-rows tr').count(),20);
 assert.deepEqual(await page.locator('#relationship-funnel strong').allTextContents(),['5','5','5','4','1']);
 const fresh=await browser.newContext();const freshPage=await fresh.newPage();freshPage.on('pageerror',error=>errors.push(error.message));
 await freshPage.goto(url+'/#relationships');assert.equal(await freshPage.locator('#relationship-rows tr').count(),20);await fresh.close();
 // Unknown totals, empty states, escaping and no new storage keys.
 await page.evaluate(()=>{leads=[{id:'<id>',company:'<img src=x onerror=alert(1)>',contactName:'<script>bad</script>',industry:'Packaging',status:'Qualified',contact:'',follow:'',opportunityValue:''}];render()});
 assert.equal(await page.locator('#relationship-active-value > strong').innerText(),'Unknown');
 assert.equal(await page.locator('#relationship-rows img, #relationship-rows script').count(),0);
 await page.evaluate(()=>{leads=[];render()});assert.match(await page.locator('#relationship-rows').innerText(),/No fictional leads/);
 assert.match(await page.locator('#relationship-priorities').innerText(),/No open leads/);
 assert.equal(await page.locator('#relationship-active-value > strong').innerText(),'$0.00');
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).sort()),[...Object.keys(storedBefore),'polymer-prospect-theme-v1'].sort());
 assert.deepEqual(errors,[],'No browser JavaScript errors');
 console.log('PASS: funnel, values, date/DST/year boundaries, follow-ups, ranking, storage preservation, edit/reload, keyboard navigation, CSV/filter/calendar/add/delete regressions, escaping, empty states, dark mode and mobile layout.');
})().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();if(server)server.close()});
