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
    let s=createGame("career","BOS",109);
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
  assert.deepEqual(await page.locator("#watch option").evaluateAll(els=>els.map(el=>el.value)),["FAST","SMART","CLUTCH"]);
  await page.selectOption("#watch","CLUTCH");
  if(await page.locator("#modal").evaluate(el=>el.open)) await page.locator(".dialoghead button").click();
  await page.evaluate(()=>{
    window.seenEvents=new Set();
    const sample=()=>{
      const board=document.querySelector(".live-match");
      if(board?.dataset.watchMode==="CLUTCH" && board.dataset.watchDetailed==="true" && Number(board.dataset.watchEvent)>0)
        window.seenEvents.add(Number(board.dataset.watchEvent));
    };
    new MutationObserver(sample).observe(document.querySelector("main"),{subtree:true,attributes:true,childList:true});
  });
  await page.clock.install();
  await page.locator('[data-act="play"]').click();
  // Advance the display clock in small increments so the test exercises each actual playback event.
  let finished=false;
  for(let n=0;n<1500;n++){
    await page.clock.fastForward(400);
    if(n%10===0 && await page.locator('[data-act="finalStats"]').count()) {finished=true;break;}
  }
  assert(finished,"The final horn should return to the result screen.");
  const shown=await page.evaluate(()=>[...window.seenEvents]);
  assert.deepEqual(shown.filter(i=>expected.indices.includes(i)),expected.indices,"Closing plays should be displayed in order across all five periods");
  const score=await page.evaluate(async()=>(await (await import("/src/storage.js")).load("career")).lastMatch.score);
  assert.deepEqual(score,expected.finish);
  console.log("Regulation and overtime closing possessions verified:",expected.indices.length,"Final score:",score.join("–"));
} finally {
  await browser?.close();
  await server.close();
}
