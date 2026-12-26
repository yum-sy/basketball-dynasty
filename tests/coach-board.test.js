import test from 'node:test';
import assert from 'node:assert/strict';
import {formationPoints,cabinetData} from '../src/coach-board.js';
import {sets} from '../src/choreography.js';

test('five numbered badges stay distinct and inside the playbook',()=>{
  for(const scheme of Object.keys(sets)){
    const points=formationPoints(scheme);
    assert.equal(points.length,5);
    points.forEach(([x,y],i)=>{
      assert.ok(x>=10&&x<=150&&y>=10&&y<=120,scheme);
      for(const [u,v] of points.slice(i+1))assert.ok(Math.hypot(x-u,y-v)>=20,scheme);
    });
  }
});
test('cabinet includes finished seasons and keeps unfinished attempts out',()=>{
  const s={team:'ATL',wins:15,season:2021,seasons:[{season:2020,wins:19,champion:'ATL'}]};
  assert.equal(cabinetData(s).best,19);
  assert.equal(cabinetData({...s,phase:'offseason',champion:'ATL'}).titles.length,2);
  const run={mode:'legendary',wins:47,floor:9,seasons:[{result:'clear',floor:15,wins:58}]};
  assert.equal(cabinetData(run).played,1);
  assert.equal(cabinetData({...run,phase:'ended'}).played,2);
  assert.equal(cabinetData(run).peak,15);
});
