import test from 'node:test';
import assert from 'node:assert/strict';
import {signature,hallProgress,venueFloor} from '../src/showcase.js';

test('court theme follows the recorded floor, not the next opponent',()=>{
  const s={mode:'legendary',phase:'tower',history:[{phase:'regular'}],floor:4};
  assert.equal(venueFloor(s,true),0);
  s.history.push({phase:'tower'});
  s.floor=5;
  assert.equal(venueFloor(s,true),4);
  assert.equal(venueFloor(s),5);
  s.phase='ended';s.floor=15;
  assert.equal(venueFloor(s,true),15);
  assert.equal(venueFloor({...s,mode:'career'},true),0);
});

test('each signature is tied to both the attempt and player ability',()=>{
  for(const [type,key,name] of [['dunk','vertical','hammer'],['midrange','midrange','fade'],['threePoint','threePoint','snap'],['layup','driving','scoop'],['post','postScoring','hook']]){
    const p={ovr:84,attributes:{[key]:88}};
    assert.equal(signature(p,type),name);
    assert.equal(signature(p,'free'),"");
    assert.equal(signature({...p,attributes:{[key]:64}},type),"");
  }
});

test('active hall progress uses club games and the closest eligible milestone',()=>{
  const s={roster:[{identityId:'a',provenance:'GENERATED'},{identityId:'b'}],records:{a:{games:80,ast:1500},b:{games:200,pts:5000}}};
  const rows=hallProgress(s);
  assert.equal(rows.length,1);
  assert.equal(rows[0].key,'ast');assert.equal(rows[0].ratio,.5);
});
