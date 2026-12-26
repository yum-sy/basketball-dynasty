// Render the same recorded finishes at mobile resolution. No debug layer in production.
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const dir=process.env.BD_RUN_SHOTS??'.local-data/motion';
await mkdir(dir,{recursive:true});
const server=await createServer({server:{port:0,hmr:false,host:'127.0.0.1'},logLevel:'error',
  plugins:[{name:'inspect-court',enforce:'pre',transform(code,id){
    if(id.endsWith('/src/art.js'))return code.replace('ellipse(c,bx,by,4,4,',`
      const subject=frame.players.find(p=>p.id===event?.playerId&&p.side===side);
      if(subject){
        const [px,py]=floorPoint(worldX(subject.x),subject.y);
        canvas.sample={x:(px-offset)*zoom,y:(py-top)*zoom,bx,by,pose:subject.move};
      }
      ellipse(c,bx,by,4,4,`);
  }}]});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
try{
  const p=await browser.newPage({viewport:{width:320,height:568}});
  await p.goto(server.resolvedUrls.local[0]);
  const {png,keys}=await p.evaluate(async()=>{
    const {arena}=await import('/src/art.js'),{command,createGame}=await import('/src/game.js');
    const {finishingMove}=await import('/src/showcase.js');
    const c=document.createElement('canvas');document.body.append(c);c.dataset.arena='match';c.style.cssText='position:fixed;top:0;left:0;width:320px;height:248px';
    const found=new Map();
    for(let i=1;i<=12;i++){
      const s=command({...createGame('legendary','DEN',i),phase:'tower',games:82,floor:15,opponent:i===1?'LAL':'GSW',opponentYear:i===1?2000:2015},'skip');
      const {events,sides}=s.lastMatch;
      for(const [index,e] of events.entries()){
        if(!e.shotType||e.court?.andOne||e.type==='block')continue;
        const m=e.type==="free"?"free":finishingMove(sides[e.side].find(p=>p.id===e.playerId),e.shotType);
        if(!m||found.has(m))continue;
        found.set(m,{last:e,events:events.slice(Math.max(0,index-1),index+1),sides});
      }
    }
    const out=document.createElement('canvas');
    const times=[.56,.61,.65,.68,.71,.77,.83,.9];
    out.width=88*times.length;out.height=found.size*84;
    const ctx=out.getContext('2d');ctx.fillStyle='#132735';ctx.fillRect(0,0,out.width,out.height);
    let row=0;
    for(const [key,match] of found){
      const camera={};
      for(const [i,t] of times.entries()){
        arena(c,match,t,{time:t*3000,camera,names:'none',routes:'off'});
        const {x,y,bx,by}=c.sample;
        if(![x,y,bx,by].every(Number.isFinite))throw Error(key+' nonfinite projection');
        ctx.drawImage(c,Math.round(x)-41,Math.round(y)-65,84,70,i*88,row*84,84,70);
        ctx.fillStyle='#fff';ctx.fillText(key+' '+t,i*88,row*84+81);
      }
      // Sample both sides of the release even if the playback skipped the
      // exact keyframe. Hand-to-flight distance must remain subpixel-close.
      for(const quarter of [1,3]){
        const frozen={...match,last:{...match.last,quarter}};
        const points=[];
        for(const t of [.679999,.68,.680001]){
          arena(c,frozen,t,{time:t*3000,camera:{},names:'none',routes:'off'});
          points.push(c.sample);
        }
        const [before,at,after]=points;
        for(const sample of [before,after]){
          if(Math.hypot(sample.bx-at.bx,sample.by-at.by)>1.6)throw Error(key+' detached release in Q'+quarter);
        }
      }
      row++;
    }
    return {png:out.toDataURL(),keys:[...found.keys()]};
  });
  assert.equal(keys.length,11);console.log(keys);
  await writeFile(dir+'/shots.png',Buffer.from(png.split(',')[1],'base64'));
}finally{await browser.close();await server.close();}
