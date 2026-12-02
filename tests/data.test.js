import assert from 'node:assert/strict';
import test from 'node:test';
import {players,teams,attributes,filterCatalog,preview,drawCost,draw,opponentBoost} from '../src/data.js';

test('catalog has stable season ids, bounded ratings, valid identity and version associations',()=>{
  assert.equal(new Set(players.map(p=>p.id)).size,players.length);
  assert.equal(attributes.length,25);
  for(const p of players) {
    assert.ok(p.identityId&&p.name&&p.team);
    for(const k of attributes) assert.ok(p.attributes[k]>=1&&p.attributes[k]<=100);
    assert.ok(['PG','SG','SF','PF','C'].includes(p.pos));
  }
});
const fixture=(identityId,version='STANDARD',opts={})=>({...players[0],pos:'C',awards:[],id:identityId+version,identityId,version,baseWeight:1,...opts});
const prob=(rows,id)=>rows.reduce((sum,r)=>sum+(r.player.identityId===id?r.probability:0),0);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('season count does not inflate identity mass and valid versions normalize independently',()=>{
  const a=fixture('a'), pool=[a,{...a,id:'another'},fixture('a','PRIME'),fixture('b'),fixture('c')];
  const rows=preview({pool});
  close(prob(rows,'a'),1/3);
  close(rows[0].probability,(1/3)*.9/2);
});
test('purchased filters multiply and retain nonmatches; cost is additive',()=>{
  const pool=Array.from({length:12},(_,i)=>fixture('p'+i));
  pool[0].awards=['mvp'];pool[0].pos='PG';pool[1].pos='PG';
  const opts={pool,machine:'enhanced',filters:['PG','mvp']},rows=preview(opts);
  close(prob(rows,'p0')/prob(rows,'p2'),6.25);
  close(prob(rows,'p1')/prob(rows,'p2'),2.5);
  assert.equal(drawCost(opts,10),110);
  assert.throws(()=>preview({...opts,filters:['mvp','mvp']}));
  assert.equal(new Set(filterCatalog.map(f=>f.id)).size,filterCatalog.length);
});
test('identity cap redistributes mass across seasons on every slot; narrow guarantees fail before RNG use',()=>{
  const pool=['a','b','c'].flatMap(id=>['ROOKIE','PRIME','VETERAN'].map(v=>fixture(id,v,{baseWeight:id==='a'?999:1})));
  for (const version of [undefined,'ROOKIE','PRIME']) {
    const rows=preview({pool,version}); close(prob(rows,'a'),.5); close(prob(rows,'b'),.25);
    close(rows.reduce((n,r)=>n+r.probability,0),1);
  }
  const ten=draw({pool},10,()=>.37);
  assert.equal(ten[8].version,'ROOKIE'); assert.equal(ten[9].version,'PRIME');
  let calls=0;
  assert.throws(()=>draw({pool:pool.filter(p=>p.version!=='PRIME'||p.identityId==='a')},10,()=>calls++));
  assert.equal(calls,0);
});
test('all franchises have valid guaranteed slots; opponent draws are free and restricted',()=>{
  for(const team of teams) for(const version of ['ROOKIE','PRIME']) {
    assert.ok(preview({machine:'franchise',team,version}).every(r=>r.player.team===team));
  }
  const pool=[fixture('a','PRIME'),fixture('b'),fixture('c')],team=pool[0].team;
  const opts={machine:'opponent',pool,team,rewardBoost:{kind:'prime',year:2020}};
  close(prob(preview(opts),'a'),.5); assert.equal(drawCost(opts),0); assert.throws(()=>drawCost(opts,10));
  assert.ok(opponentBoost({team,pool,year:2020},()=>.5));
});
