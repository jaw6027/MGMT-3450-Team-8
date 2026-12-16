// Run: node tests/campaigns.cjs. PORTABLE_HTML can point at a standalone export.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');
let browser, server;
(async () => {
  const root = path.join(__dirname, '..');
  server = http.createServer(async (req,res) => {
    const file = req.url.split(/[?#]/)[0];
    if (!['/','/index.html','/style.css','/app.js','/company-impact.js','/campaigns.js','/impact-showcase.webp'].includes(file)) {res.writeHead(404).end();return;}
    res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.webp')?'image/webp':'text/html');
    res.end(await fs.readFile(process.env.PORTABLE_HTML && (file==='/' || file==='/index.html') ? process.env.PORTABLE_HTML : path.join(root,file==='/'?'index.html':file.slice(1))));
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[]; page.on('pageerror',e => errors.push(e.message));
  await page.goto(url);
  const before = await page.evaluate(() => ({...localStorage}));
  await page.getByRole('link',{name:/Campaigns/}).click();
  assert.equal(await page.locator('[data-page]:visible').getAttribute('id'),'campaigns');
  assert.equal(await page.title(),'Campaigns • Polymer Prospect');
  assert(await page.locator('#campaign-empty').isVisible());
  await page.locator('#campaign-add').click();
  const name = '<img src=x onerror=alert(1)> Outreach';
  await page.locator('#campaign-name').fill(name);
  await page.locator('#campaign-channel').selectOption('LinkedIn');
  await page.locator('#campaign-industry').selectOption('Packaging');
  await page.locator('#campaign-goal').fill('Introduce <recycled> materials to packaging companies');
  await page.locator('#campaign-targetLeads').fill('20');
  await page.locator('#campaign-status').selectOption('Active');
  await page.locator('#campaign-budget').fill('125.50');
  await page.locator('#campaign-leads').fill('8');
  await page.locator('#campaign-start').fill('2026-12-15');
  await page.locator('#campaign-end').fill('2026-12-14');
  await page.locator('#campaign-form button[type=submit]').click();
  assert(await page.locator('#campaign-editor').isVisible(),'Reject reversed dates');
  await page.locator('#campaign-end').fill('2026-12-31');
  await page.locator('#campaign-notes').fill('Target packaging companies.');
  await page.locator('#campaign-form button[type=submit]').click();
  assert.equal(await page.locator('#campaign-rows tr').count(),1);
  assert.equal(await page.locator('#campaign-rows img').count(),0,'Campaign names render as text');
  assert.deepEqual(await page.locator('#campaign-stats strong').allTextContents(),['1','1','$125.50','8']);
  await page.reload();
  assert.equal(await page.locator('#campaign-rows tr').count(),1,'Campaign survives reload');
  await page.locator('#campaign-rows button').click();
  assert.equal(await page.locator('#campaign-notes').inputValue(),'Target packaging companies.');
  assert.equal(await page.locator('#campaign-channel').inputValue(),'LinkedIn');
  assert.equal(await page.locator('#campaign-industry').inputValue(),'Packaging');
  assert.equal(await page.locator('#campaign-goal').inputValue(),'Introduce <recycled> materials to packaging companies');
  assert.equal(await page.locator('#campaign-targetLeads').inputValue(),'20');
  assert.equal(await page.locator('#campaign-start').inputValue(),'2026-12-15');
  assert.equal(await page.locator('#campaign-end').inputValue(),'2026-12-31');
  assert((await page.locator('#campaign-rows').innerText()).includes('12 to go'));
  await page.locator('#campaign-industry').selectOption('Agriculture');
  await page.locator('#campaign-targetLeads').fill('8');
  await page.locator('#campaign-status').selectOption('Completed');
  await page.locator('#campaign-budget').fill('');
  await page.locator('#campaign-form button[type=submit]').click();
  assert.deepEqual(await page.locator('#campaign-stats strong').allTextContents(),['1','0','$0.00','8']);
  assert((await page.locator('#campaign-rows').innerText()).includes('Not estimated'));
  assert((await page.locator('#campaign-rows').innerText()).includes('Agriculture'));
  assert((await page.locator('#campaign-rows').innerText()).includes('Goal met'));
  const after = await page.evaluate(() => ({...localStorage}));
  delete after['polymer-prospect-campaigns-v1'];
  assert.deepEqual(after,before,'Campaign changes preserve CRM, theme, and impact storage');
  for (const width of [390,1440]) {
    await page.setViewportSize({width,height:900});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),'No page overflow');
  }
  await page.locator('#campaign-rows button').click();
  await page.evaluate(() => localStorage.setItem('polymer-prospect-campaigns-v1','[]'));
  await page.locator('#campaign-form button[type=submit]').click();
  assert((await page.locator('#campaign-error').innerText()).includes('another tab'),'Prevent stale writes');
  await page.reload();
  await page.locator('#campaign-add').click();
  await page.locator('#campaign-name').fill('Delete me');
  await page.locator('#campaign-form button[type=submit]').click();
  await page.locator('#campaign-rows button').click();
  page.once('dialog',dialog => dialog.accept());
  await page.locator('#campaign-delete').click();
  assert.equal(await page.locator('#campaign-rows tr').count(),0);
  assert.equal(await page.locator('#campaign-comparison-cards article').count(),0);
  // Original campaigns remain readable without the newly introduced fields.
  const legacy = JSON.stringify([{id:'legacy',name:'Existing campaign',channel:'Email',status:'Planned',start:'',end:'',budget:'',leads:'0',notes:'Keep these notes'}]);
  await page.evaluate(value => localStorage.setItem('polymer-prospect-campaigns-v1',value),legacy);
  await page.reload();
  assert.equal(await page.evaluate(() => localStorage.getItem('polymer-prospect-campaigns-v1')),legacy,'Reading does not rewrite legacy data');
  await page.locator('#campaign-rows button').click();
  assert.equal(await page.locator('#campaign-notes').inputValue(),'Keep these notes');
  assert.equal(await page.locator('#campaign-industry').inputValue(),'');
  assert.equal(await page.locator('#campaign-goal').inputValue(),'');
  await page.locator('#campaign-industry').selectOption('Recycling');
  await page.locator('#campaign-goal').fill('Find new recycling partners');
  await page.locator('#campaign-targetLeads').fill('0');
  await page.locator('#campaign-form button[type=submit]').click();
  await page.reload();
  assert((await page.locator('#campaign-rows').innerText()).includes('Recycling'));
  assert((await page.locator('#campaign-rows').innerText()).includes('Goal met'));
  // Compare several campaigns with different results, missing goals, and zero targets.
  await page.evaluate(() => {
    const key = 'polymer-prospect-campaigns-v1';
    const base = JSON.parse(localStorage.getItem(key))[0];
    localStorage.setItem(key,JSON.stringify([
      {...base,id:'compare-a',name:'Email <campaign>',leads:'12',targetLeads:'10',budget:'100',status:'Active'},
      {...base,id:'compare-b',name:'Trade show campaign',leads:'5',targetLeads:'',budget:'',channel:'Trade show'},
      {...base,id:'compare-c',name:'Website campaign',leads:'0',targetLeads:'0',budget:'0',channel:'Website'}
    ]));
  });
  await page.reload();
  const cards = page.locator('#campaign-comparison-cards article');
  assert.equal(await cards.count(),3);
  assert((await page.locator('#campaign-comparison-summary').innerText()).includes('3 of 3 campaigns selected · 17 reported leads · $100.00 planned budget (2 of 3 provided)'));
  assert((await cards.nth(0).innerText()).includes('120% of lead goal'));
  assert((await cards.nth(1).innerText()).includes('No lead goal set'));
  assert((await cards.nth(2).innerText()).includes('Goal met (target: 0 leads)'));
  assert.equal(await cards.locator('img').count(),0,'Comparison names render as text');
  const bars = await cards.locator('.campaign-lead-track span').evaluateAll(nodes => nodes.map(n=>parseFloat(n.style.width)));
  assert.equal(bars[0],100); assert(Math.abs(bars[1]-100*5/12)<0.01); assert.equal(bars[2],0);
  await page.locator('#campaign-clear-selection').click();
  assert.equal(await cards.count(),0);
  assert((await page.locator('#campaign-comparison-summary').innerText()).includes('Select at least one'));
  await page.locator('[data-compare-id="compare-b"]').check();
  assert.equal(await cards.count(),1);
  assert((await page.locator('#campaign-comparison-summary').innerText()).includes('1 of 3 campaigns selected · 5 reported leads · $0.00 planned budget (0 of 1 provided)'));
  await page.locator('#campaign-select-all').click();
  assert.equal(await cards.count(),3);
  await page.locator('#campaign-rows button').first().click();
  await page.locator('#campaign-leads').fill('20');
  await page.locator('#campaign-form button[type=submit]').click();
  assert((await cards.first().innerText()).includes('200% of lead goal'),'Comparison updates after edits');
  assert((await page.locator('#campaign-comparison-summary').innerText()).includes('25 reported leads'));
  for (const width of [390,1440]) {
    await page.setViewportSize({width,height:900});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),'Comparison stays within viewport');
  }
  await page.locator('#campaign-clear-selection').click();
  await page.reload();
  assert.equal(await cards.count(),3,'Reload compares all campaigns again');
  await page.evaluate(() => localStorage.setItem('polymer-prospect-campaigns-v1','{broken'));
  await page.reload();
  assert(await page.locator('#campaign-add').isDisabled());
  assert.equal(await page.evaluate(() => localStorage.getItem('polymer-prospect-campaigns-v1')),'{broken');
  assert.deepEqual(errors,[]);
  console.log('PASS: Campaign navigation, create/edit/delete, dates, channels, industries, goals, legacy migration, totals, reload, escaping, storage isolation, stale writes, corrupt storage, multi-campaign comparison, selection, goal progress, shared-scale bars, and responsive layout.');
})().catch(e => {console.error(e);process.exitCode=1;}).finally(async () => {await browser?.close();server?.close();});
