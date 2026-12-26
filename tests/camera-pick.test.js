import assert from 'node:assert/strict';
import test from 'node:test';
import {arena} from '../src/art.js';
import {courtFrame} from '../src/choreography.js';

function surface(){
  const ctx={
    fillRect(){},save(){},restore(){},beginPath(){},closePath(){},moveTo(){},lineTo(){},
    fill(){},clip(){},scale(){},translate(){},
    drawImage(img,left,top,width){this.left=left;this.width=width;if(top<80)this.top=top;},
    measureText(){return {width:43};},
    fillText(label,x,y){this.labels.push([label,x,y]);},
  };
  return {getContext:()=>ctx,ctx,dataset:{arena:'match'},clientWidth:320,clientHeight:365};
}

test('called picks frame the off-ball roller through the turn, both ends and both lenses',()=>{
  const old=globalThis.document;globalThis.document={createElement:surface};
  try{
    const active=[['a','b','c','d','e'],['f','g','h','i','j']];
    const sides=active.map(team=>team.map(id=>({id,name:id})));
    for(const side of [0,1])for(const quarter of [1,3])for(const lensMode of ['broadcast','zoom']){
      const court={offense:'Pick and Roll',defense:'Switch',active,playCall:'Pick and Roll'};
      const event={side,quarter,type:'foul',playerId:active[side][0],defenderId:active[1-side][0],court};
      const canvas=surface(),camera={};
      for(let i=22;i<=71;i+=2){
        const t=i/100;
        canvas.ctx.labels=[];
        arena(canvas,{last:event,sides},t,{names:'key',playerName:x=>x,time:i*30,camera,lensMode,replay:true,reducedMotion:false});
        if(i<34)continue;
        const f=courtFrame(event,t,null,sides);
        const p=f.players.find(q=>q.screenPartner);
        const {left,width,labels,top}=canvas.ctx;
        const x=472+((quarter>2?1-p.x:p.x)-.5)*(726+124*p.y);
        assert(x-left>=14&&left+width-x>=14,'do not crop the screener');
        assert(labels.every(([, ,y])=>y>top+12),'no fallback label at top of stands');
      }
      assert(camera.route.some(s=>s.paths.some(q=>q.screenPartner)));
      assert(camera.route.some(s=>s.paths.some(q=>q.side!==side)));
      for(const options of [{routes:'off'},{reducedMotion:true}]){
        arena(canvas,{last:event,sides},.48,{camera,...options});
        assert.equal(camera.routeEvent,null);
      }
    }
  }finally{globalThis.document=old;}
});
