import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,command} from '../src/game.js';
import {benchCoverage} from '../src/match.js';
import {assemble} from '../src/league.js';

test('pregame coverage follows the actual starting rotation with an unavailable starter',()=>{
  const s=createGame('career','ATL',714);
  s.roster=assemble(s,s.team,s.season);
  for(const size of [5,6,11,12]){
    let team={...s,roster:s.roster.slice(0,size)};
    team=command(team,'autoLineup',{mode:'balanced'});
    const original=structuredClone(team);
    const preview=benchCoverage(team);
    assert.equal(preview.bench.length,size-5);
    for(const {starter,backup} of preview.cover){
      const unavailable=structuredClone(team);
      unavailable.roster.find(p=>p.id===starter.id).injury=2;
      if(size===5){
        assert.equal(backup,undefined);
        assert.deepEqual(benchCoverage(unavailable),{bench:[],cover:[]});
        for(const action of ['startMatch','step','skip'])assert.throws(()=>command(unavailable,action));
        continue;
      }
      const live=command(unavailable,'step').match;
      const five=live.active[0];
      assert(!five.includes(starter.id));
      assert(five.includes(backup.id));
      const before=benchCoverage(unavailable);
      assert.equal(before.bench.length,Math.max(0,size-6));
      assert.equal(before.cover.filter(c=>c.starter.temporary).length,0);
    }
    assert.deepEqual(team,original);
  }
});
