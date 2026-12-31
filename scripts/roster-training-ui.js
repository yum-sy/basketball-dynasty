// Exercise a full depth chart and a training day on a phone in both languages.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const server=await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0}});
let browser;
try {
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  for(const lang of ["ko","en"]){
    const context=await browser.newContext({viewport:{width:360,height:640}});
    const page=await context.newPage();
    const action=name=>page.locator(`[data-act="${name}"]`).first();
    const saved=()=>page.evaluate(async()=>(await import("/src/storage.js")).load("career"));
    const assertFits=async()=>{
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(lang==="en")assert.doesNotMatch(await page.locator("body").innerText(),/[가-힣]/);
    };
    await page.goto(server.resolvedUrls.local[0]);
    if(lang==="en"){
      await page.locator(".entryGate").click();
      await page.locator('[data-act="finishStory"]').click();
      await page.locator("#settings").click();
      await page.locator('[name=language][value=en]').check();
      await page.locator(".dialoghead button").click();
    }
    await page.evaluate(async language=>{
      const {createGame}=await import("/src/game.js");
      const {assemble}=await import("/src/league.js");
      const {save}=await import("/src/storage.js");
      const s=createGame("career","BOS",412);
      s.roster=assemble(s,s.team);
      // A saved two-success total exercises the milestone and its failure path.
      for(const player of s.roster)player.trainingMastery={midrange:2,threePoint:2,freeThrow:2};
      // Exercise both ends of the saved random stream through the real training button.
      s.rng=language==="ko"?1972:1971;
      await save(s);
    },lang);
    await page.goto(server.resolvedUrls.local[0]+"#career/roster");
    await page.reload();
    await page.locator(".rosterPlayer").first().waitFor();
    assert.equal(await page.locator(".rosterPlayer").count(),12);
    assert.equal(await page.locator(".rosterPlayer .skillMark").count(),12);
    await page.locator(".rosterPlayer").first().click();
    const profileBars=page.locator(".profileBars .ratingMeter");
    assert.equal(await profileBars.count(),4);
    assert(await profileBars.first().isVisible());
    assert.equal(await profileBars.first().evaluate(el=>getComputedStyle(el,"::after").content),"none");
    await action('watchPlayer').click();
    assert.equal(await action('watchPlayer').getAttribute('aria-pressed'),'true');
    const firstName=await page.locator('#dialogtitle').innerText();
    await page.locator('.profileNav button').last().click();
    assert.notEqual(await page.locator('#dialogtitle').innerText(),firstName);
    await page.locator('.profileNav button').first().click();
    assert.equal(await page.locator('#dialogtitle').innerText(),firstName);
    await page.locator("details:has(.playerRatingGrid) > summary").click();
    assert(await page.locator(".playerRatingGrid .ratingMeter").count()>=24);
    await assertFits();
    await page.locator(".dialoghead button").click();
    for(const order of ['fit','energy','growth','favorite']){
      await page.selectOption('#orderRoster',order);
      assert.equal(await page.locator('.rosterPlayer').count(),12);
    }
    assert.match(await page.locator('.rosterPlayer').first().innerText(),/★/);
    await action('compareRoster').click();
    assert.notEqual(await page.inputValue('#compLeft'),await page.inputValue('#compRight'));
    await page.selectOption('#compRight',{index:2});
    assert(await page.locator('.compStat').count()>=24);
    await assertFits();
    await page.locator('.dialoghead button').click();
    await page.selectOption('#orderRoster','rotation');
    for(const mode of ["overall","balanced","tactical"]){
      await action("autoLineupEdit").click();
      await page.selectOption("#autoLineupMode",mode);
      await assertFits();
      await action("autoLineupSave").click();
    }
    await action("lineup").click();
    const sixth=await page.locator("#lineupPlayer").inputValue();
    await page.selectOption("#lineupRole","sixth");
    await assertFits();
    await action("lineupsave").click();
    await page.locator("#modal").waitFor({state:"hidden"});
    assert.equal((await saved()).rotationPlan.sixth,sixth);
    await page.goto(server.resolvedUrls.local[0]+"#career/tactics");
    await page.selectOption('#offense','Five Out');
    await page.locator('.presetTray summary').click();
    await action('savePlan').click();
    await page.reload();
    await page.locator('.presetTray summary').click();
    await assertFits();
    await action('loadPlan').click();
    await page.waitForFunction(()=>document.querySelector('#offense')?.value==='Five Out');
    assert.equal((await saved()).tactics.offense,'Five Out');
    assert.equal((await saved()).rotationPlan.sixth,sixth);
    await page.goto(server.resolvedUrls.local[0]+"#career/training");
    for(const category of ["physical","handling","shooting","rebounding","defense","playmaking"]){
      await page.selectOption("#category",category);
      const guide=page.locator(".drillGuide");
      assert.equal(await guide.locator("dd").count(),2);
      assert.doesNotMatch(await guide.innerText(),/%/);
      if(category==="physical"){
        const expand=guide.locator("summary");
        assert.doesNotMatch(await guide.innerText(),lang==="ko"?/면역력/:/Immunity/i);
        await expand.click();
        assert.match(await guide.innerText(),lang==="ko"?/면역력/:/Immunity/i);
        await expand.click();
      }
      await page.selectOption("#intensity","high");
      assert(await action("train").evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector(".game-page").getBoundingClientRect().bottom+1));
      await assertFits();
    }
    await page.locator("#category").selectOption("shooting");
    await page.selectOption("#intensity","high");
    await assertFits();
    assert.doesNotMatch(await page.locator(".trainingBoard").textContent(),/\d+\s*%/);
    assert.equal(await page.locator(".trainingReadout .inspectRating").count(),4);
    const rating=page.locator(".trainingReadout .inspectRating").first();
    await rating.locator("summary").click();
    assert.match(await rating.locator(".inspectValues").innerText(),/\d/);
    await rating.locator("summary").click();
    assert.equal(await page.locator("#trainingFocus").count(),0);
    const options=await page.locator("#category option").evaluateAll(nodes=>nodes.map(n=>n.value));
    for(const category of ["handling","shooting","playmaking","defense","rebounding","physical"])assert(options.includes(category));
    assert(!options.includes("general"));
    assert(await page.locator(".trainingCompare .ratingMeter").count()>=1);
    assert.deepEqual(await page.locator('#intensity option').evaluateAll(opts=>opts.map(o=>o.value)),['normal','high']);
    for(const intensity of ['normal','high']){
      await page.selectOption('#intensity',intensity);
      assert(await page.locator('.pointMark.gain').count()>0);
      assert.equal(await page.locator('.pointMark.loss').count()>0,intensity==='high');
      assert(await page.locator('.outcomeCue.flat').isVisible());
      assert.equal(await page.locator('.outcomeCue.setback').count(),Number(intensity==='high'));
      assert.doesNotMatch(await page.locator('.trainingBoard').textContent(),/\d+\s*%/);
    }
    const before=await saved();
    const id=await page.locator("#trainingPlayer").inputValue();
    await action("train").click();
    await action("trainingPlan").waitFor();
    const after=await saved();
    const player=s=>s.roster.find(p=>p.id===id);
    assert.equal(player(after).trainedAt,after.trainingDay);
    assert(player(after).fatigue>player(before).fatigue);
    const receipt=after.lastTraining.players.find(p=>p.id===id);
    assert.doesNotMatch(await page.locator('.trainingBoard').textContent(),/\d+\s*%/);
    assert(receipt.chance>0 && receipt.chance<1);
    assert.equal(receipt.outcome,lang==="ko"?"success":"criticalFailure");
    assert(await page.locator(`.trainingOdds[data-outcome="${receipt.outcome}"]`).isVisible());
    assert(!after.lastTraining.focusKey);
    const shooting=["midrange","threePoint","freeThrow"];
    const drawn=receipt.groupDraw.selectedKeys;
    if(receipt.outcome==="success"){
      assert(await page.locator(".ratingMeter.gainResult .ratingOrigin").count()>=1);
      assert.equal(await page.locator(".relatedGain").count(),receipt.groupDraw.additionalKeys.length);
      assert(drawn.length>=1 && drawn.length<=shooting.length);
      for(const key of shooting){
        assert.equal(player(after).trainingMastery[key],drawn.includes(key)?3:2);
        if(!drawn.includes(key))assert.equal(player(after).attributes[key],player(before).attributes[key]);
      }
    }
    if(receipt.outcome==="criticalFailure"){
      assert(await page.locator(".ratingMeter.lossResult").first().isVisible());
      assert(shooting.includes(receipt.lossKey));
      assert.equal(receipt.setback.kind,"strain");
      assert.equal(receipt.setback.amount,4);
      assert.deepEqual(player(after).trainingMastery,player(before).trainingMastery);
      assert.equal(player(after).attributes[receipt.lossKey],player(before).attributes[receipt.lossKey]-4);
      assert(player(after).health.daysRemaining>0);
      assert(await page.locator(".trainingLoss").isVisible());
    }
    await assertFits();
    await page.reload();
    await page.locator(".trainingBoard").waitFor();
    await action("trainingReport").click();
    const afterReload=await saved();
    assert.deepEqual(afterReload.lastTraining,after.lastTraining);
    await action("trainingPlan").click();
    await page.selectOption("#trainingScope","team");
    await page.selectOption("#category","recovery");
    await action("teamtrain").click();
    await page.locator("#trainingResultPlayer").waitFor();
    const teamReport=(await saved()).lastTraining;
    assert.equal(teamReport.players.length,11);
    assert(teamReport.players.every(p=>p.id!==id));
    await assertFits();
    await page.evaluate(async()=>{
      const store=await import('/src/storage.js');
      const s=await store.load('career');
      s.trainingDay++;
      await store.save(s);
    });
    await page.reload();
    await page.selectOption('#trainingScope','team');
    await page.selectOption('#category','shooting');
    await action('teamtrain').click();
    const list=page.locator('.teamOutcomeList');
    await list.waitFor();
    const summary=(await saved()).lastTraining;
    const visible=summary.players.filter(r=>r.outcome==='criticalFailure' || Object.keys(r.after.attributes).some(k=>r.after.attributes[k]>r.before.attributes[k]) || r.after.ovr>r.before.ovr);
    assert.equal(await list.locator('button').count(),visible.length);
    await list.locator('button').first().click();
    assert(await page.locator('.trainingReadout .ratingMeter').count()>0);
    if(visible.length>1){
      const selected=await page.locator('.trainingPager b').innerText();
      await page.locator('.trainingPager button').last().click();
      assert.notEqual(await page.locator('.trainingPager b').innerText(),selected);
    }
    await action('trainingReport').click();
    await list.waitFor();
    await assertFits();
    await context.close();
  }
  console.log("Korean and English phone: three lineup presets, manual roles and individual training verified.");
} finally {
  await browser?.close();
  await server.close();
}
