const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const os=require('node:os');
const url=process.env.TRAINER_URL||'http://127.0.0.1:8173/';
const key='time-control:profile';
const errors=[];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const {bank}=await import('../js/questions.js');
 const {begin,defaults}=await import('../js/engine.js');
 const get=id=>bank.find(x=>x.id===id);
 try{
 const page=await browser.newPage({reducedMotion:'reduce'});
 page.setDefaultTimeout(4000);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 const action=name=>page.locator('[data-action="'+name+'"]').first().click();
 const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const checkChannel=async()=>{
   const link=page.getByRole('link',{name:/@cherryladyenglish on Telegram/});
   assert.equal(await link.getAttribute('href'),'https://t.me/cherryladyenglish');
   assert.equal(await link.getAttribute('target'),'_blank');
   assert.ok(await link.isVisible());
   assert.ok(await link.evaluate(el=>{
     const r=el.getBoundingClientRect();
     return r.left>=0 && r.right<=innerWidth && r.height>=44 &&
       [...el.parentElement.children].every(other=>{
         const b=other.getBoundingClientRect();
         return other===el || b.right<=r.left || b.left>=r.right || b.bottom<=r.top || b.top>=r.bottom;
       });
   }));
 };
 const shot=async label=>{if(process.env.TRAINER_SHOTS)await page.screenshot({path:path.join(os.tmpdir(),'time-'+label+'.png'),fullPage:true})};
 const checkWidth=async label=>{
   const layout=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,...[...document.querySelectorAll('dialog[open],.exercise,.summary,.option,.insight,.progress,.mode,.modal-head')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.className)]);
   assert.ok(layout[0]<=layout[1]&&layout.length===2,label+' '+layout);
 };
 const prepare=async id=>{
   const s=begin(bank,{...defaults,count:1},'Mixed practice',[get(id)]);
   await page.evaluate(([key,session])=>localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),session})),[key,s]);
   await page.reload();
 };
 const respond=async (q,correct=true)=>{
   if(q.options.length) {
     const id=correct?q.correctOptionIds[0]:q.options.find(x=>!q.correctOptionIds.includes(x.id)).id;
     await page.locator('#answer input[value="'+id+'"]').check();
   }else await page.locator('#entry').fill(correct?q.fullSentence:'I need a hint.');
   await page.locator('#answer [type=submit]').click();
 };
 await page.goto(url);
 for(const [width,height] of [[1440,900],[768,1024],[390,844],[360,800]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>localStorage.clear()); await page.reload();
   await page.waitForSelector('h1');
   await checkWidth('home');
   await checkChannel();
   await shot('screen-'+width);
   await action('era');await checkWidth('guide');await page.keyboard.press('Escape');
   await action('teacher');await checkWidth('teacher');await shot('teacher-'+width);
   await action('custom');await checkWidth('custom');await action('close');
   await action('focus');await action('pair');
   assert.equal(await page.locator('[name=tenses]:checked').count(),2);
   await page.locator('[name=count][value="10"]').check();
   await page.locator('#config [type=submit]').click();
   assert.equal((await state()).session.primary.length,10);
   assert.ok((await state()).session.primary.every(id=>['pc','ps'].includes(id.split('-')[0])));
   for(const id of ['ps-001','pc-003','fs-011','gt-006','pa-020','pp-036']) {
     await prepare(id);
     assert.equal(await page.locator('.insight,.signal').count(),0);
     assert.ok(await page.locator('#answer [type=submit]').isDisabled());
     await checkWidth('training '+id);
     await checkChannel();
     if(id==='ps-001')await shot('choice-'+width);
     if(id==='pa-020')await shot('dialogue-'+width);
     await respond(get(id),id==='pc-003'||id==='pa-020');
     assert.equal(await page.locator('.insight').count(),1);
     assert.equal(await page.locator('.signal').count(),1);
     assert.ok((await page.locator('.insight').textContent()).includes(get(id).explanationRu));
     await checkWidth('insight '+id);
     if(id==='fs-011')await shot('insight-'+width);
     if(id==='pp-036'){
       await page.reload();assert.equal(await page.locator('.insight').count(),1);
       await action('continue');await page.locator('summary').click();
       await checkWidth('profile');await checkChannel();await shot('profile-'+width);
     }
   }
   console.log(width,'layout, six topics and five formats OK');
 }
 await page.setViewportSize({width:1280,height:800});
 await page.evaluate(()=>localStorage.clear());await page.reload();
 await action('review');assert.match(await page.locator('dialog').textContent(),/Пока нет/);await action('close');
 await action('start');
 let s=(await state()).session;
 assert.equal(s.primary.length,20);
 let step=0;
 while(!s.done) {
   const q=get(s.active.id);
   await respond(q,step!==0);
   if(step===0) {
     await page.reload();
     const feedback=await page.locator('.insight').textContent();
     await page.waitForTimeout(600);
     assert.equal(await page.locator('.insight').textContent(),feedback);
     assert.equal((await state()).session.history.length,1);
   }
   await action('continue');s=(await state()).session;step++;
   assert.ok(step<24);
 }
 assert.equal(step,21);
 assert.match(await page.locator('.numbers').textContent(),/95%/);
 assert.equal((await state()).mistakes.length,0);
 await action('review-last');assert.equal((await state()).session.primary.length,1);
 await action('home');await action('teacher');
 for(const checkbox of await page.locator('[name=tenses]').all())await checkbox.uncheck();
 assert.ok(await page.locator('#config [type=submit]').isDisabled());
 await page.locator('[name=tenses][value=past-simple]').check();
 for(const checkbox of await page.locator('[name=types]:not([value=choice])').all())await checkbox.uncheck();
 await page.locator('[name=repeat]').uncheck();
 await page.locator('[name=level][value=B1]').check();
 assert.ok(await page.locator('#config [type=submit]').isDisabled());
 await action('short');
 s=(await state()).session;
 assert.equal(s.primary.length,3); assert.ok(!s.settings.repeat);
 await action('home');await page.reload();await action('home');await action('teacher');
 assert.equal(await page.locator('[name=tenses]:checked').count(),1);
 await action('custom');
 await page.locator('[name=tense]').selectOption('past-simple');
 await page.locator('#custom [name=difficulty]').selectOption('B1');
 await page.locator('[name=context]').fill('Last Tuesday.');
 await page.locator('[name=prompt]').fill('I ___ home yesterday.');
 for(const [i,value] of ['go','went','gone','goes'].entries()) {
   await page.locator('[name=opt]').nth(i).fill(value);
   await page.locator('[name=notes]').nth(i).fill('Проверка комментария '+i+' '+('Пример длинного пояснения. '.repeat(21)));
 }
 await page.locator('[name=key]').nth(1).check();
 await page.locator('#custom [type=submit]').click();
 assert.equal((await state()).custom.length,1);
 await action('short');
 s=(await state()).session;
 assert.ok(s.primary.some(id=>id.startsWith('custom')));
 for(let i=0;i<4;i++){
   const q=get(s.active.id)??(await state()).custom[0];
   if(q.custom) {
     await page.locator('#answer input[value=c]').check();
     await page.keyboard.press('Enter');
     assert.match(await page.locator('.insight').textContent(),/комментария 2/);
     await page.setViewportSize({width:360,height:800});await checkWidth('teacher feedback');
   }else await respond(q);
   await page.keyboard.press('Enter');
   s=(await state()).session;
 }
 assert.equal(s.done,true);
 await action('weak');assert.equal((await state()).session.mode,'Weak areas');
 await action('settings');await action('reset');await action('erase');
 assert.equal((await state()).custom.length,0);
 assert.equal((await state()).session,null);
 await prepare('pa-018');
 await page.locator('#entry').fill('Did he fly to Warsaw last month?');await page.reload();
 assert.match(await page.locator('#entry').inputValue(),/Warsaw/);
 await page.locator('#entry').focus();await page.keyboard.press('Enter');
 assert.equal(await page.locator('.correct').count(),1);
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'continue');
 await page.keyboard.press('Enter');assert.equal(await page.locator('.summary').count(),1);
 console.log('Mixed session, delayed retries, review, teacher settings, custom task, keyboard, reset OK');
 await page.goto(pathToFileURL(path.resolve('Time Control.html')).href);
 await checkChannel();
 await action('start');await page.waitForSelector('.exercise');
 await page.reload();await page.waitForSelector('.exercise');
 console.log('Standalone file OK');
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get:()=>{throw Error('disabled')}}));
 await page.goto(url);await action('start');assert.ok(await page.locator('#notice').isVisible());
 assert.deepEqual(errors,[]);
 console.log('Blocked storage OK. No browser errors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
