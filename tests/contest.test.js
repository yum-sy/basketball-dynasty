import test from 'node:test';
import assert from 'node:assert/strict';
import {applyContest} from '../src/contest.js';
import {courtFrame} from '../src/choreography.js';
import {command,createGame} from '../src/game.js';
import {assemble} from '../src/league.js';

test('a distant opponent cannot warp into an uncontested rebound',()=>{
  const event={type:'offReb',side:0,reboundSide:0,rebounderId:'w'};
  const lineup=[{side:0,id:'w',x:.89,y:.56},{side:1,id:'far',x:.41,y:.55}];
  const players=structuredClone(lineup);
  applyContest({players,event,t:.95,side:0,shot:'inside',ball:{x:.95,y:.5},atRelease:()=>lineup});
  assert.deepEqual(players[1],lineup[1]);
  assert.equal(players[0].boardWeight,1);
});

test('physical screens plant the feet while the defender loads and recovers',()=>{
  const players=[{side:0,id:'pick',x:.7,y:.5,pose:'screen'},{side:1,id:'g',x:.72,y:.5,role:'defender'}];
  const at=t=>{
    const current=structuredClone(players);
    applyContest({players:current,side:0,t});
    return current;
  };
  assert.deepEqual(at(.34)[0],at(.49)[0]);
  assert(at(.4)[0].brace>.5 && at(.4)[1].brace>.8);
  assert(at(.45)[1].shift<at(.32)[1].shift);
  assert(at(.45)[1].shift<at(.62)[1].shift);
});

test('recorded winners own the ball through landing, with a stable challenger on both ends',()=>{
  for(const mode of ['legendary','career']){
    const state=createGame(mode,'DEN',11);
    if(mode==='career')state.roster=assemble(state,state.team,state.season);
    else Object.assign(state,{games:82,phase:'tower',floor:15,opponent:'GSW',opponentYear:2015});
    const {events,sides}=command(state,'skip').lastMatch;
    const snapshot=structuredClone(events);
    const outcomes=new Set();
    for(const [i,e] of events.entries()){
      if(!e.rebounderId||e.type==='block'||e.court?.andOne)continue;
      const at=t=>courtFrame(e,t,events[i-1],sides);
      const end=at(1),jump=at(.95),fall=at(.98);
      const rival=f=>f.players.find(p=>p.boardSide&&!p.boardWinner);
      const won=f=>f.players.find(p=>p.boardWinner);
      assert.equal(won(jump).id,e.rebounderId);
      assert.equal(won(jump).side,e.reboundSide);
      assert.equal(won(jump).boardWeight,1);
      assert.equal(won(end).secure,1);
      assert.equal(won(end).lift,0);
      assert.equal(end.ball.x,won(end).x);
      assert.equal(end.ball.y,won(end).y);
      assert.equal(rival(jump)?.id,rival(fall)?.id);
      if(rival(jump)){
        assert(won(jump).lift>rival(jump).lift);
        assert(Math.abs(rival(jump).x-won(jump).x)>.02);
      }
      assert.deepEqual(end,at(1));
      outcomes.add(e.reboundSide===e.side?'second chance':'outlet');
    }
    assert.equal(outcomes.size,2);
    assert.deepEqual(events,snapshot);
  }
});
