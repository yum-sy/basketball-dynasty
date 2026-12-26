import assert from 'node:assert/strict';
import test from 'node:test';
import {athletePose} from '../src/athlete.js';
import {athleteBall,sprite} from '../src/art.js';

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const moves=['set','pull','snap','fade','hook','hammerUp','wind','hammer','scoop','floater'];

test('the wrist stays on the ball through extension and both arms remain in reach',()=>{
  for(const move of moves){
    let previous;
    for(let i=0;i<=100;i++){
      const r=i/100;
      const rig=athletePose('shoot',{move,shooting:true,gather:1-r,release:r,t:.615+.065*r});
      for(const [shoulder,elbow,wrist] of rig.arms){
        assert.ok(distance(shoulder,elbow)<=6.401,move+' shoulder');
        assert.ok(distance(elbow,wrist)<=6.401,move+' forearm');
      }
      assert.ok(distance(rig.ball,rig.arms[1][2])<=3.7,move+' wrist');
      if(previous)assert.ok(distance(rig.ball,previous)<.6,move+' extension');
      previous=rig.ball;
    }
  }
});

test('defenders shuffle without crossing feet, free throws remain planted, and hook protects the ball',()=>{
  for(let i=0;i<60;i++){
    const cycle=i/60;
    for(const stance of ['press','defend','anchor','steal']){
      const {feet}=athletePose(stance,{running:1,cycle});
      assert.ok(feet[0][2][0]<=-3&&feet[1][2][0]>=3);
    }
    const {feet}=athletePose('shoot',{free:true,release:cycle,gather:1-cycle,cycle,running:1});
    assert.deepEqual(feet.map(p=>p[2]),[[-3,-1.5],[3,-1.5]]);
  }
  const hook=athletePose('shoot',{move:'hook',release:1});
  assert.ok(hook.chest[0]<hook.hip[0]&&hook.arms[0][2][0]<hook.chest[0]-8);
  assert.ok(hook.feet[1][1][1]<hook.hip[1]);
  const snap=athletePose('shoot',{move:'snap',release:1,t:.72});
  assert.ok(snap.arms[1][3][1]>snap.arms[1][2][1]);
});

test('drawing a mirrored shooter matches the independently calculated airborne release',()=>{
  const c={save(){},restore(){},translate(){},scale(){},fillRect(){}};
  for(const move of moves)for(const gait of ['creator','pivot'])for(const facing of [-1,1]){
    const body={role:'shooter',move,release:1,t:.68,gait,shooting:true};
    const pos=sprite(c,50,62,'seed','#ffffee',0,1.2,'shoot',facing,2020,move,1,
      {...body,cycle:.2,running:.8,carrier:true});
    const held=athleteBall(50,62,'seed',1.2,'shoot',facing,body);
    assert.deepEqual(pos,held);
    const flipped=athleteBall(50,62,'seed',1.2,'shoot',-facing,body);
    assert.equal(held[0]+flipped[0],100);
    assert.equal(held[1],flipped[1]);
  }
});
