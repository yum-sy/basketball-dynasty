// Follow a bench rotation and a career minute promise through the public controls.
import assert from "node:assert/strict";
import {chromium} from "@playwright/test";
import {createServer} from "vite";

const server=await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0,watch:null,hmr:false}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const page=await browser.newPage({viewport:{width:360,height:640},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const base=server.resolvedUrls.local[0];
  const button=(act,choice)=>page.locator('[data-act="'+act+'"]'+(choice?'[data-choice="'+choice+'"]':'')).filter({visible:true}).first();
  const close=()=>page.locator(".dialoghead button").click();
  await page.goto(base);
  await page.evaluate(async()=>{
    const {createGame}=await import("/src/game.js"),{save}=await import("/src/storage.js");
    const s=createGame("legendary","DEN",14);
    await save(s);

  });
  await page.goto(base+"#legendary/home");await page.reload();
  await button("rotationPlan").click();
  await button("previewRotation","stagger").click();
  const bounds=await button("saveRotation").boundingBox();
  assert(bounds && bounds.y+bounds.height<=640);
  await page.selectOption("#benchOffense",{index:2});
  const benchPlay=await page.locator("#benchOffense").inputValue();
  await button("saveRotation").click();
  for(let i=0;i<3;i++){
    if(i===0){
      await button("matchBrief").click();
      await close();
      await button("prepareMatch","on").click();
      await button("prepareMatch","off").click();
    }
    const plan=await page.evaluate(async()=>{
      const {matchBrief}=await import("/src/match-prep.js");
      const s=await (await import("/src/storage.js")).load("legendary");
      return matchBrief(s).plan;
    });
    if(plan==="report"){
      assert.equal(await button("prepareMatch").count(),0);
      await button("matchBrief").click();
      assert.equal(await button("prepareMatch").count(),0);
      await close();
    }else{
      await button("prepareMatch","on").click();
      assert.equal(await button("prepareMatch","off").getAttribute("aria-pressed"),"true");
    }
    assert.equal(await page.locator("#modal").evaluate(el=>el.open),false);
    const start=button("openmatch");const rect=await start.boundingBox();
    assert(rect && rect.y>=0 && rect.y+rect.height<=640);
    await start.click();await button("skip").click();
    if(plan!=="report")await page.locator(".legendResult .resultDetails > summary").click();
    await page.locator(plan==="report"?".legendResult .rewardGrid":".legendResult .desk-recap").waitFor();
    const state=await page.evaluate(async()=>(await import("/src/storage.js")).load("legendary"));
    if(plan==="report")assert(!state.lastMatch.prepResult);
    else assert.equal(state.lastMatch.prepResult.plan,plan);
    assert.equal(state.rotationStrategy,"stagger");
    assert.equal(state.benchOffense,benchPlay);
    const simple=page.locator('.rewardCard:is([data-choice="tactics"],[data-choice="recover"],[data-choice="prospectCamp"],[data-choice="teamPractice"])').first();
    if(await simple.count()) await simple.click();
    else{await button("rewardSetup","growth").click();await button("reward","growth").click();}
    await page.locator(".betweenGames").waitFor();
  }
  await page.reload();await button("rotationPlan").click();
  assert.equal(await page.locator("#benchOffense").inputValue(),benchPlay);
  await close();
  await page.evaluate(async()=>{
    const {createGame}=await import("/src/game.js"),{assemble}=await import("/src/league.js");
    const s=createGame("career","BOS",12);
    s.roster=assemble(s,s.team,s.season);
    const vet=s.roster.find(p=>p.age>=30 || p.version==="VETERAN");
    vet.joinedAtGame=0;
    await (await import("/src/storage.js")).save(s);
    localStorage.setItem("bd-language","en");
  });
  await page.goto(base+"#career/home");await page.reload();
  await page.locator(".officeInbox>summary").click();await button("relationshipDesk").click();await button("relationship","trust").click();
  await page.locator("#modal").waitFor({state:"hidden"});
  await page.reload();await button("openmatch").click();await button("skip").click();
  await page.locator('[data-act="finalStats"]').waitFor();
  await page.locator('nav a[href$="/home"]').click();
  const home=await page.locator(".betweenGames").innerText();
  assert.match(home,/promise (kept|missed)/i);
  assert(!/[가-힣]/.test(home));
  // A real shooting slump offers attempts; made shots are never required.
  await page.evaluate(async()=>{
    const {createGame,command}=await import("/src/game.js"),{assemble}=await import("/src/league.js");
    const s=createGame("career","BOS",1);
    s.roster=assemble(s,s.team,s.season);
    await (await import("/src/storage.js")).save(command(s,"skip"));
  });
  await page.reload();await page.locator(".officeInbox>summary").click();await button("relationshipDesk").click();
  assert.match(await button("relationship","trust").innerText(),/3 three-point attempts/i);
  await button("relationship","trust").click();
  await page.locator("#modal").waitFor({state:"hidden"});
  await button("openmatch").click();await button("skip").click();
  await page.locator('[data-act="finalStats"]').waitFor();
  await page.locator('nav a[href$="/home"]').click();
  assert.match(await page.locator(".betweenGames").innerText(),/3PA/);
  // Follow one naturally triggered club decision in both languages.
  for(const [language,index] of [["ko",0],["en",1]]){
    const issue=await page.evaluate(async lang=>{
      const {createGame,command}=await import("/src/game.js"),{assemble}=await import("/src/league.js");
      const {getClubIssue}=await import("/src/club-issues.js");
      let s=createGame("career","BOS",12);
      s.roster=assemble(s,s.team,s.season);
      let offer=getClubIssue(s);
      for(let i=0;!offer && i<29;i++){
        s=command(s,"skip");
        offer=getClubIssue(s);
      }
      if(!offer)throw Error("No club issue in the Boston fixture");
      await (await import("/src/storage.js")).save(s);
      localStorage.setItem("bd-language",lang);
      return offer;
    },language);
    await page.reload();
    const desk=button("clubIssueDesk");
    assert.equal(await desk.isVisible(),false);
    await page.locator(".officeInbox>summary").click();
    await desk.click();
    const decisions=page.locator("#modal .club-issue-choice");
    assert.equal(await decisions.count(),issue.choices.length);
    const body=await page.locator("#dialogbody").innerText();
    if(language==="en")assert(!/[가-힣]/.test(body));else assert(/[가-힣]/.test(body));
    const citation=page.locator(".club-issue-source");
    assert.equal(await citation.evaluate(el=>el.open),false);
    await citation.locator("summary").click();
    assert.match(await citation.locator("a").getAttribute("href"),/^https:\/\/www\.nba\.com\//);
    await citation.locator("summary").click();
    const selected=issue.choices[index];
    const box=await button("clubIssue",selected.id).boundingBox();
    assert(box && box.x>=0 && box.x+box.width<=360 && box.y>=0 && box.y+box.height<=640);
    await button("clubIssue",selected.id).click();
    await page.locator("#modal").waitFor({state:"hidden"});
    await page.reload();await desk.click();
    assert.equal(await decisions.count(),0);
    assert((await page.locator("#dialogbody").innerText()).includes(selected.label[language]));
    await close();
    await button("openmatch").click();await button("skip").click();
    await page.locator('[data-act="finalStats"]').waitFor();
    const report=await page.evaluate(async()=>(await (await import("/src/storage.js")).load("career")).clubIssues.lastResult);
    assert.equal(report.kind,issue.kind);
    const score=await page.locator(".career-final header").boundingBox(),recap=await page.locator(".career-final .desk-recap").boundingBox();
    const prepare=page.locator(".career-next .career-prepare");
    const navigation=await prepare.boundingBox();
    assert(score && recap && navigation && score.y<recap.y && recap.y<navigation.y && navigation.y+navigation.height<=640);
    assert.doesNotMatch(await prepare.getAttribute("class"),/primary/);
    assert.match(await button("openmatch").getAttribute("class"),/primary/);
    assert.equal(await button("openmatch").count(),1);
    assert((await page.locator(".desk-recap").first().innerText()).includes(report.detail[language]));
    await prepare.click();
    await page.locator(".club-issue-receipt summary").click();
    assert((await page.locator(".club-issue-receipt").innerText()).includes(report.detail[language]));
    const records=page.locator('nav a[href$="/records"]');
    if(!await records.isVisible())await button("moreNav").click();
    await records.click();
    const log=page.locator(".club-issue-history");
    assert.equal(await log.evaluate(el=>el.open),false);
    await log.locator("summary").click();
    assert((await log.locator("li").first().innerText()).includes(report.detail[language]));
    console.log(language,report.kind,report.detail[language]);
    await page.locator('nav a[href$="/home"]').click();
  }
  // Reopen a live follow-up and trace it to the choice that actually happened.
  const parent=await page.evaluate(async()=>{
    const {createGame,command}=await import("/src/game.js"),{assemble}=await import("/src/league.js");
    const {getClubIssue}=await import("/src/club-issues.js"),{save}=await import("/src/storage.js");
    let s=createGame("career","ATL",12345);
    s.roster=assemble(s,s.team,s.season);
    for(let i=0;i<29;i++){
      const issue=getClubIssue(s);
      if(issue?.evidence.parentGame!=null){
        await save(s);
        return s.clubIssues.history.find(r=>r.game===issue.evidence.parentGame && r.kind===issue.evidence.parentKind);
      }
      if(issue)s=command(s,"clubIssue",{id:issue.id,choice:issue.choices[0].id});
      s=command(s,"skip");
    }
    throw Error("Atlanta fixture did not produce a follow-up");
  });
  await page.reload();await page.locator(".officeInbox>summary").click();await button("clubIssueDesk").click();
  const thread=page.locator(".club-story-thread");
  assert.equal(await thread.evaluate(el=>el.open),false);
  assert((await thread.locator("summary").innerText()).includes(parent.title.en));
  await thread.locator("summary").click();
  const localizedReceipt=await page.evaluate(async text=>(await import("/src/i18n.js")).localize(text),parent.detail.en);
  assert((await thread.innerText()).includes(localizedReceipt));
  assert.equal(await page.locator(".club-issue-source a").count(),1);
  await close();
  await page.goto(base+"#career/match");
  assert((await page.locator(".career-next").innerText()).includes("New club issue"));
  await page.locator(".career-next [data-act=openmatch]").click();
  await page.locator(".live-match").waitFor();
  await button("skip").click();
  await page.locator(".career-final").waitFor();
  // Play to the last game of a season, then through a new season and a bankruptcy.
  const ending=await page.evaluate(async()=>{
    const {createGame,command}=await import("/src/game.js"),{assemble}=await import("/src/league.js"),{save}=await import("/src/storage.js");
    let s=createGame("career","ATL",12345);
    s.roster=assemble(s,s.team,s.season);
    s.money=1000;
    while(["regular","playoffs"].includes(s.phase))s=command(s,"skip");
    await save(s);
    return s.phase;
  });
  assert.equal(ending,"offseason");
  await page.goto(base+"#career/match");await page.reload();
  await page.locator(".career-final header").waitFor();
  assert.equal(await page.locator(".career-final [data-act=nextSeason]").count(),1);
  assert.equal(await page.locator(".career-prepare,[data-act=openmatch]").count(),0);
  await button("nextSeason").click();
  await page.locator(".career-final").waitFor({state:"detached"});
  await page.reload();
  assert.equal(await page.locator(".career-final").count(),0);
  const bankruptcy=await page.evaluate(async()=>{
    const {load,save}=await import("/src/storage.js"),{command}=await import("/src/game.js");
    let s=await load("career");
    s=(await import("/tests/fixtures/match-roster.js")).signStartingFive(s);
    s.money=-500;s.crisisDay=s.day-(await import("/data/economy.js")).economy.crisisDeadlineDays+1;
    s=command(s,"skip");await save(s);
    return s.reason;
  });
  assert.equal(bankruptcy,"bankruptcy");
  await page.goto(base+"#career/match");await page.reload();
  await page.locator(".career-final [data-act=newsetup]").waitFor();
  assert.equal(await page.locator(".career-prepare,[data-act=openmatch]").count(),0);
  // The break starts on the fifteenth final and ends as soon as game sixteen tips off.
  for(const [language,width,height] of [["ko",360,640],["en",320,568]]){
    await page.setViewportSize({width,height});
    await page.evaluate(async lang=>{
      const {createGame,command}=await import("/src/game.js"),{assemble}=await import("/src/league.js");
      const {save}=await import("/src/storage.js");
      let s=createGame("career","ATL",12345);
      s.roster=assemble(s,s.team,s.season);
      for(let i=0;i<14;i++)s=command(s,"skip");
      await save(s);
      localStorage.setItem("bd-language",lang);
    },language);
    await page.goto(base+"#career/match");await page.reload();
    await button("openmatch").click();await button("skip").click();
    const primary=page.locator(".career-next .primary");
    assert.equal(await primary.innerText(),language==="ko"?"올스타 휴식기":"All-Star break");
    await primary.click();
    const desk=page.locator(".all-star-office"),scout=desk.locator("a");
    for(const action of [scout,desk.locator('[data-act="openmatch"]')]){
      const box=await action.boundingBox();assert(box && box.x>=0 && box.y>=0 && box.x+box.width<=width+1 && box.y+box.height<=height);
    }
    const {before,target}=await page.evaluate(async()=>{
      const s=await (await import("/src/storage.js")).load("career");
      const {allStarBreakReport,halfSeasonTarget}=await import("/src/all-star-break.js");
      return {before:s.coins,target:halfSeasonTarget(allStarBreakReport(s))};
    });
    const cost=Number((await desk.locator("a+small").innerText()).match(/\d+/g).at(language==="ko"?1:0));
    await scout.click();
    const boost=page.locator('input[data-filter]:checked');
    assert.equal(await page.locator("#machine").inputValue(),target?"enhanced":"general");
    assert.equal(await boost.count(),target?1:0);
    if(target)assert.equal(await boost.getAttribute("data-filter"),target);
    const oneDraw=page.locator('[data-act="draw"][data-count="1"]');
    assert((await oneDraw.innerText()).includes(String(cost)));
    assert.equal(await page.evaluate(async()=>(await (await import("/src/storage.js")).load("career")).coins),before);
    await page.reload();
    await oneDraw.waitFor();
    assert.equal(await boost.count(),target?1:0);
    if(target)assert.equal(await boost.getAttribute("data-filter"),target);
    const drawBox=await oneDraw.boundingBox();assert(drawBox && drawBox.y>=0 && drawBox.y+drawBox.height<=height);
    await page.locator('nav a[href$="/home"]').click();
    await desk.locator('[data-act="openmatch"]').click();
    await page.locator(".live-match").waitFor();
    await page.locator('nav a[href$="/home"]').click();
    assert.equal(await desk.count(),0);
  }
  assert.deepEqual(errors,[]);
  // Stage each office diagnosis, then buy through the ordinary controls.
  const outcomes=new Set();
  for(const [language,width,height] of [["ko",320,568],["en",360,640]]){
    await page.setViewportSize({width,height});
    for(const kind of ["perimeter","turnovers","rebounds","bench","position"]){
      await page.evaluate(async({kind,language})=>{
        const {createGame}=await import("/src/game.js"),{assemble}=await import("/src/league.js");
        const {save}=await import("/src/storage.js");
        const s=createGame("career","ATL",kind==="perimeter"?281:561);
        s.games=15;s.roster=assemble(s,s.team,s.season);
        const side={reb:500,tov:180,threeMade:120,threeAtt:400};
        s.firstHalfStats={season:s.season,count:15,lastGame:15,sides:[{...side},{...side}]};
        const opponent=s.firstHalfStats.sides[1];
        if(kind==="perimeter")opponent.threeMade+=50;
        if(kind==="turnovers")opponent.tov-=60;
        if(kind==="rebounds")opponent.reb+=140;
        if(kind==="bench")s.roster=["PG","SG","SF","PF","C"].map(pos=>s.roster.find(p=>p.pos===pos));
        if(kind==="position")s.roster=s.roster.filter(p=>p.pos!=="C" && !p.secondaryPositions?.includes("C")).slice(0,6);
        await save(s);localStorage.setItem("bd-language",language);
      },{kind,language});
      await page.goto(base+"#career/home");await page.reload();
      await page.locator(".all-star-office a").click();
      await page.locator('[data-act="draw"][data-count="1"]').click();
      const comp=page.locator(".officeComparison");
      await comp.waitFor();await page.reload();await comp.waitFor();
      outcomes.add(await comp.locator("small").innerText());
      for(const el of [comp.locator(".compareMeter").last(),page.locator(".scoutActions button").first()]){
        assert(await el.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>0 && r.top>=0 && r.bottom<=innerHeight && e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),kind+" "+language+" clipped");
      }
      console.log(language,kind,(await comp.innerText()).replaceAll("\n"," / "));
    }
  }
  assert(outcomes.has("추천 빗나감") && outcomes.has("추천 일치"));
  console.log("Mobile Legendary rotation saved after three matches; career promise settled and reload verified.");
}finally{await browser?.close();await server.close();}
