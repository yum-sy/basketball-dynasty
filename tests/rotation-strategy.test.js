import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame} from '../src/game.js';
import {projectedMinutes,rotationStrategies} from '../src/rotation-strategy.js';

test('presets allocate regulation minutes across eligible rosters and preserve subsequent edits',()=>{
  const s=createGame('legendary','ATL',4);
  for(const strategy of rotationStrategies){
    for(let n=5;n<=12;n++){
      const players=s.roster.slice(0,n);
      const minutes=Object.values(projectedMinutes({...s,roster:players},strategy));
      assert.equal(minutes.reduce((sum,m)=>sum+m,0),240);
      assert(minutes.every(m=>m>=0 && m<=48));
    }
  }
  let team=command(s,'rotationStrategy',{strategy:'deep'});
  const id=team.roster[0].id;
  team=command(team,'rotation',{id,minutes:18});
  team=command(team,'rotationStrategy',{benchOffense:'Five Out'});
  assert.equal(projectedMinutes(team)[id],18);
  const start=command(team,'startMatch');
  assert.equal(start.match.sides[0][0].minutes,18);
  const change=command(start,'rotationStrategy',{strategy:'starters'});
  assert.equal(change.match.sides[0][0].minutes,38);
  assert.equal(change.benchOffense,'Five Out');
});

test('actual minutes, staggered anchors and bench play calls reflect the selected scheme',()=>{
  const team=createGame('legendary','ATL',4);
  function play(strategy){
    return command(command(team,'rotationStrategy',{strategy,benchOffense:'Five Out'}),'skip').lastMatch;
  }
  const total=m=>m.starters[0].reduce((sum,id)=>sum+m.box[0][id].seconds,0);
  assert(total(play('starters'))>total(play('deep'))+30*60);
  const m=play('stagger');
  const anchors=m.sides[0].filter(p=>m.starters[0].includes(p.id)).sort((a,b)=>b.ovr-a.ovr).slice(0,2);
  assert(m.events.some(e=>e.court.benchOffense));
  for(const e of m.events){
    const ids=e.court.active[0];
    assert(anchors.some(p=>ids.includes(p.id)));
    const bench=e.side===0 && ids.filter(id=>!m.starters[0].includes(id)).length>=2;
    assert.equal(e.court.benchOffense,bench?'Five Out':undefined);
    if(bench)assert.equal(e.court.offense,'Five Out');
  }
});
