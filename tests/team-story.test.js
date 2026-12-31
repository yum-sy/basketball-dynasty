import test from 'node:test';
import assert from 'node:assert/strict';
import {bestLink,storyPlays} from '../src/team-story.js';
import {createGame,command} from '../src/game.js';
import {openingClass} from '../src/opening-class.js';

test('draft, training and replay use the same players, with no double-count on reload',()=>{
  let s=createGame('career','ATL',8400);
  for(let i=0;i<4&&s.roster.length<12;i++){
    s=openingClass(command(s,'draw',{machine:'general',count:Math.min(10,12-s.roster.length)})).next;
  }
  const trained=command(s,'train',{category:'shooting',team:true,intensity:'normal'});
  assert.ok(trained.nextGains.length);
  const after=command(JSON.parse(JSON.stringify(trained)),'skip');
  assert.equal(after.nextGains,undefined);
  const plays=storyPlays(after.lastMatch);
  assert.ok(plays.some(r=>r.from!=null&&r.to>r.from));
  assert.ok(plays.some(r=>r.passer&&r.count>=2));
  for(const r of plays){
    const e=after.lastMatch.events[r.index];
    if(r.passer)assert.equal(e.assistId,r.passer);
    if(r.key?.endsWith('Rebound')){
      assert.equal(e.rebounderId,r.id);
      assert.equal(e.reboundSide,0);
    }else if(['steal','block'].includes(r.key)){
      assert.equal(e.side,1);
      assert.equal(e.defenderId,r.id);
    }else{
      assert.equal(e.side,0);
      assert.equal(e.type,'make');
    }
  }
  assert.equal(after.coachTrail.length,1);
  assert.deepEqual(storyPlays(JSON.parse(JSON.stringify(after.lastMatch))),plays);
});
test('a missed shot cannot be credited as a training moment and the receiver cannot assist himself',()=>{
  const p={id:'a',attributes:{passing:85,threePoint:99}};
  const q={id:'b',attributes:{passing:70,threePoint:60}};
  assert.equal(bestLink([p,q],'Five Out','a').p,q);
  assert.equal(bestLink([p],'Five Out'),undefined);
  const m={sides:[[p,q]],newcomers:['a'],events:[{side:0,type:'miss',playerId:'a',shotType:'threePoint',court:{}}]};
  assert.deepEqual(storyPlays(m),[]);
});

test('a duo stays in game order between a debut and a training highlight',()=>{
  const roster=[{id:'A'},{id:'B'},{id:'C',attributes:{threePoint:84}}];
  const basket=(playerId,assistId)=>({court:{},side:0,type:'make',shotType:'threePoint',assistId,playerId});
  const m={sides:[roster],gains:[{id:'C',gains:{threePoint:82}}],newcomers:['A'],
    events:[basket('A','B'),basket('A','B'),basket('C','A')]};
  assert.deepEqual(storyPlays(m).map(r=>[r.index,r.from??r.count??'debut']),[[0,'debut'],[1,2],[2,82]]);
});
