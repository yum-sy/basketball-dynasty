import test from 'node:test';
import assert from 'node:assert/strict';
import {courtFrame} from '../src/choreography.js';

const active=[['a','b','c','d','e'],['f','g','h','i','j']];
const sides=active.map(ids=>ids.map((id,i)=>({id,pos:['PG','SG','SF','PF','C'][i],ovr:80,attributes:{}})));
const base={quarter:1,side:0,playerId:'a',assistId:'d',defenderId:'f',type:'make',shotType:'threePoint',court:{active,offense:'Pick and Roll'}};
const view=(e,t)=>courtFrame(e,t,null,sides);
const shooter=f=>f.players.find(p=>p.role==='shooter');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);

test('a pass leads its receiver without reversing to follow the rolling player',()=>{
  for(const shotType of ['threePoint','layup']){
    const e={...base,shotType};
    const start=view(e,.51),end=view(e,.65);
    near(start.players.find(p=>p.id===e.assistId).pass,1);
    near(shooter(end).catch,1);
    near(shooter(end).lift,0);
    near(shooter(end).release,0);
    for(const fraction of [.125,.25,.5,.75,.9]){
      const f=view(e,.51+.14*fraction);
      assert.equal(f.phase,'pass');
      for(const key of ['x','y'])near(f.ball[key],start.ball[key]+fraction*(end.ball[key]-start.ball[key]));
    }
  }
});

test('gather, release, follow-through and landing are continuous on either end',()=>{
  for(const side of [0,1])for(const shotType of ['threePoint','dunk','post','midrange','layup']){
    const e={...base,shotType,side,court:{...base.court,active:side?[active[1],active[0]]:active}};
    const release=view(e,.68);
    assert.equal(release.grip.weight,1);
    assert.equal(release.grip.side,side);
    near(shooter(release).release,1);
    assert.ok(shooter(release).lift>0);
    assert.equal(view(e,.71).grip.airborne,shotType!=='dunk');
    const landing=shotType==='dunk'?.97:shotType==='layup'?.904:.874;
    near(shooter(view(e,landing)).land,1);
    near(shooter(view(e,landing)).lift,0);
    near(shooter(view(e,1)).land,0);
    const rim=view(e,.90);
    near(rim.ball.x,side?.047:.953);
    near(rim.ball.z,.16);
    assert.equal(rim.grip,null);
    for(const time of [.65,.68,.90]){
      const a=view(e,time-1e-8),b=view(e,time+1e-8);
      for(const key of ['x','y','z'])near(a.ball[key],b.ball[key]);
    }
  }
});

test('free throws plant feet, reset between attempts and remap and-one anchors',()=>{
  const e={...base,type:'free',assistId:null,court:{active,freeThrows:[true,false,true]}};
  const player=shooter(view(e,.56));
  for(const t of [.61,.68,.76,.84,.89]){
    const f=view(e,t);
    near(shooter(f).x,player.x);
    assert.ok(f.players.every(p=>!p.lift && p.pose!=='contest'));
  }
  for(const t of [.68,.68+.22*1.4/3,.68+.22*2.4/3]){
    const f=view(e,t);
    near(f.grip.at,t);
    near(f.grip.weight,1);
    near(shooter(f).release,1);
  }
  const bonus={...e,court:{active,freeThrows:[true],andOne:true}};
  near(view(bonus,.425).grip.at,.60*.68);
  near(view(bonus,.88).grip.at,.60+.40*.68);
});
