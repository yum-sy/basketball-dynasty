// node scripts/boss-watch-ui.js [--measure]. WEBKIT=1 selects 375x667 English.
// BD_BOSS_SAVE optionally supplies a real floor 15 pregame save. Otherwise
// use the completed regular season roster and fix the floor/draw for testing.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium,webkit} from '@playwright/test';
import {createServer} from 'vite';
import {command,createGame} from '../src/game.js';
import {draftOptions} from '../src/run-plan.js';
import {towerCandidates} from '../src/tower.js';
import {legendarySeasons} from '../src/legend-rosters.js';
import {planClip} from '../src/watch-playback.js';
import {answerTo} from '../src/dynasty.js';
import {courtFrame} from '../src/choreography.js';
import {exportSave,importSave} from '../src/storage.js';

const draws=[
  ['iso','CHI',1995],['roll','LAL',1986],['kick','LAL',2000],
  ['roll','GSW',2015],['cut','GSW',2016],['highLow','BOS',1985]
];
function towerEntry(seed){
  let s=createGame('legendary','DEN',seed);
  for(let i=0;i<82;i++){
    const [id]=draftOptions(s);
    if(id)s=command(s,'chooseIdentity',{id});
    s=command(s,'skip');
    const choice=['teamPractice','growth','prospectCamp','tactics','recover','heal'].find(k=>s.reward.offers.includes(k));
    s=command(s,'reward',{choice});
  }
  return command(s,'enterTower');
}

function start(club,[,opponent,opponentYear]){
  const floor=15;
  assert(towerCandidates(legendarySeasons,floor).some(r=>r.team===opponent&&r.year===opponentYear));
  return command({...club,floor,opponent,opponentYear,towerDraw:undefined},'startMatch');
}

function fixture(club,draw){
  const [id]=draw;
  for(let trial=0;trial<10;trial++){
    const game=start(trial?{...club,rng:(club.rng+Math.imul(trial,2654435761))>>>0}:club,draw);
    const result=command(game,'skip');
    const index=result.lastMatch.events.findIndex(e=>e.court.rivalSwitch && e.court.rivalPlan===id);
    if(index<1 || result.lastMatch.events[index].type==='free')continue;
    const before=command(game,'step',{count:index});
    const clip=planClip(before,'FAST');
    assert.equal(clip.index,index+1,'FAST skipped first play after switch');
    assert(clip.detailed && clip.next.match && clip.event.court.rivalSwitch);
    return {trial,before,clip,result};
  }
  throw Error('No visible switch for '+id);
}

