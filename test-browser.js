const { chromium }=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{let browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox']});let page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('file://'+path.join(__dirname,'index.html'));await page.locator('#readVout').waitFor();
for(const mode of ['hp','lp','cascade','bjt','opamp']){
 await page.locator('[data-mode='+mode+']').click();await page.locator('#sweep').click();
 assert.match(await page.locator('#rowCount').innerText(),/31 observations/);assert.match(await page.locator('#estimate').innerText(),/Interpolated cutoff/);
 await page.locator('#reference').click();assert.match(await page.locator('#refLabel').innerText(),/Saved/);
 await page.locator('#wave').selectOption('square');assert(await page.locator('#record').isDisabled());
 await page.locator('#wave').selectOption('triangle');assert(await page.locator('#record').isDisabled());
 await page.locator('#wave').selectOption('sine');await page.locator('#dc').click();await page.locator('#record').click();assert.match(await page.locator('#rowCount').innerText(),/32 observations/);
 await page.locator('#hideTheory').check();assert.match(await page.locator('#theoryResult').innerText(),/Reveal theory/);await page.locator('#hideTheory').uncheck();
 await page.locator('#freeze').click();assert.match(await page.locator('#scopeStatus').innerText(),/Frozen/);await page.locator('#freeze').click();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);assert.match(download.suggestedFilename(),/simulated_observations.csv/);
}
await page.locator('[data-mode=hp]').click();await page.locator('#sweep').click();await page.locator('#par-cap').fill('0.2');await page.locator('#par-cap').press('Tab');assert.match(await page.locator('#rowCount').innerText(),/0 observations/);
await page.screenshot({path:'/tmp/lf-desktop.png',fullPage:true});await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/tmp/lf-mobile.png',fullPage:true});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(errors,[]);console.log('Browser checks passed: all five modes, sweeps, reference, waveforms, DC, blind mode, freeze, CSV, component reset, mobile overflow.');await browser.close()})().catch(e=>{console.error(e);process.exit(1)})
