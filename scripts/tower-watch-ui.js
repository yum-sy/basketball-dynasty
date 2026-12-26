// Observe all eight historical play styles in a real post-season save. Only
// the opponent and its eligible floor vary. Run with WEBKIT=1 for the second phone size,
// BD_RUN_SHOTS=... to keep the court comparisons or --measure for spacing.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium,webkit} from '@playwright/test';
import {createServer} from 'vite';
import {command,createGame} from '../src/game.js';
import {draftOptions} from '../src/run-plan.js';
import {towerCandidates} from '../src/tower.js';
import {legendarySeasons} from '../src/legend-rosters.js';
import {planClip} from '../src/watch-playback.js';
import {courtFrame} from '../src/choreography.js';
import {exportSave} from '../src/storage.js';

const draws=[
  ['triangle','CHI',1995],['split','GSW',2016],['showtime','LAL',1986],
  ['post','PHI',1966],['swing','SAS',2013],['drive','MIL',2020],
  ['spread','BOS',2023],['press','OKC',2024]
];

function towerEntry(seed){
  let club=createGame('legendary','DEN',seed);
  for(let game=0;game<82;game++){
    const [id]=draftOptions(club);
    if(id)club=command(club,'chooseIdentity',{id});
    club=command(club,'skip');
    const choice=['teamPractice','growth','prospectCamp','tactics','recover','heal'].find(key=>club.reward.offers.includes(key));
    club=command(club,'reward',{choice});
  }
  assert.equal(club.phase,'tower');
  return command(club,'enterTower');
}

function fixture(club,[,opponent,opponentYear]){
  const floor=[7,10,13,4,1].find(n=>towerCandidates(legendarySeasons,n)
    .some(r=>r.team===opponent&&r.year===opponentYear));
  assert(floor,'Missing tower season '+opponent+opponentYear);
  return command({...club,floor,opponent,opponentYear,towerDraw:undefined},'startMatch');
}

function possession(e,id){
  return e.court.rivalStyle===id && e.side===Number(id!=='press') &&
    (e.type!=='free'||e.court.andOne) && (e.shotType||e.type==='steal');
}

function signature(e,id){
  if(!possession(e,id))return false;
  if(id==='split')return e.shotType==='threePoint' && !!e.assistId;
  if(id==='spread')return e.shotType==='threePoint';
  if(id==='swing'||id==='triangle')return !!e.assistId;
  if(id==='drive'||id==='showtime')return ['layup','inside','dunk'].includes(e.shotType);
  if(id==='press')return e.court.defense==='Full Court Press';
  return true;
}

