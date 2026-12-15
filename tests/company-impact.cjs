// Run: node tests/company-impact.cjs (requires Playwright and Chromium).
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const key='polymer-prospect-company-impact-v1';
let browser,server;
(async()=>{
 server=http.createServer(async(req,res)=>{
  const file=req.url.split(/[?#]/)[0];
  if(!['/','/index.html','/app.js','/company-impact.js','/style.css'].includes(file)){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
  res.end(await fs.readFile(path.join(__dirname,'..',file==='/'?'index.html':file.slice(1))));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=`http://127.0.0.1:${server.address().port}`;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 const before=await page.evaluate(()=>({...localStorage}));
 const nav=await page.locator('nav a').allTextContents();
 const position=nav.findIndex(t=>t.includes('Company Impact'));
 assert(nav[position-1].includes('Target industries')&&nav[position+1].includes('Project guide'));
 await page.getByRole('link',{name:/Company Impact/}).click();
 await page.locator('#impact').waitFor({state:'visible'});
 assert.equal(await page.title(),'Company Impact • Polymer Prospect');
 assert.equal(await page.locator('.impact-empty').count(),7);
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),null);
 await page.locator('#impact-add').click();
 await page.locator('#impact-category').selectOption('environment');
 await page.locator('#impact-name').fill('<img src=x onerror=alert(1)>');
 await page.locator('#impact-details').fill('Test-only measurement: 12 kg\nPeriod: November 2026.');
 await page.locator('#impact-source').fill('Test measurement log');
 await page.locator('#impact-date').fill('2026-11-30');
 await page.locator('#impact-form').getByRole('button',{name:'Save update'}).click();
 await page.locator('#impact-editor').waitFor({state:'hidden'});
 assert.equal(await page.locator('.impact-list img').count(),0);
 assert.match(await page.locator('#impact-summary').innerText(),/1 update · 0 completed/);
 await page.reload();await page.locator('#impact').waitFor({state:'visible'});
 assert.match(await page.locator('.impact-detail').innerText(),/12 kg/);
 await page.locator('[data-impact-edit]').click();
 await page.locator('#impact-name').fill('Test project');
 await page.locator('#impact-category').selectOption('projects');
 await page.locator('#impact-status').selectOption('Completed');
 await page.locator('#impact-form').getByRole('button',{name:'Save update'}).click();
 await page.locator('#impact-editor').waitFor({state:'hidden'});
 assert.match(await page.locator('#impact-summary').innerText(),/1 update · 1 completed/);
 assert.equal(await page.locator('.impact-panel').filter({has:page.locator('#impact-projects-title')}).locator('h3').innerText(),'Test project');
 const download=page.waitForEvent('download');await page.locator('#impact-export').click();
 const exported=JSON.parse(await fs.readFile(await(await download).path(),'utf8'));
 assert.equal(exported[0].title,'Test project');assert.equal(exported[0].source,'Test measurement log');
 for(const width of [1440,768,390]){
  await page.setViewportSize({width,height:1000});
  for(const dark of [false,true]){
   if((await page.locator('html').getAttribute('data-theme')==='dark')!==dark)await page.locator('#theme-toggle').click();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Overflow at ${width}, dark=${dark}`);
   await page.locator('[data-impact-edit]').click();
   assert(await page.locator('#impact-editor').evaluate(e=>e.getBoundingClientRect().width<=innerWidth));
   await page.keyboard.press('Escape');
   if(width===1440)await page.screenshot({path:`/tmp/company-impact-${dark?'dark':'light'}.png`,fullPage:true});
  }
 }
 await page.locator('[data-impact-edit]').click();
 page.once('dialog',d=>d.accept());await page.locator('#impact-delete').click();
 await page.locator('#impact-editor').waitFor({state:'hidden'});
 assert.equal(await page.locator('.impact-empty').count(),7);
 await page.getByRole('link',{name:/Business leads/}).click();await page.locator('#customers').waitFor({state:'visible'});
 assert.equal(await page.locator('#rows tr').count(),20);
 await page.getByRole('link',{name:/Customer relationships/}).click();await page.locator('#relationships').waitFor({state:'visible'});
 assert.equal(await page.locator('#relationship-rows tr').count(),20);
 const after=await page.evaluate(()=>({...localStorage}));
 for(const [name,value] of Object.entries(before))if(name!=='polymer-prospect-theme-v1')assert.equal(after[name],value,`Preserve ${name}`);
 await page.goto(url+'/#impact');
 const edit = title => page.getByRole('button',{name:`Edit ${title}`,exact:true}).click();
 const input = name => page.locator(`#impact-${name}`);
 const save = async () => {
  await page.locator('#impact-form').getByRole('button',{name:'Save update'}).click();
  await input('editor').waitFor({state:'hidden'});
 };
 const add = async (category,title,details='Test data') => {
  await page.locator(`[data-impact-add="${category}"]`).click();
  await input('name').fill(title);
  await input('details').fill(details);
 };
 const remove = async title => {
  await edit(title);
  page.once('dialog', dialog => dialog.accept());
  await input('delete').click();
  await input('editor').waitFor({state:'hidden'});
 };
 const stats = () => page.locator('#impact-stats strong').allTextContents();
 const chart = label => page.locator('.impact-chart li').filter({hasText:label});
 await add('accomplishments','Test accomplishment');await save();
 await add('milestones','Second milestone');await input('date').fill('2026-10-02');await save();
 await add('milestones','First milestone');await input('date').fill('2026-10-01');await save();
 assert.deepEqual(await page.locator('.impact-timeline h3').allTextContents(),['First milestone','Second milestone']);
 await page.getByRole('button',{name:'Mark First milestone complete'}).click();
 await page.getByText('Milestone marked complete.',{exact:true}).waitFor();
 await add('projects','Blend trials','Develop and compare test samples.');
 await input('due').fill('2027-01-01');await input('progress').fill('35');await save();
 assert.deepEqual(await stats(),['1','1','1']);
 assert.equal(await page.getByRole('progressbar',{name:'Project progress'}).getAttribute('value'),'35');
 await edit('Blend trials');await input('progress').fill('100');await save();
 assert.deepEqual(await stats(),['1','1','0']);
 assert.equal(await page.getByRole('progressbar',{name:'Project progress'}).getAttribute('value'),'100');
 await edit('Blend trials');await input('progress').fill('25');await save();
 await page.getByRole('button',{name:'Sustainability',exact:true}).click();
 assert.equal(await page.evaluate(()=>document.activeElement.id),'impact-environment-title');

 await add('environment','Collection log','Test period only');
 await input('metric').selectOption('collected');await input('amount').fill('12.5');await save();
 await add('environment','Example collection');await input('metric').selectOption('collected');
 await input('amount').fill('100');await input('sample').check();await save();
 assert.equal(await chart('Collected').locator('strong').innerText(),'12.5 kg');
 await edit('Collection log');await input('amount').fill('20');await save();
 assert.equal(await chart('Collected').locator('strong').innerText(),'20 kg');
 await add('environment','Reuse log');await input('metric').selectOption('reused');await input('amount').fill('5');await save();
 assert.equal(await chart('Reused').locator('strong').innerText(),'5 kg');
 assert.equal(await chart('Reused').locator('.impact-track span').evaluate(bar=>bar.style.width),'25%');
 await add('sustainability','Waste reduction','Measure accumulated waste avoided.');
 await input('unit').fill('kg avoided');await input('current').fill('15');await input('target').fill('40');
 await input('target-date').fill('2027-02-01');await save();
 assert.equal(await page.getByRole('progressbar',{name:'Progress toward sustainability goal'}).getAttribute('value'),'15');
 await edit('Waste reduction');await input('current').fill('45');await save();
 assert.match(await page.locator('#impact-sustainability-title').locator('..').locator('..').innerText(),/112\.5% of target/);

 const photo = async color => Buffer.from(await page.evaluate(color => {
  const canvas = document.createElement('canvas');
  canvas.width = 120;canvas.height = 80;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;ctx.fillRect(0,0,120,80);
  return canvas.toDataURL('image/png').split(',')[1];
 },color),'base64');
 const upload = async color => input('photo').setInputFiles({name:'test.png',mimeType:'image/png',buffer:await photo(color)});
 await add('gallery','Sample project photo','Color swatch for the test.');
 await input('photo-category').selectOption('Projects');await input('featured').check();await input('sample').check();
 await input('photo').setInputFiles({name:'broken.png',mimeType:'image/png',buffer:Buffer.from('invalid image')});
 await page.getByRole('button',{name:'Save update',exact:true}).click();
 await page.getByText('That photo could not be opened.',{exact:false}).waitFor();
 await upload('seagreen');await save();
 const featuredPhoto = page.locator('.impact-featured img');
 assert.equal(await featuredPhoto.count(),1);
 const originalPhoto = await featuredPhoto.getAttribute('src');
 await edit('Sample project photo');await input('name').fill('Updated sample photo');await save();
 assert.equal(await featuredPhoto.getAttribute('src'),originalPhoto);
 await edit('Updated sample photo');await upload('orange');await save();
 assert.notEqual(await featuredPhoto.getAttribute('src'),originalPhoto);
 await page.reload();await input('gallery-title').waitFor({state:'visible'});
 assert.equal(await featuredPhoto.getAttribute('alt'),'Updated sample photo');
 await featuredPhoto.scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>document.querySelector('.impact-featured img').naturalWidth>0);
 assert.deepEqual(await stats(),['1','1','1']);
 assert.equal(await chart('Collected').locator('strong').innerText(),'20 kg');
 assert.equal(await page.getByRole('progressbar',{name:'Project progress'}).getAttribute('value'),'25');
 for(const width of [1440,768,390]){
  await page.setViewportSize({width,height:1000});
  for(const dark of [false,true]){
   if((await page.locator('html').getAttribute('data-theme')==='dark')!==dark)await page.locator('#theme-toggle').click();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Expanded layout overflow at ${width}, dark=${dark}`);
   if(width===1440)await page.screenshot({path:`/tmp/company-impact-expanded-${dark?'dark':'light'}.png`,fullPage:true});
  }
 }
 const reportEvent=page.waitForEvent('download');await input('report').click();
 const report=await reportEvent;
 assert.equal(report.suggestedFilename(),'company-impact-summary.txt');
 const summary=await fs.readFile(await report.path(),'utf8');
 for(const expected of ['Test accomplishment','First milestone · Completed','Blend trials · In progress','Progress: 25%',
  'Expected completion: 2027-01-01','Collected: 20 kg','Example collection [SAMPLE DATA]','45 / 40 kg avoided']) assert(summary.includes(expected),expected);
 await remove('First milestone');await remove('Blend trials');await remove('Test accomplishment');
 assert.deepEqual(await stats(),['0','0','0']);
 await remove('Collection log');assert.equal(await chart('Collected').locator('strong').innerText(),'No entries');
 await remove('Reuse log');assert.equal(await chart('Reused').locator('strong').innerText(),'No entries');
 await remove('Waste reduction');assert.equal(await page.getByRole('progressbar').count(),0);
 await remove('Updated sample photo');assert.equal(await featuredPhoto.count(),0);
 await page.reload();assert.equal(await featuredPhoto.count(),0);
 // Corrupt data must survive and disable writing; other app sections still work.
 await page.evaluate(key=>localStorage.setItem(key,'broken JSON'),key);
 await page.goto(url+'/#impact');await page.reload();assert(await page.locator('#impact-add').isDisabled());
 assert.match(await page.locator('#impact-message').innerText(),/left unchanged/);
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),'broken JSON');
 // A stale tab must not overwrite a newer copy.
 await page.evaluate(key=>localStorage.removeItem(key),key);await page.reload();
 await page.locator('#impact-add').click();await page.locator('#impact-name').fill('Stale edit');await page.locator('#impact-details').fill('Unsaved text');
 await page.evaluate(key=>localStorage.setItem(key,JSON.stringify([{id:'other',category:'goals',title:'Other tab',status:'Planned',date:'',details:'Keep this',source:''}])),key);
 await page.locator('#impact-form').getByRole('button',{name:'Save update'}).click();
 await page.getByText(/another tab may have changed/).waitFor();
 assert.match(await page.locator('#impact-form-error').innerText(),/another tab/);
 assert.equal(await page.locator('#impact-details').inputValue(),'Unsaved text');
 assert.equal((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key))[0].id,'other');
 assert.deepEqual(errors,[]);
 console.log('PASS: Company Impact navigation, legacy updates, milestones and counts, project progress, environmental chart totals, sustainability targets, gallery upload/edit/replace/delete, exports, persistence, responsive themes, CRM isolation, corrupt storage, and stale-tab protection.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();if(server)server.close();});
