import test from 'node:test';
import assert from 'node:assert/strict';
import {courtFrame,dribbleTroughs} from '../src/choreography.js';
import {shotRhythm} from '../src/showcase.js';

const sides=['abcde','fghij'].map(line=>[...line].map((id,i)=>({
  id,pos:['PG','SG','SF','PF','C'][i],height:180+i*9,
  attributes:{speed:94-i*10,ballHandling:90-i*8,offBallMovement:99-i*5,threePoint:96-i*4}
})));
const active=sides.map(line=>line.map(p=>p.id));
const view=(side,i,t,offense='Isolation',assistId=null)=>courtFrame({
  type:'make',quarter:1,shotType:'threePoint',side,playerId:active[side][i],assistId,
  court:{active,offense},defenderId:active[1-side][0]
},t,null,sides);
const player=f=>f.players.find(p=>p.role==='shooter');

test('a shooter’s own cadence varies inside the same shot form without moving release or arrival',()=>{
  const slow=shotRhythm(sides[0][4],'set','shooter');
  const quick=shotRhythm(sides[0][0],'set','shooter');
  assert(quick-slow>.5);
  assert.equal(shotRhythm(null,'set'),0);
  for(const side of [0,1]){
    const a=player(view(side,0,.651)),b=player(view(side,4,.651));
    assert.equal(a.move,b.move);
    assert(a.release>b.release+.15);
    for(const i of [0,4]){
      assert.equal(player(view(side,i,.68)).release,1);
      assert.equal(view(side,i,.90).ball.z,.16);
    }
  }
});

test('crossovers pass under the body twice at floor contact and clear the gather on both ends',()=>{
  for(const side of [0,1]){
    const sign=side?-1:1;
    for(const [i,t] of dribbleTroughs.slice(1).entries()){
      const f=view(side,0,t);
      assert(Math.abs(f.handOffset)<1e-8);
      assert(Math.abs(player(f).crossover-1)<1e-8);
      assert(Math.abs(f.ball.z-.025)<1e-8);
      for(const d of [-1,1]){
        const next=view(side,0,t+d*.03);
        assert(next.ball.z>f.ball.z);
        assert.equal(Math.sign(next.handOffset)*sign,i?d:-d);
      }
    }
    assert.equal(view(side,0,.56).handOffset,sign);
    assert.equal(player(view(side,0,.56)).crossover,0);
    const pass=view(side,1,.55,'Pick and Roll',active[side][0]);
    assert.equal(pass.phase,'pass');
    assert(pass.players.every(p=>p.crossover===0));
  }
});
