import assert from 'node:assert/strict';
import test from 'node:test';
import {legendaryPool,legendarySeasons} from '../src/legend-rosters.js';
import {finishingMove,playerStyle} from '../src/showcase.js';
import {athletePose} from '../src/athlete.js';
import {courtFrame} from '../src/choreography.js';
import {command,createGame} from '../src/game.js';
import {assemble} from '../src/league.js';

const jumpers=new Set(['set','pull','fade','snap']);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

test('every historical card uses perimeter form for threes and midrange, not a rim finish',()=>{
  const styles=new Set(),forms=new Set();
  for(const team of new Set(legendarySeasons.map(r=>r.team))){
    for(const player of legendaryPool(team)){
      const gait=playerStyle(player);
      styles.add(gait);
      for(const shot of ['midrange','threePoint']){
        const move=finishingMove(player,shot,gait);
        assert(jumpers.has(move),player.id+' '+shot+' '+move);
        forms.add(move);
      }
      for(const shot of ['layup','inside','dunk']){
        const move=finishingMove(player,shot,gait);
        assert(move&&!jumpers.has(move),player.id+' '+shot+' '+move);
      }
    }
  }
  assert.deepEqual(forms,jumpers);
  assert.deepEqual(styles,new Set(['creator','shooter','slasher','power','pivot']));
});

test('both hands cradle a jumper through its rise, then only the shooting wrist folds',()=>{
  for(const move of jumpers){
    for(let i=0;i<=40;i++){
      const release=i/40;
      const {arms:[guide,shoot],ball}=athletePose('shoot',{move,shooting:true,release,gather:1-release,follow:0});
      assert(guide[2][0]<ball[0]&&shoot[2][0]>ball[0],move+' wrist positions');
      assert(distance(guide[3],ball)<4.5&&distance(shoot[2],ball)<4,move+' contact');
      assert(shoot[2][1]>ball[1],move+' support from below');
    }
    const after=athletePose('shoot',{move,release:1,shooting:true,follow:1});
    const [guide,shoot]=after.arms;
    assert(distance(guide[2],after.ball)>6,move+' separation');
    assert(shoot[3][1]>shoot[2][1],move+' wrist snap');
  }
});

test('live jumpers release between both hands on either end and blend from the catch',()=>{
  const directions=new Set();
  let catches=0;
  for(const mode of ['career','legendary']){
    const s=createGame(mode,'DEN',7);
    if(mode==='career')s.roster=assemble(s,s.team,s.season);
    else Object.assign(s,{phase:'tower',games:82,floor:15,opponent:'GSW',opponentYear:2015});
    s.tactics.offense='Motion Offense';
    const {events,sides}=command(s,'skip').lastMatch;
    for(const [i,e] of events.entries()){
      if(e.type==='free'||!['midrange','threePoint'].includes(e.shotType))continue;
      const pose=t=>{
        const f=courtFrame(e,t,events[i-1],sides);
        const p=f.players.find(p=>p.side===e.side&&p.id===e.playerId);
        return athletePose(p.shooting?'shoot':p.pose??'idle',{...p,t,running:.4,cycle:.2,
          carrier:f.holder?.id===p.id,hand:1,dribble:Math.min(1,Math.max(0,(f.ball.z-.025)/.05))});
      };
      const release=pose(.68);
      directions.add(e.side+':'+(e.quarter>=3));
      assert(distance(release.arms[0][3],release.ball)<4.5);
      assert(distance(release.arms[1][2],release.ball)<4);
      if(e.assistId&&e.court.offense==='Motion Offense'){
        const before=pose(.55999),caught=pose(.56),load=pose(.56001);
        assert(distance(before.ball,caught.ball)<1,'ball jumped on stance change');
        for(const j of [0,1])assert(distance(before.arms[j][2],caught.arms[j][2])<1,'wrist jumped on stance change');
        assert(distance(caught.ball,load.ball)<.1,'ball jumped after catch');
        for(const j of [0,1])assert(distance(caught.arms[j][2],load.arms[j][2])<.1,'wrist jumped after catch');
        catches++;
      }
    }
  }
  assert.equal(directions.size,4);
  assert(catches>0);
});
