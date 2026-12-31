import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0}});
await server.listen();
const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
try{
 const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(4000);
 const base=server.resolvedUrls.local[0];
 const snap=async name=>{
   await page.waitForTimeout(150);
   if(process.env.BD_RUN_SHOTS)await page.screenshot({path:process.env.BD_RUN_SHOTS+'/'+name+'.png'});
 };
 await page.goto(base);
 await page.locator('.entryGate').waitFor();
 await page.evaluate(async()=>{
   const {createGame,command}=await import('/src/game.js');
   const {save,load}=await import('/src/storage.js');
   await load('legendary');await load('career');
   const {assemble}=await import('/src/league.js');
   const c=createGame('career','DEN',11);
   c.roster=assemble(c,c.team,c.season);
   c.roster[0].provenance='GENERATED';c.roster[0].name='Sam Park';
   c.records[c.roster[0].identityId]={games:154,pts:3900,ast:570,reb:890};
   c.phase='offseason';c.champion=c.team;
   c.hallOfFame=[{name:'Alex Reed',id:'demo',year:2037,careerLine:{games:302,pts:5620}}];
   await save(c);
   const {draftOptions}=await import('/src/run-plan.js');
   const {identityFit}=await import('/src/identity.js');
   const {identityPlan}=await import('/src/identity-plan.js');
   // Natural growth-policy clear from the 36700 tower-sample wave.
   let s=createGame('legendary','ORL',36721);
   for(let i=0;i<98;i++){
     const ids=draftOptions(s);
     if(ids.length){
       const id=s.identity?.id??ids.sort((a,b)=>identityFit(s,b)-identityFit(s,a))[0];
       s=command(s,'chooseIdentity',{id});
       const plan=identityPlan(s,id);
       if(plan?.after>plan?.before)s=plan.next;
     }
     if(s.towerEntry&&!s.towerEntry.seen)s=command(s,'enterTower');
     if(s.floor===15)break;
     s=command(s,'skip');
     if(s.phase==='ended')throw Error('Final fixture no longer reaches floor 15');
     s=command(s,'reward',{choice:['teamPractice','prospectCamp','growth','tactics','recover','heal'].find(k=>s.reward.offers.includes(k))});
   }
   s=command(s,'step',{count:21});
   await save(s);
 });
 const go=async hash=>{await page.goto(base+'#'+hash);await page.reload();await page.locator('.club-strip').waitFor()};
 await go('legendary/match');await snap('arena15');
 await page.evaluate(async()=>{
   const {save,load}=await import('/src/storage.js');
   const {command}=await import('/src/game.js');
   const s=command(await load('legendary'),'skip');
   if(s.reason!=='clear')throw Error('Expected a completed climb');
   await save(s);
 });
 await go('legendary/home');
 await page.locator('[data-act=replayGame]').click();
 await page.locator('.filmCourt').waitFor();
 await snap('tower-reel');
 await page.keyboard.press('Escape');
 for(const lang of ['ko','en']){
   await page.emulateMedia({reducedMotion:lang==='ko'?'no-preference':'reduce'});
   await page.evaluate(lang=>localStorage.setItem('bd-language',lang),lang);
   await page.reload();await page.locator('.victoryShow').waitFor();
   for(const [width,height] of [[320,568],[360,640],[640,360],[1100,760]]){
     await page.setViewportSize({width,height});
     await snap('cup-'+lang+width);
     const layout=await page.evaluate(()=>{
       const btn=document.querySelector('.victoryShow').getBoundingClientRect();
       const score=document.querySelector('.resultBoard strong').getBoundingClientRect();
       const bottom=document.querySelector('.game-page').getBoundingClientRect().bottom;
       return [btn.bottom<=score.top+1||btn.left>=score.right-1,document.querySelector('.rewardCard:last-child').getBoundingClientRect().bottom-bottom];
     });
     console.log(lang,width,layout);
     assert(layout[0]&&layout[1]<=1);
   }
   await page.locator('.victoryShow').click();
   const cup=page.locator('#dialogbody .victoryShow canvas');
   await cup.waitFor();
   const before=await cup.evaluate(c=>c.toDataURL());
   await page.waitForTimeout(450);
   assert.equal(await cup.evaluate(c=>c.toDataURL())===before,lang==='en');
   await page.keyboard.press('Escape');
 }
 await page.setViewportSize({width:360,height:640});
 await go('career/home');await page.locator('.victoryShow').waitFor();await snap('league-title');
 await page.locator('[data-act=contractReview]').waitFor();
 await go('career/records');await page.locator('.hallTiles').waitFor();await snap('hall');
 assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close()}
