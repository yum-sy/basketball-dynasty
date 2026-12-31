// CHROME_BIN selects a system Chromium. Run from the root with npm ci installed.
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0}});
let browser;
try {
  await server.listen();
  browser = await chromium.launch(process.env.CHROME_BIN ? {executablePath:process.env.CHROME_BIN} : {});
  const page = await browser.newPage({locale:"ko-KR",viewport:{width:1140,height:820}});
  const failures = new Map();
  const errors = [];
  const screened = [];
  page.on("pageerror", error => errors.push(error.message));
  const act = (action, attrs="") => page.locator(`[data-act="${action}"]${attrs}`).first().click();
  const close = () => page.locator(".dialoghead button").click();
  const settings = () => page.locator("#settings").click();
  async function audit(screen) {
    const leftovers = await page.evaluate(() => {
      const hangul = /[ㄱ-ㅎㅏ-ㅣ가-힣]/;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const found = new Set();
      let node;
      while ((node=walker.nextNode())) {
        if (node.parentElement.closest("script,style,noscript,dialog:not([open])")) continue;
        if (hangul.test(node.data)) found.add(node.data.trim());
      }
      for(const element of document.querySelectorAll("[aria-label],[title],[placeholder],[alt]")) {
        if(element.closest("dialog:not([open])"))continue;
        for(const key of ["aria-label","title","placeholder","alt"]) {
          const value=element.getAttribute(key);
          if(value && hangul.test(value))found.add(value);
        }
      }
      if(hangul.test(document.title))found.add(document.title);
      return [...found];
    });
    for(const text of leftovers) if(!failures.has(text)) failures.set(text,screen);
    screened.push(screen);
  }
  async function nav(screen) {
    await page.locator(`nav a[href$="/${screen}"]`).click();
    await page.locator(`nav a[aria-current][href$="/${screen}"]`).waitFor();
    await audit(screen);
  }
  async function language(value) {
    await page.locator(`[name="language"][value="${value}"]`).check();
    await page.waitForFunction(v => document.documentElement.lang === v,value);
  }
  const saved=mode=>page.evaluate(async key=>JSON.stringify(await (await import("/src/storage.js")).load(key)),mode);

  await page.goto(server.resolvedUrls.local[0]);
  await page.locator(".hero").waitFor();
  assert.equal(await page.locator("html").getAttribute("lang"),"ko");
  await page.locator(".entryGate").click();
  await page.locator('[data-act="finishStory"]').click();
  await settings();
  await language("en");
  assert.deepEqual(await page.locator(".language-switch label span").allTextContents(),["Korean","English"]);
  await audit("settings");
  await close();
  await act("title");
  await page.locator(".entryGate").waitFor();
  await audit("title");
  await page.reload();
  await page.locator(".hero").waitFor();
  await audit("reloaded title");
  for (const mode of ["career","legendary"]) {
    await page.locator(".entryGate").click();
    await page.locator('[data-act="finishStory"]').click();
    await act("choose",`[data-mode=${mode}]`);
    if(mode==="career"){
      assert.deepEqual(await page.locator("#difficulty option").evaluateAll(opts=>opts.map(o=>o.value)),["Easy","Normal","Hard","Legendary"]);
      await page.selectOption("#difficulty","Hard");
      assert.match(await page.locator("#difficultyNote").innerText(),/record/);
      await page.selectOption("#difficulty","Normal");
    }
    await audit("setup "+mode);
    await act("start");
    await page.locator("nav.tabs").waitFor();
    await audit(mode+" home");
    if(mode==="career"){
      await nav("gacha");
      await page.selectOption("#machine","enhanced");
      await audit("enhanced filters");
      await act("prob");
      await audit("odds");
      await page.selectOption("#probView","season");
      await audit("season odds");
      await close();
      await act("draw",'[data-count="10"]');
      await act("revealAll");
      await audit("ten capsules");
      for(let n=10;n>0;n--){
        const choices=page.locator('[data-act="sign"][data-choice="sign"]');
        if(await choices.count())await choices.first().click();
        else await act("sign",'[data-choice="pass"]');
        await page.waitForFunction(expected=>Number(document.querySelector(".recruitDesk")?.dataset.remaining ?? 0)===expected,n-1);
      }
      await nav("training");
      await page.selectOption("#category","shooting");
      const before=await saved(mode);
      await settings();
      await language("ko");
      assert.match(await page.locator("#dialogtitle").innerText(),/설정/);
      await language("en");
      await close();
      assert.equal(await page.locator("#category").inputValue(),"shooting");
      assert.equal(await saved(mode),before,"Language changes must preserve the career save");
    }
    await nav("roster");
    await act("player");
    await audit("player "+mode);
    await close();
    await act("archive");
    await audit("archive "+mode);
    await act("archivePlayer");
    await audit("archived player "+mode);
    await close();
    await nav("tactics");
    await act("rotationEdit");
    await audit("rotations "+mode);
    await close();
    if(mode==="career"){
      await nav("club");
      await act("coachEdit");
      await audit("coach");
      await close();
      await nav("achievements");
    }
    await nav("match");
    await act("openmatch");
    await audit("focus "+mode);
    await act("focusCourt");
    if(mode==="career") await act("step");
    else await page.locator(".score").waitFor();
    await audit("live "+mode);
    for (const action of ["matchStats", "matchPlayers", "watchOptions", "matchCoaching", "benchCall", "timeout"]) {
      await act(action);
      await audit(action+" "+mode);
      await close();
    }
    await act("skip");
    if(mode==="legendary") await page.locator(".resultDetails summary").click();
    await page.locator('[data-act="finalHighlights"]').waitFor();
    for (const action of ["finalHighlights","finalStats"]) {
      await act(action);
      await audit(action+" "+mode);
      await close();
    }
    await audit("final "+mode);
    await nav("records");
    await act("modes");
    await act("title");
  }
  // A finished season, a pinned player event and an injured reserve exercise
  // strings that do not appear in a fresh save.
  const fixture=await page.evaluate(async()=>{
    const {createGame,command}=await import("/src/game.js");
    const {save}=await import("/src/storage.js");
    const {freshHealth}=await import("/src/health.js");
    const {offerFor}=await import("/src/events.js");
    const {events}=await import("/data/events.js");
    const {players,profileName,seasonDetailsFor}=await import("/src/data.js");
    let s=createGame("career","BOS",890);
    for(let i=0;i<12;i++)s=command(s,"emergency");
    for(let i=0;i<29;i++)s=command(s,"skip");
    const player=s.roster.find(p=>p.pos==="PG");
    player.health={...freshHealth(player),kind:"minor",daysRemaining:3};
    player.injury=1;
    player.morale=40;
    s.event=offerFor(s,events.find(e=>e.kind==="role-PG-confidence"));
    await save(s);
    const archive=profileName==="historical"?players.find(p=>seasonDetailsFor(p.id)?.shooting?.avg_dist_fga!=null):null;
    return {id:player.id,archive:archive&&{id:archive.id,name:archive.name}};
  });
  await page.goto(server.resolvedUrls.local[0]+"#career/home");
  await page.reload();
  await page.locator("nav.tabs").waitFor();
  await audit("contextual offer");
  await act("event","[data-choice=pass]");
  await nav("records");
  await audit("season awards and history");
  await nav("roster");
  await act("player",'[data-id="'+fixture.id+'"]');
  await audit("minor injury");
  await act("releaseEdit");
  await audit("release contract");
  await close();
  if(fixture.archive){
    await act("archive");
    await page.locator("#archiveSearch").fill(fixture.archive.name);
    await act("archivePlayer",'[data-id="'+fixture.archive.id+'"]');
    await audit("historical measurements");
    await close();
  }
  // Start at the last two tower floors to cover all choices and inheritance.
  const tower=await page.evaluate(async()=>{
    const {createGame,command,rewardExchangeTargets}=await import("/src/game.js");
    const {save}=await import("/src/storage.js");
    for(let seed=1;seed<=100;seed++){
      let s=createGame("legendary","BOS",seed);
      s.games=82;s.phase="tower";s.floor=14;
      s=command(s,"skip");
      if(s.floor!==15 || s.phase!=="tower" || !s.reward)continue;
      const offer=command(s,"reward",{choice:"draw"});
      if(rewardExchangeTargets(offer,offer.pending[0]).length){await save(s);return true;}
    }
    return false;
  });
  assert(tower);
  await page.goto(server.resolvedUrls.local[0]+"#legendary/match");
  await page.reload();
  await page.locator('.rewardCard').first().waitFor();
  await audit("tower floor reward");
  const exchangeRecruit=async()=>{
    const action=page.locator('[data-act="chooseRecruitTarget"][data-choice="exchange"]');
    await action.waitFor();
    assert.equal(await page.locator('[data-choice="pass"]').count(),0);
    await action.click();
    const before=JSON.parse(await saved("legendary"));
    const learnerId=await page.locator(".recruitTarget select option").last().getAttribute("value");
    const target=before.roster.find(p=>p.id===learnerId);
    assert(target,"exchange fixture needs a player with room to develop");
    await page.locator(".recruitTarget select").selectOption(target.id);
    const expected=await page.evaluate(async id=>{
      const {exchangePreview}=await import("/src/game.js");
      const {load}=await import("/src/storage.js");
      const state=await load("legendary");
      return exchangePreview(state.pending[0],state.roster.find(p=>p.id===id));
    },target.id);
    const preview=page.locator("[data-transfer-preview] .transferStat");
    assert(await preview.count()>0 && await preview.count()<=2);
    assert.equal(await preview.count(),expected.length);
    const priorViewport=page.viewportSize();
    await page.setViewportSize({width:360,height:640});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const confirm=await page.locator('.recruitTarget [data-choice="exchange"]').boundingBox();
    assert(confirm && confirm.y>=0 && confirm.y+confirm.height<=640,"Transfer confirmation must fit the phone viewport");
    await page.setViewportSize(priorViewport);
    await audit("skill transfer preview");
    await act("sign",'[data-choice="exchange"]');
    await page.waitForURL("**/#legendary/home");
    const after=JSON.parse(await saved("legendary"));
    assert.equal(after.pending.length,0);
    assert.deepEqual(after.roster.map(p=>p.id),before.roster.map(p=>p.id));
    const learned=after.roster.find(p=>p.id===target.id);
    assert.notDeepEqual(learned.specialization,target.specialization);
    expected.forEach(({key,after})=>assert.equal(learned.attributes[key],after));
  };
  await act("reward","[data-choice=draw]");
  await exchangeRecruit();
  await page.locator('[data-act=openmatch]').waitFor();
  await audit("tower training reward");
  await act("openmatch");
  await act("skip");
  await act("reward","[data-choice=draw]");
  await page.locator('[data-act="chooseRecruitTarget"][data-choice="sign"]').waitFor();
  const recruit=JSON.parse(await saved("legendary")).pending[0];
  await act("chooseRecruitTarget",'[data-choice="sign"]');
  await act("sign",'[data-choice="sign"]');
  await page.locator("#inheritId").waitFor();
  assert(JSON.parse(await saved("legendary")).roster.some(p=>p.id===recruit.id));
  await page.selectOption("#inheritId",{index:1});
  await audit("tower inheritance preview");

  await settings();
  await language("ko");
  await language("en");
  await close();
  assert.match(await page.locator("#inheritNote").textContent(),/Retirement risk/);
  await act("inherit");
  await page.waitForURL("**/#legendary/home");
  await page.locator("#toast").filter({hasText:/retired|joins your new run/}).waitFor();
  await audit("inheritance result");

  // Exercise an explicit motion choice on a device that requests less animation.
  await page.emulateMedia({reducedMotion:"reduce"});
  await settings();
  await page.locator("#reduced").uncheck();
  await close();
  await page.reload();
  await settings();
  assert.equal(await page.locator("#reduced").isChecked(),false);
  await close();
  await nav("records");
  await settings();
  await page.goBack();
  await page.waitForURL("**/#legendary/home");
  assert.equal(await page.locator("#modal").isVisible(),false);

  // A club at the end of its two-year crisis can view the books and restart.
  await page.evaluate(async()=>{
    const {createGame}=await import("/src/game.js");
    const {save}=await import("/src/storage.js");
    const current=(await import("/tests/fixtures/match-roster.js")).signStartingFive(createGame("career","BOS",12));
    current.day=725;current.crisisDay=0;current.money=-100;
    await save(current);
  });
  await page.goto(server.resolvedUrls.local[0]+"#career/home");
  await page.reload();
  await page.getByRole("heading",{name:/5 days to bankruptcy/}).waitFor();
  await audit("financial crisis deadline");
  await nav("club");
  await page.getByText(/0 \/ 90 days/).waitFor();
  await nav("home");
  await act("openmatch");
  await act("skip");
  await nav("home");
  await page.getByText(/went bankrupt/).waitFor();
  await audit("bankruptcy ending");
  await act("newsetup",'[data-mode="career"]');
  await act("start");
  await page.locator(".recruitBeforeTipoff").waitFor();
  await audit("new career after bankruptcy");

  if(process.env.BD_LONG_CAREER_FILE){
    const bytes=await readFile(process.env.BD_LONG_CAREER_FILE);
    const data=JSON.parse(JSON.parse(bytes).data);
    assert(data.seasons.length>=99,"Pass a completed 100-season career");
    await settings();
    await page.locator("#importFile").setInputFiles({name:"long-career.json",mimeType:"application/json",buffer:bytes});
    await page.locator("[data-act=import]").waitFor();
    await audit("100-season import confirmation");
    await act("import");
    await page.waitForURL("**/#career/home");
    await nav("records");
    assert((await page.locator("#awardYear option").count())>=99);
    for(const index of [0,49,98]){
      await page.selectOption("#awardYear",{index});
      await audit("100-season awards "+index);
    }
    await nav("club");
    await nav("achievements");
  }
  await page.evaluate(async()=>{
    const {createGame,command,rewardExchangeTargets}=await import("/src/game.js");
    const {save}=await import("/src/storage.js");
    const state=command(command(createGame("legendary","BOS",10),"skip"),"reward",{choice:"draw"});
    if(rewardExchangeTargets(state).length)throw new Error("Expected a draw with no learner");
    await save(state);
  });
  await page.goto(server.resolvedUrls.local[0]+"#legendary/gacha");
  await page.reload();
  await page.getByRole("button",{name:/Keep roster/}).waitFor();
  await audit("no eligible learner");
  const kept=JSON.parse(await saved("legendary")).roster;
  await act("sign",'[data-choice="pass"]');
  await page.waitForURL("**/#legendary/home");
  assert.deepEqual(JSON.parse(await saved("legendary")).roster,kept);
  assert.deepEqual(errors,[]);
  assert.deepEqual([...failures],[],JSON.stringify([...failures],null,2));
  console.log(`Both languages verified across ${screened.length} screens, including settings persistence and game-save integrity.`);
} finally {
  await browser?.close();
  await server.close();
}
