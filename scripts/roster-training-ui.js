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
      // Exercise both ends of the saved random stream through the real training button.
      s.rng=language==="ko"?1972:1969;
      await save(s);
    },lang);
    await page.goto(server.resolvedUrls.local[0]+"#career/roster");
    await page.reload();
    await page.locator(".rosterPlayer").first().waitFor();
    assert.equal(await page.locator(".rosterPlayer").count(),12);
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
    await page.goto(server.resolvedUrls.local[0]+"#career/training");
    await page.locator("#category").selectOption("shooting");
    await page.selectOption("#intensity","high");
    await assertFits();
    assert.match(await page.locator('.trainingOdds[data-outcome="preview"]').innerText(),/\d+%/);
    assert.equal(await page.locator(".trainingCap").evaluateAll(cells=>cells.filter(el=>el.textContent.trim()).length),4);
    const before=await saved();
    const id=await page.locator("#trainingPlayer").inputValue();
    await action("train").click();
    await action("trainingPlan").waitFor();
    const after=await saved();
    const player=s=>s.roster.find(p=>p.id===id);
    assert.equal(player(after).trainedAt,after.trainingDay);
    assert(player(after).fatigue>player(before).fatigue);
    const receipt=after.lastTraining.players.find(p=>p.id===id);
    assert(receipt.chance>0 && receipt.chance<1);
    assert.equal(receipt.outcome,lang==="ko"?"success":"failure");
    assert(await page.locator(`.trainingOdds[data-outcome="${receipt.outcome}"]`).isVisible());
    if(receipt.outcome==="failure"){
      assert.deepEqual(player(after).attributes,player(before).attributes);
      assert.equal(player(after).ovr,player(before).ovr);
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
    await context.close();
  }
  console.log("Korean and English phone: three lineup presets, manual roles and individual training verified.");
} finally {
  await browser?.close();
  await server.close();
}
