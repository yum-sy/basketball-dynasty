import assert from 'node:assert/strict';
import test from 'node:test';
import {command,createGame,rewardGrowthTargets} from '../src/game.js';
import {growthPick} from '../src/reward-scout.js';
import {benchCoverage} from '../src/match.js';

const initial=command(createGame('legendary','ATL',10),'skip');
const five=s=>benchCoverage(s).cover.map(row=>row.starter);

test('suggested growth uses actual improvement, preserves other choices and RNG, and matches the reward',()=>{
  const before=structuredClone(initial);
  const {player,targets,gain}=growthPick(initial,five(initial));
  assert.equal(player,targets[0]);
  assert.deepEqual(new Set(targets),new Set(rewardGrowthTargets(initial)));
  assert.deepEqual(initial,before);
  const next=command(initial,'reward',{choice:'growth',id:player.id});
  assert.equal(next.roster.find(p=>p.id===player.id).attributes[gain.key],gain.to);
  assert(gain.to>gain.from);
});
test('bench philosophy favours a reserve while the same shooting reward can help a starter for arc',()=>{
  const s=structuredClone(initial),starting=five(s);
  s.identity={id:'bench'};
  const bench=growthPick(s,starting);
  assert(bench.aligned);
  assert(!starting.some(p=>p.id===bench.player.id));
  assert.equal(bench.gain.key,'threePoint');
  s.identity.id='arc';
  const arc=growthPick(s,starting);
  assert(arc.aligned && starting.some(p=>p.id===arc.player.id));
  arc.player.injury=7;
  assert.notEqual(growthPick(s,five(s)).player?.id,arc.player.id);
  s.roster.forEach(p=>p.injury=7);
  assert.equal(growthPick(s,[]).player,undefined);
});
