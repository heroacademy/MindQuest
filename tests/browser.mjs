import assert from 'node:assert/strict';
import {chromium,webkit,devices} from 'playwright';
const url='http://127.0.0.1:8000/';
for(const [name,browserType,options] of [['desktop Chromium',chromium,{viewport:{width:1280,height:800}}],['mobile Chromium',chromium,devices['Pixel 7']],['iPhone WebKit',webkit,devices['iPhone 13']],['iPad WebKit',webkit,devices['iPad (gen 7)']]]){
 const browser=await browserType.launch();try{
 const ctx=await browser.newContext(options),page=await ctx.newPage();const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('data:'))external.push(new URL(r.url()).origin);});
 await page.goto(url);await page.locator('#worlds button').first().waitFor();
 assert.equal(await page.locator('#worlds button').count(),12);
 assert.equal(await page.locator('#pipart svg').count(),1);
 assert.equal(await page.locator('#heroart svg').count(),1);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' homepage overflow');
 await page.locator('#age').selectOption('0');await page.locator('#suit').selectOption('berry');await page.locator('#emblem').selectOption('diamond');
 await page.locator('#worlds button').nth(3).click();
 assert.equal(await page.locator('#activities article').count(),3);
 await page.locator('#activities .game').first().getByRole('button',{name:'Play / new round'}).click();
 await page.locator('#activities .game').first().getByRole('button',{name:'Ready',exact:true}).click();
 assert.equal(await page.locator('#activities .game').first().getByRole('button',{name:'Circle',exact:true}).count(),1);
 await page.locator('#activities').getByRole('button',{name:'I took part'}).first().click();
 assert.match(await page.locator('#progress').innerText(),/^1 of 252/);
 await page.locator('#bonus').click();assert.equal(await page.locator('#bonuslist article:visible').count(),6);
 assert.equal(await page.locator('#bonus').getAttribute('aria-expanded'),'true');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' session overflow');
 await page.evaluate(()=>window.print=()=>{window.__printed=true;});await page.locator('#print').click();assert.equal(await page.evaluate(()=>window.__printed),true);
 await page.locator('#close').click();assert.equal(await page.evaluate(()=>document.activeElement?.classList.contains('world')),true);
 await page.reload();await page.locator('#worlds button').first().waitFor();assert.equal(await page.locator('#age').inputValue(),'0');assert.equal(await page.locator('#suit').inputValue(),'berry');assert.match(await page.locator('#progress').innerText(),/^1 of 252/);
 if(name==='desktop Chromium'){await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await ctx.setOffline(true);await page.reload();await page.locator('#worlds button').first().waitFor();assert.equal(await page.locator('#worlds button').count(),12);await ctx.setOffline(false);}
 assert.deepEqual(errors,[],name+' JavaScript errors');assert.deepEqual(external,[],name+' unexpected external requests');
 console.log('PASS '+name);
 }finally{await browser.close();}
}