async function watch(){
  const club=towerEntry(11);
  const dir=process.env.BD_RUN_SHOTS;
  if(dir)await mkdir(dir,{recursive:true});
  const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  let browser;
  try{
    await server.listen();
    const apple=process.env.WEBKIT==='1';
    browser=await (apple?webkit:chromium).launch(!apple&&process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
    const base=server.resolvedUrls.local[0];
    for(const draw of draws){
      const [id,team,year]=draw;
      const start=fixture(club,draw);
      const result=command(start,'skip');
      let state=start;
      while(state.match){
        const c=planClip(state,'FAST');
        if(c.detailed && c.next.match && signature(c.event,id) && c.event.type!=='free')break;
        state=c.next;
      }
      assert(state.match,'FAST did not feature '+id);
      const clip=planClip(state,'FAST');
      const page=await browser.newPage({viewport:apple?{width:375,height:667}:{width:320,height:568},hasTouch:true});
      page.setDefaultTimeout(10000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(base);
      await page.locator('.entryGate').waitFor();
      await page.evaluate(async ({snapshot,apple})=>{
        if(apple)localStorage.setItem('bd-language','en');
        const {setPref}=await import('/src/preferences.js');
        const {save,importSave}=await import('/src/storage.js');
        for(const key of ['stop','routes','names'])setPref(key,key==='names'?'none':'off','legendary');
        await save(importSave(snapshot));
      },{snapshot:exportSave(state),apple});
      await page.goto(base+'#legendary/match');
      await page.reload();
      await page.locator('.live-match').waitFor();
      const label=await page.locator('.live-match .score>div:last-child>span').evaluate(el=>({
        text:el.textContent,visible:el.scrollWidth<=el.clientWidth+1
      }));
      assert.deepEqual(label,{text:'’'+String(year).slice(-2)+' '+team,visible:true});
      await page.click('[data-act=play]');
      await page.waitForFunction(index=>{
        const d=document.querySelector('.live-match')?.dataset;
        return Number(d?.watchEvent)===index && d.watchDetailed==='true' && Number(d.watchProgress)>.32;
      },clip.index);
      await page.click('[data-act=play]');
      if(dir)await page.screenshot({path:dir+'/'+id+'-paused.png'});
      const {actual,deltas,strip}=await page.evaluate(async saveImage=>{
        const {arena}=await import('/src/art.js');
        const state=await (await import('/src/storage.js')).load('legendary');
        const {match}=(await import('/src/watch-playback.js')).planClip(state,'FAST').next;
        const live=document.querySelector('[data-arena=match]');
        const palette=getComputedStyle(live);
        const colors=['--home','--away'].map(k=>palette.getPropertyValue(k).trim());
        const canvas=live.cloneNode(false);
        canvas.style.cssText='position:fixed;left:-2000px;width:'+live.clientWidth+'px;height:'+live.clientHeight+'px';
        document.body.append(canvas);
        const plain=structuredClone(match);
        delete plain.last.court.rivalStyle;
        const frames=[.28,.4,.52,.64];
        const strip=document.createElement('canvas');
        const prior=[],deltas=[];
        // Same clock, players, shot and own philosophy. The top row disables
        // only the rival's routes. The bottom shows the recorded sequence.
        for(const [row,view] of [plain,match].entries()){
          const camera={};
          for(const [col,p] of frames.entries()){
            arena(canvas,view,p,{time:p*2100,camera,colors,names:'none',routes:'off',floor:state.floor});
            const {width:w,height:h}=canvas;
            if(!row&&!col){strip.width=w*frames.length;strip.height=h*2;}
            strip.getContext('2d').drawImage(canvas,w*col,h*row);
            const pixels=new Uint32Array(canvas.getContext('2d').getImageData(0,0,w,h).data.buffer);
            if(!row)prior.push(pixels);
            else deltas.push(pixels.reduce((n,v,i)=>n+(v!==prior[col][i]),0));
          }
        }
        return {actual:match.last.court.rivalStyle,deltas,strip:saveImage?strip.toDataURL().split(',')[1]:null};
      },!!dir);
      if(dir)await writeFile(dir+'/'+id+'.png',Buffer.from(strip,'base64'));
      console.log(team,year,id,clip.index,clip.event.shotType,deltas);
      assert.equal(actual,id);
      assert(deltas.filter(n=>n>100).length>=2,id+' needs visible movement in multiple frames');
      await page.click('[data-act=skip]');
      await page.locator('.legendResult').waitFor();
      const final=await page.evaluate(async()=>{
        const {lastMatch,rng}=await (await import('/src/storage.js')).load('legendary');
        return {score:lastMatch.score,rng};
      });
      assert.deepEqual(final,{score:result.lastMatch.score,rng:result.rng},id+' playback must preserve the game');
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser?.close();await server.close();}
}

// Heuristic silhouette overlap in normal court coordinates, not a human
// identification score. Compare the exact same event with or without routes.
function measure(){
  const x=p=>(p.x-.5)*(726+p.y*124);
  const close=(a,b)=>Math.abs(x(a)-x(b))<12 && Math.abs(a.y-b.y)*132<21;
  const clubs=[11,12,13,14].map(towerEntry);
  for(const draw of draws){
    const [id]=draw;
    const metrics=[[0,0,0],[0,0,0]],features=[];
    for(const club of clubs){
      let state=fixture(club,draw),through=0;
      const halves=[0,0];
      while(state.match){
        const c=planClip(state,'FAST',through);
        if(c.detailed&&signature(c.event,id))halves[Number(c.event.quarter>2)]++;
        through=c.through;
        state=c.next;
      }
      features.push(halves);
      const game=state.lastMatch;
      for(const e of game.events){
        if(!possession(e,id)||e.type==='free')continue;
        const plain={...e,court:{...e.court,rivalStyle:undefined}};
        for(let i=0;i<10;i++)for(const [k,view] of [plain,e].entries()){
          const frame=courtFrame(view,.28+i*.04,null,game.sides);
          const players=frame.players.filter(a=>a.side===1);
          const holder=frame.holder&&frame.players.find(a=>a.id===frame.holder.id&&a.side===frame.holder.side);
          metrics[k][0]++;
          metrics[k][1]+=Number(players.some(a=>players.some(b=>a!==b&&close(a,b))));
          metrics[k][2]+=Number(!!holder&&frame.players.some(a=>holder!==a&&close(a,holder)));
        }
      }
    }
    console.log(id,features,metrics.map(([n,a,b])=>[n,Math.round(1000*a/n)/10,Math.round(1000*b/n)/10]));
  }
}

if(process.argv.includes('--measure'))measure();
else await watch();
