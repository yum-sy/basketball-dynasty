import test from 'node:test';
import assert from 'node:assert/strict';
import {playTimeline,timeAt,progressAt} from '../src/watch-playback.js';

test('readable rebound does not stretch the shot, change a free throw or slow a block',()=>{
  for(const type of ['miss','offReb','free','block']){
    const e={type,side:0,quarter:1,shotType:'midrange',court:type==='free'?{freeThrows:[true,false]}:{}};
    const clean={timeline:playTimeline(e,null,12,true)};
    const attempt={...e,rebounderId:'c',reboundSide:type==='offReb'?0:1};
    const full={timeline:playTimeline(attempt,null,12,true)};
    const fast={timeline:playTimeline(attempt,null,12,false)};
    for(const t of [.54,.68,.79,.9])assert.equal(timeAt(full,t),timeAt(clean,t));
    const rim=timeAt(full,.9);
    assert.equal(timeAt(full,1)-rim,type==='block'?270:500);
    assert(timeAt(fast,1)-timeAt(fast,.9)<timeAt(full,1)-rim);
    if(type!=='block')assert.equal(+progressAt(full,rim+250).toFixed(5),.95);
  }
});

test('an outlet releases from chest height without rewinding the catch',async()=>{
  const {athletePose}=await import('../src/athlete.js');
  for(let i=0;i<30;i++){
    const rig=athletePose('idle',{outlet:true,secure:1-i/30});
    for(const arm of rig.arms)assert(arm[2][1]>-18);
  }
});
