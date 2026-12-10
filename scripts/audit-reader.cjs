// Optional browser regression runner. Install Playwright, or point PLAYWRIGHT_MODULE
// to an existing installation. Start the site with npm start before running.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.STORYBOOK_URL||'http://127.0.0.1:4173/';
const output=process.env.AUDIT_OUTPUT||'/tmp/storybook-reader-audit';fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[],timings=[];const page=await browser.newPage({viewport:{width:1280,height:900}});
 page.on('pageerror',e=>errors.push(e.message));
 try{
  const t=Date.now();await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('#book-loading').waitFor({state:'hidden',timeout:30000});timings.push({action:'startup',ms:Date.now()-t});
  await page.click('#tutorial-no');await page.click('#page-jump-toggle');await page.click('[data-page="9"]');
  async function settled(index){await page.waitForFunction(i=>storybook.state.mode==='reader'&&storybook.state.page===i&&!storybook.state.transition&&storybook.scene.world.visible,index,{timeout:20000});assert.ok(await page.locator('#scene-fallback').isHidden());assert.equal(await page.evaluate(()=>storybook.scene.renderer.getContext().isContextLost()),false);}
  await settled(9);console.log('PASS cold jump directly from cover to last story');
  for(const i of [0,1,2,3,4,5,6,7,8,9,0,7,2,9,6,1]){
   await page.click('#page-jump-toggle');await page.click('[data-page="'+i+'"]');await settled(i);
   timings.push({action:'jump '+i,ms:await page.evaluate(()=>storybook.state.lastNavigationMs)});
   const structure=await page.evaluate(()=>{let cards=0;storybook.scene.world.traverse(o=>{if(o.userData.generatedPrint){if(o.geometry.type!=='ExtrudeGeometry'||o.geometry.parameters.options.depth<=0)throw Error('Flat printed card');cards++}});return cards});assert.ok(structure>5);
   await page.screenshot({path:output+'/spread-'+i+'.png'});console.log('PASS jump, thick printed cards',i);
  }
  await page.evaluate(()=>{document.querySelector('#next').click();document.querySelector('[data-page="8"]').click();document.querySelector('[data-page="3"]').click()});await settled(3);console.log('PASS queued latest page wins');
  await page.keyboard.press('ArrowRight');await settled(4);await page.keyboard.press('ArrowLeft');await settled(3);console.log('PASS keyboard after jumping');
  for(const viewport of [{width:390,height:844},{width:844,height:390}]){await page.setViewportSize(viewport);await page.waitForTimeout(300);await page.screenshot({path:output+'/'+viewport.width+'.png'});assert.equal(await page.locator('#book-stage').evaluate(e=>getComputedStyle(e).touchAction),'pan-y');}
  // A cold, delayed asset must not hold a newer selection hostage.
  const slow=await browser.newPage({reducedMotion:'reduce'});slow.on('pageerror',e=>errors.push(e.message));let release;const held=new Promise(r=>release=r);
  await slow.route('**/dou-window.webp',async r=>{await held;await r.continue()});await slow.goto(base,{waitUntil:'domcontentloaded'});await slow.locator('#book-loading').waitFor({state:'hidden',timeout:30000});await slow.click('#tutorial-no');await slow.click('#cover');await slow.waitForFunction(()=>storybook.state.mode==='reader'&&!storybook.state.transition);
  await slow.click('#page-jump-toggle');await slow.click('[data-page="2"]');await slow.locator('#navigation-status').waitFor({state:'visible'});await slow.click('#page-jump-toggle');await slow.click('[data-page="1"]');await slow.waitForFunction(()=>storybook.state.page===1&&!storybook.state.transition,{},{timeout:10000});release();await slow.unrouteAll({behavior:'wait'});console.log('PASS can leave a slow loading page without waiting for its asset');await slow.close();
  // A failed request must leave the old page usable, then recover without reload.
  const failed=await browser.newPage({reducedMotion:'reduce'});failed.on('pageerror',e=>errors.push(e.message));await failed.route('**/dou-window.webp',r=>r.abort());await failed.goto(base,{waitUntil:'domcontentloaded'});await failed.locator('#book-loading').waitFor({state:'hidden',timeout:30000});await failed.click('#tutorial-no');await failed.click('#cover');await failed.waitForFunction(()=>!storybook.state.transition&&storybook.state.mode==='reader');await failed.click('#page-jump-toggle');await failed.click('[data-page="2"]');await failed.locator('#navigation-retry').waitFor({state:'visible'});assert.equal(await failed.evaluate(()=>storybook.state.page),0);assert.equal(await failed.evaluate(()=>storybook.state.transition),false);await failed.unroute('**/dou-window.webp');await failed.click('#navigation-retry');await failed.waitForFunction(()=>storybook.state.page===2&&!storybook.state.transition&&storybook.scene.world.visible);assert.ok(await failed.locator('#navigation-status').isHidden());await failed.close();console.log('PASS failed jump and same-session retry');
  assert.deepEqual(errors,[]);fs.writeFileSync(output+'/timings.json',JSON.stringify(timings,null,2));console.log('PASS',JSON.stringify(timings));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
