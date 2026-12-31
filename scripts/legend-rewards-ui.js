// Validate every reward illustration and tap target on a short and a narrow phone.
import assert from "node:assert/strict";
import {chromium} from "@playwright/test";
import {createServer} from "vite";

const server=await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const page=await browser.newPage({reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const categories=["physical","shooting","scoring","playmaking","defense","general"];
  for(const lang of ["ko","en"]){
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator(".entryGate").waitFor();
    for(const [first,second,category] of [...categories.map(k=>["filterDraw","growth",k]),["primeDraw","rookieDraw"],["teamPractice","heal"],["recover","tactics"],["positionDraw","prospectCamp"],["upgradeDraw","tactics"]]){
      await page.evaluate(async({first,second,category,lang})=>{
        localStorage.setItem("bd-language",lang);
        const {createGame,command}=await import("/src/game.js");
        const {load,save}=await import("/src/storage.js");
        await load("legendary");
        const state=command(createGame("legendary","ATL",526),"skip");
        state.reward.offers=[first,second];
        if(category)state.reward.category=category;
        if(first==="filterDraw")state.reward.ticketFilters=["PG","mvp"];
        if(first==="positionDraw")state.reward.needPosition="C";
        if(first==="upgradeDraw"){state.reward.upgradeMin=76;state.reward.excludedIdentities=state.roster.map(p=>p.identityId);}
        if(second==="prospectCamp")state.reward.prospectIds=state.roster.slice(0,2).map(p=>p.id);
        if(second==="heal")state.roster[0].injury=1;
        await save(state);
      },{first,second,category,lang});
      await page.goto(server.resolvedUrls.local[0]+"#legendary/home");
      await page.reload();
      const cards=page.locator(".rewardCard");
      await cards.first().waitFor();
      assert.equal(await cards.count(),3);
      assert.doesNotMatch(await cards.first().innerText(),/%/);
      for(const selector of [".club-strip",".legendResult","nav.tabs"])assert.equal(await page.locator(selector).count(),1);
      const art=await cards.locator("canvas").evaluateAll(nodes=>nodes.map(cv=>cv.toDataURL()));
      assert.equal(new Set(art).size,3);
      if(category){
        const displayed=page.locator('[data-reward-art="growth"]');
        assert.equal(await displayed.getAttribute("data-category"),category);
        const variations=await page.evaluate(async categories=>{
          const {paintReward}=await import("/src/reward-art.js");
          const cv=document.createElement("canvas");
          const sample=k=>{paintReward(cv,"growth",k);return cv.toDataURL();};
          return [...categories,categories[0]].map(sample);
        },categories);
        assert.equal(new Set(variations).size,categories.length);
        assert.equal(variations[0],variations.at(-1));
        assert.equal(art[2],variations[categories.indexOf(category)]);
      }
      for(const [width,height] of [[360,640],[640,360],[1100,760]]){
        await page.setViewportSize({width,height});
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
        const fits=await cards.evaluateAll(nodes=>nodes.every(el=>{
          const box=el.getBoundingClientRect(),end=el.closest(".game-page").getBoundingClientRect().bottom;
          const img=el.querySelector("canvas").getBoundingClientRect();
          return box.x>=0&&box.right<=innerWidth+1&&box.y>=0&&box.bottom<=Math.min(innerHeight,end)+1&&box.height>=44&&img.height>=40&&el.scrollWidth<=el.clientWidth+1;
        }));
        assert(fits,[lang,first,second,width,height].join(" "));
        if(process.env.BD_REWARD_SHOTS)await page.screenshot({path:process.env.BD_REWARD_SHOTS+"/"+lang+"-"+first+(category&&category!=="physical"?"-"+category:"")+"-"+width+".png"});
      }
      if(first==="recover"){
        const width=lang==="en"?320:360,height=lang==="en"?568:640;
        await page.setViewportSize({width,height});
        await page.locator('.rewardCard[data-choice="recover"]').click();
        const receipt=page.locator(".office .teamRecoveryReceipt");
        await receipt.waitFor();
        const copy=await receipt.innerText(),box=await receipt.boundingBox();
        assert.equal(await receipt.getAttribute("aria-label"),lang==="en"?"Team recovery":"팀 회복");
        const player=await page.evaluate(async()=>{
          const s=await (await import("/src/storage.js")).load("legendary");
          const tired=s.lastTeamRecovery.mostTired;
          return tired && (await import("/src/i18n.js")).localize(tired.name)+" "+tired.before+"→"+tired.after;
        });
        if(player)assert(copy.includes(player));
        assert(box.x>=0 && box.y>=0 && box.y+box.height<=height && box.x+box.width<=width);
        await page.reload();await receipt.waitFor();
        assert.equal(await receipt.innerText(),copy);
        await page.locator('[data-act="openmatch"]').click();
        await page.locator('.live-match').waitFor();
        await page.locator('nav a[href$="/home"]').click();
        assert.equal(await receipt.count(),0);
      }
      if(second==="prospectCamp"){
        const card=cards.filter({has:page.locator('[data-reward-art="prospectCamp"]')});
        const names=await page.evaluate(async()=>{
          const {load}=await import("/src/storage.js"),{localize}=await import("/src/i18n.js");
          const s=await load("legendary");
          return s.reward.prospectIds.map(id=>localize(s.roster.find(p=>p.id===id).name));
        });
        for(const name of names)assert((await card.innerText()).includes(name));
        await card.click();
        await page.locator(".office").waitFor();
        const receipt=await page.locator("#toast").innerText();
        for(const name of names)assert(receipt.includes(name));
      }
    }
  }
  assert.deepEqual(errors,[]);
  console.log("All twelve rewards, six training illustrations and three tap targets fit in Korean and English at 360×640, 640×360 and 1100×760.");
}finally{
  await browser?.close();
  await server.close();
}
