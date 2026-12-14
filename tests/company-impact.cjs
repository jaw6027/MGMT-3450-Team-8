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
 assert.equal(await page.locator('.impact-empty').count(),5);
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),null);
 await page.locator('#impact-add').click();
 await page.locator('#impact-category').selectOption('environment');
 await page.locator('#impact-name').fill('<img src=x onerror=alert(1)>');
 await page.locator('#impact-details').fill('Test-only measurement: 12 kg\nPeriod: November 2026.');
 await page.locator('#impact-source').fill('Test measurement log');
 await page.locator('#impact-date').fill('2026-11-30');
 await page.locator('#impact-form').getByRole('button',{name:'Save update'}).click();
 assert.equal(await page.locator('.impact-list img').count(),0);
 assert.match(await page.locator('#impact-summary').innerText(),/1 update · 0 completed/);
 await page.reload();await page.locator('#impact').waitFor({state:'visible'});
 assert.match(await page.locator('.impact-detail').innerText(),/12 kg/);
 await page.locator('[data-impact-edit]').click();
 await page.locator('#impact-name').fill('Test project');
 await page.locator('#impact-category').selectOption('projects');
 await page.locator('#impact-status').selectOption('Completed');
 await page.locator('#impact-form').getByRole('button',{name:'Save update'}).click();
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
 assert.equal(await page.locator('.impact-empty').count(),5);
 await page.getByRole('link',{name:/Business leads/}).click();await page.locator('#customers').waitFor({state:'visible'});
 assert.equal(await page.locator('#rows tr').count(),20);
 await page.getByRole('link',{name:/Customer relationships/}).click();await page.locator('#relationships').waitFor({state:'visible'});
 assert.equal(await page.locator('#relationship-rows tr').count(),20);
 const after=await page.evaluate(()=>({...localStorage}));
 for(const [name,value] of Object.entries(before))if(name!=='polymer-prospect-theme-v1')assert.equal(after[name],value,`Preserve ${name}`);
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
 assert.match(await page.locator('#impact-form-error').innerText(),/another tab/);
 assert.equal(await page.locator('#impact-details').inputValue(),'Unsaved text');
 assert.equal((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key))[0].id,'other');
 assert.deepEqual(errors,[]);
 console.log('PASS: navigation, empty states, add/edit/delete/reload, escaping, export, responsive light/dark layouts, CRM preservation, corrupt storage, and stale-tab protection.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();if(server)server.close();});
