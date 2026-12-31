import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({ logLevel:"error", server:{ host:"127.0.0.1", port:0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch(process.env.CHROME_BIN ? {executablePath:process.env.CHROME_BIN} : {});
  for (const lang of ["ko","en"]) {
    const context = await browser.newContext({viewport:{width:360,height:640},reducedMotion:"reduce"});
    const page = await context.newPage();
    const act = name => page.locator(`[data-act="${name}"]`).first();
    const controlFits = async selector => {
      await page.locator(selector).filter({visible:true}).first().waitFor({state:"visible"});
      const visible = await page.waitForFunction(selector => {
        const el = [...document.querySelectorAll(selector)].find(node=>node.getClientRects().length);
        if(!el)return false;
        const rect = el.getBoundingClientRect();
        const shell = document.querySelector(".game-page").getBoundingClientRect();
        return rect.top >= shell.top && rect.bottom <= shell.bottom + 1 &&
          document.documentElement.scrollHeight === innerHeight;
      },selector,{timeout:2500}).then(handle=>handle.jsonValue(),()=>false);
      assert(visible,lang+" phone should show "+selector+" without scrolling");
    };
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator(".entryGate").click();
    await page.locator('[data-act="finishStory"]').click();
    if (lang === "en") {
      await page.locator("#settings").click();
      await page.locator('[name=language][value=en]').check();
      await page.locator(".dialoghead button").click();
    }
    await act("choose").click(); await act("start").click();
    await page.locator(".fixture").waitFor();
    for(const route of ["home","match"]){
      await page.locator('nav a[href$="/'+route+'"]').click();
      await page.waitForURL("**#career/"+route);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      await controlFits(".recruitBeforeTipoff");
      assert.equal(await act("openmatch").count(),0);
      assert.match(await page.locator(".matchRosterNote").innerText(),/0\/12/);
    }
    await page.locator(".recruitBeforeTipoff").click();
    await page.locator('[data-act="draw"][data-count="1"]').click();
    await page.locator('[data-act="sign"][data-choice="sign"]').first().click();
    await page.locator('nav a[href$="/home"]').click();
    for(let signed=1;signed<5;signed++){
      assert.equal(await act("openmatch").count(),0);
      assert((await page.locator(".matchRosterNote").innerText()).includes(signed+"/12"));
      await page.locator('nav a[href$="/roster"]').click();
      await act("emergencyEdit").click();await act("emergency").click();
      await page.locator('nav a[href$="/home"]').click();
    }
    await page.locator(".fixture .recruitBeforeTipoff.primary").waitFor();
    assert.match(await act("openmatch").innerText(),/5/);
    await controlFits(".benchPreview");
    assert.match(await page.locator(".benchPreview").innerText(),lang==="ko"?/벤치 0명/:/bench: 0/);
    await act("benchCoverage").click();
    assert.equal(await page.locator(".coverageList li").count(),5);
    await page.locator(".dialoghead button").click();
    await controlFits('[data-act="openmatch"]');
    await act("openmatch").click();
    await page.waitForFunction(()=>document.querySelector(".score strong")?.textContent && document.querySelector(".score strong").textContent!=="12:00");
    await controlFits('[data-act="timeout"]');
    await act("focusCourt").click();
    await controlFits("#quickOffense"); await controlFits("#quickDefense");
    await controlFits('[data-act="matchStats"]');
    await act("skip").click();
    await page.locator(".live-match").waitFor({state:"detached"});
    await page.locator('nav a[href$="/gacha"]').click();
    await page.locator('[data-act="draw"][data-count="10"]').click();
    await act("revealAll").click();
    await page.locator('[data-act="reveal"][data-index="3"]').click();
    assert.equal(await page.locator(".scoutSheet").count(),1);
    assert.equal(await page.locator(".scoutStats .inspectRating").count(),4);
    const sheet=page.locator(".scoutSheet");
    const slot=page.locator('.traySlot[aria-pressed="true"]');
    for(const attr of ["data-grade","data-version"])assert.equal(await slot.getAttribute(attr),await sheet.getAttribute(attr));
    for(const selector of [".scoutRating",".scoutStrength",".scoutStats",'[data-choice="sign"]'])await controlFits(selector);
    const representative=page.locator(".scoutStats .inspectRating").first();
    await representative.locator("summary").click();
    assert.match(await representative.locator(".inspectValues").innerText(),/\d/);
    await controlFits('[data-choice="sign"]');
    await representative.locator("summary").click();
    assert(await page.locator(".recruitBudget").isVisible());
    await act("budgetInfo").click();
    assert.match(await page.locator("#dialogbody").innerText(),lang==="ko"?/지금 지불/:/Due now/);
    await page.locator(".dialoghead button").click();
    await controlFits('[data-choice="sign"]');
    const selected = await page.locator(".scoutPlayer h3").textContent();
    await page.locator(".scoutDetails > summary").click();
    assert.equal(await page.locator(".scoutGroup").count(),6);
    assert.equal(await page.locator(".scoutGroup .ratingMeter").count(),24);
    assert.equal(await page.locator(".scoutGroup h4 ~ *").count(),25);
    assert(await page.locator(".scoutDetails").evaluate(el=>el.scrollHeight>el.clientHeight));
    await controlFits('[data-choice="sign"]');
    await page.reload();
    await page.locator(".scoutSheet").waitFor();
    assert.equal(await page.locator(".scoutPlayer h3").textContent(),selected);
    await page.evaluate(async()=>{
      const store=await import("/src/storage.js");
      const {assemble}=await import("/src/league.js");
      const {players}=await import("/src/data.js");
      const s=await store.load("career");
      s.roster=assemble(s,s.team);
      s.pending=[players.find(p=>p.awards.includes("mvp") && !s.roster.some(r=>r.identityId===p.identityId))];
      await store.save(s);
    });
    await page.reload();
    const release=page.locator('.scoutDecision select[id^="release"]');
    await act("chooseRecruitTarget").click();
    await release.waitFor();
    assert(await page.locator('.scoutHonor').count()>0);
    await release.selectOption({index:1});
    assert(await page.locator("[data-swap-summary] .recruitBudget").isVisible());
    await controlFits('[data-choice="sign"]');
    await act('scoutCompare').click();
    assert.equal(await page.locator('.swapTable tbody tr').count(),27);
    await page.locator('.dialoghead button').click();
    await controlFits('[data-choice="sign"]');
    await page.evaluate(async()=>{
      const {load,save}=await import("/src/storage.js");
      const s=await load("career");
      s.pending=[];s.roster=s.roster.slice(0,4);s.coins=0;
      await save(s);
    });
    await page.goto(server.resolvedUrls.local[0]+"#career/home");await page.reload();
    await page.locator(".recruitBeforeTipoff").click();
    await act("emergency").click();
    await controlFits('[data-act="openmatch"]');
    for(let signed=5;signed<12;signed++){
      assert((await act("openmatch").innerText()).includes(String(signed)));
      await controlFits(".benchPreview");
      assert((await page.locator(".benchPreview strong").innerText()).includes(String(signed-5)));
      await page.locator(".recruitBeforeTipoff").click();await act("emergency").click();
      await page.waitForFunction(n=>document.querySelector(".matchRosterNote")?.textContent.includes(n+"/12") || (n===12 && !document.querySelector(".matchRosterNote")),signed+1);
    }
    assert.equal(await page.locator(".recruitBeforeTipoff").count(),0);
    await controlFits('[data-act="openmatch"].primary');
    await page.evaluate(async()=>{
      const {load,save}=await import("/src/storage.js");
      const s=await load("career");
      for(const p of s.roster.slice(4)){p.injury=2;if(p.health)p.health.playThrough=false;}
      await save(s);
    });
    await page.reload();
    for(const route of ["home","match"]){
      await page.locator('nav a[href$="/'+route+'"]').click();
      await controlFits(".matchRosterNote");
      assert((await page.locator(".matchRosterNote").innerText()).includes("4/5"));
      assert.equal(await act("openmatch").count(),0);
      assert.equal(await page.locator(".benchPreview").count(),0);
    }
    await context.close();
  }
  console.log("360×640 Korean and English: first signing, five-player tip-off guard, emergency signing, tip-off, live coaching, scouting and resume passed.");
} finally {
  await browser?.close();
  await server.close();
}
