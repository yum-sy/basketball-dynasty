import test from 'node:test';
import assert from 'node:assert/strict';
import {courtFrame} from '../src/choreography.js';
import {finishingMove} from '../src/showcase.js';
import {rules} from '../src/rules.js';

const sides=['abcde','fghij'].map(ids=>[...ids].map((id,i)=>({
  id,pos:['PG','SG','SF','PF','C'][i],attributes:{ballHandling:i===0?90:60},ovr:70
})));
const active=sides.map(line=>line.map(p=>p.id));
const shot=(side,player,assist,offense,shotType)=>({
  side,quarter:1,type:'make',shotType,playerId:active[side][player],defenderId:active[1-side][player],
  assistId:assist?active[side][(player+1)%5]:null,court:{active,offense}
});
const shooter=(e,t)=>courtFrame(e,t,null,sides).players.find(p=>p.role==='shooter');

test('jumpers plant before takeoff for every position, offense and end',()=>{
  for(const side of [0,1])for(const player of [0,1,2,3,4])for(const assist of [false,true]){
    for(const offense of rules.offense)for(const shotType of ['midrange','threePoint']){
      const e=shot(side,player,assist,offense,shotType);
      const plant=shooter(e,assist&&offense==='Pick and Roll'?.65:.615);
      const launch=shooter(e,.68),hold=shooter(e,.75);
      assert(['snap','pull','set','fade'].includes(launch.move));
      assert.equal(launch.follow,0);
      assert.equal(launch.catch,0);
      assert.equal(launch.release,1);
      assert.equal(hold.follow,1);
      assert.equal(plant.lift,0);
      assert(launch.lift>0);
      assert(Math.hypot(plant.x-launch.x,plant.y-launch.y)<1e-8,[side,player,assist,offense,shotType].join(' '));
    }
  }
});

test('a pivot hooks a post finish but never a perimeter jumper, even in an old save',()=>{
  const center=sides[0][4];
  assert.equal(finishingMove(center,'post'),'hook');
  for(const shotType of ['midrange','threePoint']){
    assert.equal(finishingMove(center,shotType),'set');
    assert.equal(finishingMove(undefined,shotType),'set');
  }
});

test('guide hand follows each separate release, including a field goal plus bonus',()=>{
  const e=shot(1,2,false,'Isolation','midrange');
  e.type='free';
  e.court.freeThrows=[true,false,true];
  const span=.22/3;
  for(const t of [.68,.68+1.4*span,.68+2.4*span]){
    assert(shooter(e,t).follow<1e-8);
    assert(shooter(e,t+.22*span).follow>.999);
    assert.equal(shooter(e,t).lift,0);
  }
  e.court.freeThrows=[true];
  e.court.andOne=true;
  for(const [start,end] of [[.68*.60,.75*.60],[.60+.68*.40,.60+.74*.40]]){
    assert(shooter(e,start).follow<1e-8);
    assert(shooter(e,end).follow>.999);
  }
});

test('late pick-and-pop catch has room for both hands without delaying the shot clock',async()=>{
  const {playTimeline,timeAt}=await import('../src/watch-playback.js');
  for(const detailed of [true,false])for(const seconds of [2,22]){
    const e=shot(0,2,true,'Pick and Roll','threePoint');
    const clip={timeline:playTimeline(e,null,seconds,detailed)};
    const plain={timeline:playTimeline({...e,assistId:null},null,seconds,detailed)};
    for(const phase of [.54,.68,.9,1]){
      assert(Math.abs(timeAt(clip,phase)-timeAt(plain,phase))<1e-6);
    }
    assert(timeAt(clip,.68)-timeAt(clip,.65)>timeAt(plain,.68)-timeAt(plain,.65));
  }
});