async function watch(){
  const dir=process.env.BD_RUN_SHOTS;
  if(dir)await mkdir(dir,{recursive:true});
  const club=process.env.BD_BOSS_SAVE?importSave(await readFile(process.env.BD_BOSS_SAVE,'utf8')):towerEntry(11);
  assert.equal(club.phase,'tower');
  assert.equal(club.games,82);
  const apple=process.env.WEBKIT==='1';
  const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  let browser;
  try{
    await server.listen();
    browser=await (apple?webkit:chromium).launch(!apple&&process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
    const base=server.resolvedUrls.local[0];
    for(const draw of draws){
      const [id,team,year]=draw;
      const label=team+year+'-'+id;
      const {trial,before,clip,result}=fixture(club,draw);
      const page=await browser.newPage({viewport:apple?{width:375,height:667}:{width:320,height:568},hasTouch:true});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(12000);
      await page.goto(base);
      await page.locator('.entryGate').waitFor();
      await page.evaluate(async ({snapshot,apple})=>{
        if(apple)localStorage.setItem('bd-language','en');
        const {setPref}=await import('/src/preferences.js');
        const {save,importSave}=await import('/src/storage.js');
        for(const key of ['stop','routes','names'])setPref(key,key==='names'?'none':'off','legendary');
        await save(importSave(snapshot));
      },{snapshot:exportSave(before),apple});
      await page.goto(base+'#legendary/match');
      await page.reload();
      await page.locator('.live-match').waitFor();
      await page.click('[data-act=play]');
      await page.waitForFunction(index=>{
        const d=document.querySelector('.live-match')?.dataset;
        return Number(d?.watchEvent)===index&&d.watchDetailed==='true'&&Number(d.watchProgress)>.38;
      },clip.index);
      await page.click('[data-act=play]');
      if(dir)await page.screenshot({path:dir+'/'+label+'-paused.png'});
      const visible=await page.locator('.live-match').innerText();
      assert(visible.includes('’'+String(year).slice(-2)+' '+team));
      if(apple)assert(!/[가-힣]/.test(visible),visible);
      const call=await page.locator('.live-match .call').evaluate(el=>{
        for(const node of [el,...el.children])if(node.clientWidth && (node.scrollWidth>node.clientWidth+1 || node.scrollHeight>node.clientHeight+1))throw Error('Truncated switch '+node.innerText);
        return el.innerText;
      });
      assert(call.includes(apple?'Rival switch':'상대 전환'),call);
      assert(call.includes(apple?'PTS in':'최근'),call);
      const comparison=await page.evaluate(async capture=>{
        const {arena}=await import('/src/art.js');
        const s=await (await import('/src/storage.js')).load('legendary');
        const {match}=(await import('/src/watch-playback.js')).planClip(s,'FAST').next;
        const live=document.querySelector('[data-arena=match]');
        const colors=['--home','--away'].map(k=>getComputedStyle(live).getPropertyValue(k).trim());
        const canvas=live.cloneNode(false);
        canvas.style.cssText='position:fixed;left:-2000px;width:'+live.clientWidth+'px;height:'+live.clientHeight+'px';
        document.body.append(canvas);
        const plain=structuredClone(match);
        delete plain.last.court.rivalPlan;
        const strip=document.createElement('canvas');
        const old=[],delta=[],frames=[.28,.4,.52,.64];
        // Compare only the scripted supporting routes. Preserve the offense,
        // shooter, assist, collision with our tactics and scoring outcome.
        for(const [row,view] of [plain,match].entries()){
          const camera={};
          for(const [col,t] of frames.entries()){
            arena(canvas,view,t,{time:t*2600,camera,colors,names:'none',routes:'off',floor:s.floor});
            const {width:w,height:h}=canvas;
            if(!row&&!col){strip.width=w*frames.length;strip.height=h*2;}
            strip.getContext('2d').drawImage(canvas,w*col,h*row);
            const pixels=new Uint32Array(canvas.getContext('2d').getImageData(0,0,w,h).data.buffer);
            if(!row)old.push(pixels);
            else delta.push(pixels.reduce((n,v,i)=>n+(v!==old[col][i]),0));
          }
        }
        return {style:match.last.court.rivalPlan,delta,strip:capture?strip.toDataURL().split(',')[1]:null};
      },!!dir);
      if(dir)await writeFile(dir+'/'+label+'.png',Buffer.from(comparison.strip,'base64'));
      console.log(label,trial,clip.index,clip.event.shotType,comparison.delta,call.replaceAll('\n',' '));
      assert.equal(comparison.style,id);
      assert(comparison.delta.filter(n=>n>100).length>=2,'Need more distinct motion for '+id);
      await page.click('[data-act=benchCall]');
      const defense=page.locator('[data-act=callSide][data-side="1"]');
      if(await defense.getAttribute('aria-pressed')!=='true')await defense.click();
      const hint=await page.locator('.filmRead').innerText();
      assert(hint.includes(call.split(' · ')[0].split(apple?'Rival switch':'상대 전환').at(-1).trim()),hint);
      const target=page.locator('[data-act=callPlay][data-tactic="'+answerTo(id)+'"]');
      assert.equal(await target.getAttribute('data-tip'),'true');
      const symbol={fit:'★',risk:'!',stretch:'△'}[await target.getAttribute('data-grade')];
      assert(symbol && hint.includes(symbol) && (await target.innerText()).includes(symbol));
      if(dir)await page.screenshot({path:dir+'/'+label+'-defense.png'});
      await page.keyboard.press('Escape');
      await page.click('[data-act=skip]');
      await page.locator('.legendResult').waitFor();
      const final=await page.evaluate(async()=>{
        const {lastMatch,rng}=await(await import('/src/storage.js')).load('legendary');
        return {score:lastMatch.score,rng};
      });
      assert.deepEqual(final,{score:result.lastMatch.score,rng:result.rng});
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser?.close();await server.close();}
}

function measure(){
  const x=p=>(p.x-.5)*(726+p.y*124);
  const close=(a,b)=>Math.abs(x(a)-x(b))<12&&Math.abs(a.y-b.y)*132<21;
  const clubs=[11,12,13,14].map(towerEntry);
  for(const draw of draws){
    const metrics=[[0,0,0],[0,0,0]],counts=[];
    for(const club of clubs){
      const initial=start(club,draw);
      let state=initial,through=0;
      const shown=new Set();
      while(state.match){
        const c=planClip(state,'FAST',through);
        if(c.detailed && c.event.court.rivalSwitch)shown.add(c.index);
        state=c.next;through=c.through;
      }
      const game=state.lastMatch;
      const expected=game.events.filter(e=>e.court.rivalSwitch).length;
      assert.equal(shown.size,expected,'FAST switch count');
      for(const mode of ['SMART','CLUTCH']){
        let replay=initial,through=0;
        const seen=[];
        while(replay.match){
          const c=planClip(replay,mode,through);
          if(c.detailed && c.event.court.rivalSwitch)seen.push(c.index);
          replay=c.next;through=c.through;
        }
        assert.deepEqual(seen,[...shown],mode+' switches');
        assert.equal(replay.rng,state.rng);
      }
      counts.push(expected);
      for(const e of game.events){
        if(e.side!==1||e.court.rivalPlan!==draw[0]||e.type==='free')continue;
        const plain={...e,court:{...e.court,rivalPlan:undefined}};
        for(let i=0;i<10;i++)for(const [k,view] of [plain,e].entries()){
          const frame=courtFrame(view,.28+i*.04,null,game.sides);
          const players=frame.players.filter(p=>p.side===1);
          const holder=frame.holder&&frame.players.find(p=>p.id===frame.holder.id&&p.side===frame.holder.side);
          metrics[k][0]++;
          metrics[k][1]+=Number(players.some(a=>players.some(b=>a!==b&&close(a,b))));
          metrics[k][2]+=Number(!!holder&&frame.players.some(a=>holder!==a&&close(a,holder)));
        }
      }
    }
    console.log(draw.join('-'),counts,metrics.map(([n,a,b])=>[n,Math.round(1000*a/n)/10,Math.round(1000*b/n)/10]));
  }
}
if(process.argv.includes('--measure'))measure();else await watch();
