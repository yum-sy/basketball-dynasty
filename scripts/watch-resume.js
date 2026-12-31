// Reload and coach a partially viewed clutch possession through the public UI.
import assert from "node:assert/strict";
import {chromium} from "@playwright/test";
import {createServer} from "vite";

const server=await createServer({server:{host:"127.0.0.1",port:0},logLevel:"error"});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const context=await browser.newContext({viewport:{width:900,height:740}});
  const page=await context.newPage();
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator(".hero").waitFor();
  const prior=await page.evaluate(async()=>{
    const {createGame,command}=await import("/src/game.js");
    const {save}=await import("/src/storage.js");
    let s=command((await import("/tests/fixtures/match-roster.js")).signStartingFive(createGame("career","BOS",77)),"startMatch");
    while(s.match.quarter<3 || s.match.clock>29)s=command(s,"step");
    await save(s);localStorage.setItem("bd-watch-mode","CLUTCH");
    return s.match.events.length;
  });
  const board=page.locator(".live-match");
  const play=page.locator('[data-act="play"]');
  await page.goto(server.resolvedUrls.local[0]+"#career/match");
  await page.reload();
  await board.waitFor();
  await page.click("[data-act=focusCourt]");
  await play.click();
  await page.waitForFunction(()=>Number(document.querySelector(".live-match")?.dataset.watchProgress)>.10);
  await play.click();
  const frozen=await board.getAttribute("data-watch-clock");
  const cursor=await board.getAttribute("data-watch-event");
  await page.reload();
  await board.waitFor();
  assert.equal(await board.getAttribute("data-watch-clock"),frozen);
  assert.equal(await board.getAttribute("data-watch-event"),cursor);
  assert.match(await play.innerText(),/관전/);
  // A paused coach may inspect multiple sheets without resolving a shot.
  const frozenView=()=>board.evaluate(el=>[el.dataset.watchEvent,el.dataset.watchProgress,
    el.dataset.watchClock,el.querySelector(".score").innerText,el.querySelector(".call").innerText]);
  const pausedView=await frozenView();
  for(const sheet of ["matchStats","matchPlayers","matchCoaching","watchOptions"]){
    await page.click('[data-act="'+sheet+'"]');
    await page.click(".dialoghead button");
    assert.deepEqual(await frozenView(),pausedView,sheet+" must leave the same frame paused");
    const savedCount=await page.evaluate(async()=>(await (await import("/src/storage.js")).load("career")).match.events.length);
    assert.equal(savedCount,prior,"read-only sheets must not commit a possession");
  }
  for(const mode of ["FAST","CLUTCH"]){
    await page.click('[data-act="watchOptions"]');
    await page.click('[data-act="watchMode"][data-mode="'+mode+'"]');
    assert.deepEqual(await frozenView(),pausedView,"Changing camera edit keeps this play paused");
  }
  // Another tab may have a session cursor for a previous match.
  const reopened=await page.context().newPage();
  await reopened.addInitScript(()=>sessionStorage.setItem("bd-watch-career",JSON.stringify({key:"old-match",index:0})));
  await reopened.goto(page.url());
  const resumed=reopened.locator(".live-match");
  await resumed.waitFor();
  assert.equal(await resumed.getAttribute("data-watch-event"),cursor,"use the matching persistent bookmark");
  assert.equal(await resumed.getAttribute("data-watch-clock"),frozen);
  await reopened.close();
  const counts=async ([offense,expected])=>{
    const s=await (await import("/src/storage.js")).load("career");
    return s.tactics.offense===offense && s.match.events.length===expected;
  };
  await page.selectOption("#quickOffense","Five Out");
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("bd-resume-career"))?.pending?.tactics?.offense==="Five Out");
  assert.deepEqual(await frozenView(),pausedView,"A queued change must not resolve the current shot");
  await page.reload();await board.waitFor();
  assert.equal(await page.inputValue("#quickOffense"),"Five Out");
  assert.deepEqual(await frozenView(),pausedView);
  assert.match(await play.innerText(),/관전/,"Explicit pause must stay paused after the change");
  await page.click('[data-act="step"]');
  await page.waitForFunction(counts,["Five Out",prior+1]);
  await page.click('[data-act="watchOptions"]');
  await page.click('[data-act="watchMode"][data-mode="FAST"]');
  if(await page.locator("#modal").evaluate(el=>el.open)) await page.click(".dialoghead button");
  await play.click();
  await page.locator("#quickOffense").click();
  await page.keyboard.press("Escape");
  await page.waitForFunction(()=>document.querySelector('[data-act="play"]').innerText.includes("일시정지"));
  for(const [selector,key,value,side] of [
    ["#quickOffense","offense","Post Up",0],["#quickDefense","defense","2-3 Zone",1]
  ]){
    await page.locator(selector).focus();
    const frozenIndex=Number(await board.getAttribute("data-watch-event"));
    const expected=await page.evaluate(async({key,value,side,frozenIndex})=>{
      const {command}=await import("/src/game.js");
      let s=await (await import("/src/storage.js")).load("career");
      const count=frozenIndex-s.match.events.length;
      if(count>0)s=command(s,"step",{count});
      s=command(s,"tactics",{[key]:value});
      do {s=command(s,"step");} while(s.match.last.side!==side);
      return s.match.events.length;
    },{key,value,side,frozenIndex});
    const option=page.locator(selector+' option[value="'+value+'"]');
    await page.locator(selector).click();
    if(await page.locator(".choicePicker[open]").count()){
      await page.locator(".choicePicker").getByRole("option",{name:await option.textContent(),exact:true}).click();
    }else{
      await option.click();
    }
    await page.waitForFunction(({expected,side})=>{
      const view=document.querySelector(".live-match")?.dataset;
      return Number(view?.watchEvent)===expected && view.watchSide===String(side) &&
        view.watchDetailed==="true" && view.watchMode==="FAST" &&
        document.querySelector('[data-act="play"]').innerText.includes("일시정지");
    },{expected,side});
  }
  await page.click('[data-act="benchCall"]');
  await page.click('[data-act="callSide"][data-side="0"]');
  await page.click('[data-act="callPlay"][data-tactic="Run and Gun"]');
  await page.locator(".court-instruction").getByText("이번 공격").waitFor();
  await page.locator(".instruction-receipt").filter({hasText:"런 앤 건"}).waitFor();
  const status=await page.evaluate(async()=>{
    const s=await (await import("/src/storage.js")).load("career");
    const called=s.match.events.findLast(event=>event.court?.playCall==="Run and Gun");
    return {regular:s.tactics.offense,actual:called.court.offense,side:called.side,pending:s.match.playCalls[0]};
  });
  assert.deepEqual(status,{regular:"Post Up",actual:"Run and Gun",side:0,pending:null});
  assert.deepEqual(errors,[]);
  console.log("Paused clock and cursor survive reload. Live offense and defense changes resume into their first full possession, while explicit pauses stay paused.");
}finally{await browser?.close();await server.close();}
