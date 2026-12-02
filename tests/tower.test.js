import test from 'node:test';
import assert from 'node:assert/strict';
import {towerCandidates} from '../src/tower.js';

const records = [
  {team:'A',year:1980,wins:62,losses:20,playoffs:true,champion:true,conferenceChampion:true},
  {team:'A',year:1983,wins:65,losses:17,playoffs:true,champion:true,conferenceChampion:true},
  {team:'A',year:1987,wins:61,losses:21,playoffs:true,champion:true,conferenceChampion:true},
  {team:'A',year:2005,wins:67,losses:15,playoffs:true,champion:true,conferenceChampion:true},
  {team:'B',year:1980,wins:66,losses:16,playoffs:true,champion:false,conferenceChampion:true},
  {team:'B',year:1983,wins:70,losses:12,playoffs:true,champion:false,conferenceChampion:false},
  {team:'C',year:1980,wins:40,losses:42,playoffs:false}
];
test('historical tower tiers use verified titles and a contiguous dynasty window',()=>{
  assert.equal(towerCandidates(records,1).length,6);
  assert.equal(towerCandidates(records,4).length,5);
  assert.equal(towerCandidates(records,7).length,4);
  assert.deepEqual(towerCandidates(records,10).map(r=>r.year).sort(),[1980,1983,1987]);
  assert.deepEqual(towerCandidates(records,15),[records[3]]);
  assert.throws(()=>towerCandidates(records,16));
});
