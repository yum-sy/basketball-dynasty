// Replay the very same saved play twice with player labels off. Top row omits
// the identity field, bottom row uses the match log as recorded.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium,webkit} from '@playwright/test';
import {createServer} from 'vite';
import {identities} from '../src/identity.js';

const dir=process.env.BD_RUN_SHOTS;
if(dir)await mkdir(dir,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
let browser;
try{
  await server.listen();
  const apple=process.env.WEBKIT==='1';
  browser=await (apple?webkit:chromium).launch(!apple&&process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  for(const {id} of identities){
    const page=await browser.newPage({viewport:apple?{width:375,height:667}:{width:320,height:568},hasTouch:true});
    page.setDefaultTimeout(10000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator('.entryGate').waitFor();
    const {index,result}=await page.evaluate(async id=>{
      const {command,createGame}=await import('/src/game.js');
      const {identityPlan}=await import('/src/identity-plan.js');
      const {setPref}=await import('/src/preferences.js');
      const {save}=await import('/src/storage.js');
      for(const key of ['stop','routes','names'])setPref(key,key==='names'?'none':'off','legendary');
      const club=createGame('legendary','DEN',11);
      // Hold roster, opponents and RNG fixed across philosophies.
      club.identity={id,level:1};
      const start=command(identityPlan(club,id).next,'startMatch');
      const result=command(start,'skip').lastMatch.score;
      const {planClip}=await import('/src/watch-playback.js');
      for(let state=start;state.match;){
        const c=planClip(state,'FAST');
        const e=c.event;
        if(c.detailed && (e.shotType || id==='press') && e.court.styleId===id && ['make','miss','steal','block'].includes(e.type) &&
           (id!=='ace'||e.court.styleAce===e.playerId) && (id!=='bench'||e.court.styleCrew.includes(e.playerId)) &&
           (id!=='arc'||e.shotType==='threePoint') && (id!=='motion'||e.assistId) && (id!=='towers'||e.side===0)){
          await save(state);
          return {index:c.index,result};
        }
        state=c.next;
      }
      throw Error('No matching possession for '+id);
    },id);
    await page.goto(server.resolvedUrls.local[0]+'#legendary/match');
    await page.reload();
    await page.locator('.live-match').waitFor();
    await page.click('[data-act=play]');
    await page.waitForFunction(i=>{
      const d=document.querySelector('.live-match')?.dataset;
      return Number(d?.watchEvent)===i && d.watchDetailed==='true' && Number(d.watchProgress)>.31;
    },index);
    await page.click('[data-act=play]');
    if(dir)await page.screenshot({path:dir+'/'+id+'-paused.png'});
    const {shot,style,deltas,strip}=await page.evaluate(async saveImage=>{
      const {arena}=await import('/src/art.js');
      const state=await (await import('/src/storage.js')).load('legendary');
      const {match}=(await import('/src/watch-playback.js')).planClip(state,'FAST').next;
      const live=document.querySelector('[data-arena=match]');
      const canvas=live.cloneNode(false);
      canvas.style.cssText='position:fixed;left:-2000px;width:'+live.clientWidth+'px;height:'+live.clientHeight+'px';
      document.body.append(canvas);
      const plain=structuredClone(match);
      delete plain.last.court.styleId;
      const frames=[.28,.4,.52,.64];
      const strip=document.createElement('canvas');
      const prior=[],deltas=[];
      for(const [row,view] of [plain,match].entries()){
        const camera={};
        for(const [col,p] of frames.entries()){
          arena(canvas,view,p,{time:p*2100,camera,names:'none',routes:'off'});
          const {width:w,height:h}=canvas;
          if(!row&&!col){strip.width=w*frames.length;strip.height=h*2;}
          strip.getContext('2d').drawImage(canvas,w*col,h*row);
          const pixels=new Uint32Array(canvas.getContext('2d').getImageData(0,0,w,h).data.buffer);
          if(!row)prior.push(pixels);
          else deltas.push(pixels.reduce((n,v,i)=>n+(v!==prior[col][i]),0));
        }
      }
      return {shot:match.last.shotType,style:match.last.court.styleId,deltas,strip:saveImage?strip.toDataURL().split(',')[1]:null};
    },!!dir);
    if(dir)await writeFile(dir+'/'+id+'.png',Buffer.from(strip,'base64'));
    console.log(id,index,shot,deltas);
    assert.equal(style,id);
    assert(deltas.filter(n=>n>100).length>=2,id+' needs visible movement in multiple frames');
    await page.click('[data-act=skip]');
    await page.locator('.legendResult').waitFor();
    const final=await page.evaluate(async()=>(await (await import('/src/storage.js')).load('legendary')).lastMatch.score);
    assert.deepEqual(final,result,id+' playback must preserve the simulated score');
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{await browser?.close();await server.close();}
