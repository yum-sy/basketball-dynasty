// Reproduce a seeded regulation tie and verify every quarter-ending stretch via the public game controls.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0}});
let browser;
try {
  await server.listen();
  browser = await chromium.launch(process.env.CHROME_BIN ? {executablePath:process.env.CHROME_BIN} : {});
  const page = await browser.newPage({viewport:{width:360,height:640}});
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator(".hero").waitFor();
  const expected = await page.evaluate(async()=>{
    const {createGame,command}=await import("/src/game.js");
    const {assemble}=await import("/src/league.js");
    const {save}=await import("/src/storage.js");
    let s=createGame("career","BOS",9);
    s.roster=assemble(s,s.team,s.season);
    s=command(s,"startMatch");
    while(s.match.clock>95) s=command(s,"step");
    await save(s);
    const result=command(s,"skip").lastMatch;
    const limits=new Map();
    for(const e of result.events){
      const start=e.quarter<=3?60:120;
      if(e.clock>start || limits.has(e.quarter))continue;
      const score=[...e.score];
      if(e.clock<start)score[e.side]-=e.points;
      limits.set(e.quarter,Math.abs(score[0]-score[1])<=10?start:start/2);
    }
    return {
      makes:result.events.flatMap((e,i)=>e.type==="make" ? [i+1] : []),
      finish:result.score,
      periods:result.quarter,
      indices:result.events.flatMap((e,i)=>e.clock<=limits.get(e.quarter) ? [i+1] : [])
    };
  });
  assert.equal(expected.periods,5);
  await page.goto(server.resolvedUrls.local[0]+"#career/match");
  await page.reload();
  await page.locator(".live-match").waitFor();
  await page.locator('[data-act="watchOptions"]').click();
  assert.deepEqual(await page.locator('[data-act="watchMode"]').evaluateAll(els=>els.map(el=>el.dataset.mode)),["FAST","SMART","CLUTCH"]);
  await page.click('[data-act="watchMode"][data-mode="CLUTCH"]');
  if(await page.locator("#modal").evaluate(el=>el.open)) await page.locator(".dialoghead button").click();
  await page.evaluate(makes=>{
    window.settledClocks=[];
    window.seenEvents=new Set();
    const sample=()=>{
      const board=document.querySelector(".live-match");
      if(board?.dataset.watchMode==="CLUTCH" && board.dataset.watchDetailed==="true" && Number(board.dataset.watchEvent)>0)
        window.seenEvents.add(Number(board.dataset.watchEvent));
      if(board?.dataset.watchDetailed==="true" && Number(board.dataset.watchProgress)>.91 &&
          makes.includes(Number(board.dataset.watchEvent))){
        const clock=board.querySelector("[data-shot-clock]");
        if(clock)window.settledClocks.push(clock.textContent);
      }
    };
    new MutationObserver(sample).observe(document.querySelector("main"),{subtree:true,attributes:true,childList:true});
  },expected.makes);
  await page.clock.install();
  await page.locator('[data-act="play"]').click();
  // Advance the display clock in small increments so the test exercises each actual playback event.
  let finished=false;
  for(let n=0;n<1500;n++){
    await page.clock.fastForward(400);
    if(n%10===0 && await page.locator('[data-act="finalStats"]').count()) {finished=true;break;}
  }
  assert(finished,"The final horn should return to the result screen.");
  assert.deepEqual(await page.evaluate(()=>[...new Set(window.settledClocks)]),["—"],"No live shot clock after a basket");
  const shown=await page.evaluate(()=>[...window.seenEvents]);
  assert.deepEqual(shown.filter(i=>expected.indices.includes(i)),expected.indices,"Closing plays should be displayed in order across all five periods");
  const score=await page.evaluate(async()=>(await (await import("/src/storage.js")).load("career")).lastMatch.score);
  assert.deepEqual(score,expected.finish);
  // A one-possession final minute opens the optional board before the next unplayed action.
  const bench = await browser.newPage({viewport:{width:320,height:568}});
  await bench.goto(server.resolvedUrls.local[0]);
  await bench.locator(".hero").waitFor();
  const before = await bench.evaluate(async()=>{
    const {createGame,command}=await import("/src/game.js");
    let state=command(createGame("legendary","ATL",15),"startMatch");
    while(state.match.quarter<4 || state.match.clock>60) state=command(state,"step");
    if(Math.abs(state.match.score[1]-state.match.score[0])>3) throw Error("Expected close game");
    await (await import("/src/storage.js")).save(state);
    return {count:state.match.events.length, timeouts:state.match.timeouts[0]};
  });
  await bench.goto(server.resolvedUrls.local[0]+"#legendary/match");
  await bench.reload();
  await bench.click('[data-act="watchOptions"]');
  assert.equal(await bench.locator("#autoBench").isChecked(),false);
  await bench.locator("#autoBench").check();
  await bench.click('[data-act="watchMode"][data-mode="FAST"]');
  await bench.click('[data-act="play"]');
  await bench.locator('[data-act="resumeCourt"]').waitFor();
  const quick=bench.locator(".clutchChoice");
  assert.equal(await quick.locator("[data-act=callPlay]").count(),1);
  assert.equal(await quick.locator(".callGoal").count(),0);
  assert(await quick.locator("button").evaluateAll(buttons=>buttons.length===3 && buttons.every(button=>{
    const box=button.getBoundingClientRect();
    return box.top>=0 && box.bottom<=innerHeight && box.left>=0 && box.right<=innerWidth;
  })));
  await quick.locator("[data-act=callSide]").click();
  assert.equal(await bench.locator(".call-choices [data-act=callPlay]").count(),7);
  assert.equal(await bench.locator(".callGoal").count(),1);
  await bench.locator('[data-act=callSide][data-side="1"]').click();
  assert.equal(await bench.locator('.call-choices [data-act=callPlay][data-side="1"]').count(),7);
  assert.equal(await bench.locator('[data-act=resumeCourt]').count(),1);
  const paused=await bench.evaluate(async()=>{
    const {match}=await (await import("/src/storage.js")).load("legendary");
    return {count:match.events.length,timeouts:match.timeouts[0]};
  });
  assert.deepEqual(paused,before);
  await bench.reload();
  await bench.click('[data-act="play"]');
  await bench.waitForFunction(async count=>{
    const s=await (await import("/src/storage.js")).load("legendary");
    return (s.match??s.lastMatch).events.length>count;
  },before.count);
  assert.equal(await bench.locator("#modal").evaluate(el=>el.open),false);
  await bench.close();
  console.log("Regulation and overtime closing possessions verified:",expected.indices.length,"Final score:",score.join("–"));
} finally {
  await browser?.close();
  await server.close();
}
