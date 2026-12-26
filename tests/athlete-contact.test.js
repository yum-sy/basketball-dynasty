import test from 'node:test';
import assert from 'node:assert/strict';
import {athletePose} from '../src/athlete.js';

const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

test('a crossover changes hands through zero without popping to the strong side',()=>{
  for(const motion of ['sprint','handle','idle']){
    let prev;
    for(let i=0;i<=80;i++){
      const hand=1-i/40;
      const body={cycle:i/80,running:.8,carrier:true,hand,crossover:1-hand*hand,dribble:Math.abs(hand)};
      const rig=athletePose(motion,body);
      if(prev)assert(gap(prev.ball,rig.ball)<.5);
      if(!hand){
        assert.deepEqual(rig.ball,[0,-3]);
        assert(rig.feet[1][2][0]-rig.feet[0][2][0]>=9);
      }
      prev=rig;
    }
  }
});

test('defenders shift to the loaded leg, brace with a wider base and never cross feet',()=>{
  const posed=shift=>athletePose('defend',{shift,brace:.85,running:.9,cycle:.25});
  const left=posed(-1),right=posed(1);
  assert(right.chest[0]-left.chest[0]>5);
  for(const rig of [left,right]){
    assert(rig.hip[1]>-8);
    assert(rig.feet[1][2][0]-rig.feet[0][2][0]>10);
    assert(rig.hip[0]>rig.feet[0][2][0]&&rig.hip[0]<rig.feet[1][2][0]);
  }
});

test('rebound is high-pointed and secured between both hands on either side',()=>{
  for(const side of [-1,1]){
    let last;
    for(let i=0;i<=80;i++){
      const secure=i/80;
      const rig=athletePose('rebound',{reach:1-secure,secure,boardSide:side+(1-side)*secure});
      if(i===0)assert.deepEqual(rig.ball,[4*side,-30]);
      if(i===80)assert.deepEqual(rig.ball,[6,-16]);
      if(last)assert(gap(rig.ball,last)<.55);
      for(const [shoulder,elbow,wrist] of rig.arms){
        assert(gap(wrist,rig.ball)<3.7);
        assert(gap(shoulder,elbow)<=6.401&&gap(wrist,elbow)<=6.401);
      }
      last=rig.ball;
    }
  }
});

test('a screen keeps forearms in, a seal widens them, a losing rebounder lowers both hands',()=>{
  const screen=athletePose('screen',{brace:.75});
  const seal=athletePose('boxOut',{brace:.75});
  const empty=athletePose('rebound',{reach:0,land:.8,boardSide:1});
  for(const i of [0,1]){
    assert(Math.abs(screen.arms[i][2][0]-screen.chest[0])<2);
    assert(Math.abs(seal.arms[i][2][0]-seal.chest[0])>9);
    assert(empty.arms[i][2][1]>empty.chest[1]+6);
  }
});

test('two-motion and quick shooters vary their dip without losing either hand',()=>{
  const pose=(rhythm,r)=>athletePose('shoot',{move:'pull',rhythm,release:r,gather:1-r,follow:0});
  assert(pose(-1,0).hip[1]>pose(1,0).hip[1]+1);
  for(const rhythm of [-1,1])for(let i=0;i<=100;i++){
    const rig=pose(rhythm,i/100);
    assert(gap(rig.ball,rig.arms[0][3])<4.5);
    assert(gap(rig.ball,rig.arms[1][2])<3.7);
  }
});
