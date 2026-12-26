import assert from 'node:assert/strict';
import test from 'node:test';
import {players,teams,attributes,filterCatalog,preview,drawCost,draw,opponentBoost,walletOdds} from '../src/data.js';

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
  const pool=Array.from({length:100},(_,i)=>fixture('p'+i));
  pool[0].awards=['mvp'];pool[0].pos='PG';pool[1].pos='PG';
  const opts={pool,machine:'enhanced',filters:['PG','mvp']},rows=preview(opts);
  close(prob(rows,'p0')/prob(rows,'p2'),64);
  close(prob(rows,'p1')/prob(rows,'p2'),8);
  assert.equal(drawCost(opts,10),60);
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

test('every purchasable filter has eligible candidates; play tendencies are bounded',()=>{
  for(const f of filterCatalog)assert.ok(players.some(f.matches),f.id);
  for(const player of players) {
    assert.ok(Object.values(player.tendencies).every(n=>Number.isFinite(n)&&n>=0&&n<=1));
    assert.ok(Array.isArray(player.traits));
  }
});

test('each season has exactly one champion and two finalists',async()=>{
  const {franchiseSeasons,profileName}=await import('../src/data.js');
  const years=new Set(franchiseSeasons.map(row=>row.year));
  assert.ok(years.size>0);
  for(const year of years){
    const records=franchiseSeasons.filter(row=>row.year===year);
    assert.equal(records.filter(r=>r.champion).length,1);
    assert.equal(records.filter(r=>r.conferenceChampion).length,2);
    if(profileName==='original'){
      assert.ok(records.every(r=>r.wins+r.losses===82));
      assert.equal(records.reduce((n,r)=>n+r.wins,0),1230);
    }
  }
  if(profileName==='historical'){
    assert.equal(years.size,80);
    const hasAward=(id,award)=>players.find(p=>p.identityId==='h-'+id).awards.includes(award);
    assert.ok(hasAward('hutchme01','reboundLeader')); // 1951–52 tied leader
    assert.ok(hasAward('johnsge02','blockLeader')); // namesake George Johnson of IND is a different player
    assert.ok(!hasAward('johnsge03','blockLeader'));
    assert.ok(hasAward('brunsja01','finalsMVP'));
    assert.equal(franchiseSeasons.find(r=>r.year===2025&&r.champion).team,'NYK');
    assert.ok(players.find(p=>p.identityId==='h-bryanko01').legendary);
  }
});

test('archive preserves source nulls and separates team stints from multi-team totals',async()=>{
  const {profileName,seasonDetailsFor}=await import('../src/data.js');
  assert.equal(seasonDetailsFor('unlisted-season'),undefined);
  if(profileName==='original'){
    assert.equal(seasonDetailsFor(players[0].id),undefined);
    return;
  }
  const early=seasonDetailsFor('h-zelleha01-1946-PIT');
  assert.equal(early.advanced.ts_percent,.394);
  assert.equal(early.advanced.per,null);
  assert.equal(early.shooting,null);
  assert.equal(early.playByPlay,null);
  const nets=seasonDetailsFor('h-duranke01-2022-BRK'),suns=seasonDetailsFor('h-duranke01-2022-PHO');
  assert.equal(nets.provenance,'OBSERVED');
  assert.equal(nets.sourceVersion,58);
  assert.equal(nets.advanced.usg_percent,31.5);
  assert.equal(suns.advanced.usg_percent,26.8);
  assert.equal(nets.shooting.avg_dist_fga,14.9);
  assert.equal(suns.shooting.avg_dist_fga,16.6);
  assert.equal(nets.playByPlay.sf_percent,0);
  assert.equal(suns.playByPlay.sf_percent,2);
  assert.equal(seasonDetailsFor('h-duranke01-2022-2TM'),undefined);
});
test('opponent pool progression keeps early stars possible and raises late-star odds',()=>{
  const pool=['a','b','c','d'].map((id,i)=>fixture(id,'STANDARD',{ovr:i===0?90:65}));
  const opts={machine:'opponent',pool,team:pool[0].team};
  const early=prob(preview({...opts,round:1}),'a'),late=prob(preview({...opts,round:82}),'a');
  assert(early>0&&late>early&&late<=.5);
});

test('same-budget targeted recruitment retains broad alternatives, including version guarantees',async t=>{
  const {profileName}=await import('../src/data.js');
  if(profileName!=='original')return t.skip('Public career calibration uses the original pool.');
  const byId=id=>filterCatalog.find(f=>f.id===id).matches;
  const controls={machine:'general'};
  for(const [id,target] of [['C',p=>p.pos==='C'],['mvp',byId('mvp')],
    ...['style-rebounder','style-playmaker','attr-threePoint','style-sixth'].map(id=>[id,byId(id)])]){
    for(const coins of [10,30]){
      const base=walletOdds(controls,coins,target);
      const narrowed=walletOdds({machine:'enhanced',filters:[id]},coins,target);
      assert.ok(narrowed.chance>base.chance,`${id} at ${coins} coins`);
      assert.ok(narrowed.cards<base.cards);
    }
  }
  const generalYoung=walletOdds(controls,10,byId('young'));
  close(generalYoung.chance,1);
  assert.ok(walletOdds({machine:'enhanced',filters:['young']},10,byId('young')).chance<generalYoung.chance);
  const impossible=p=>byId('PG')(p)&&byId('C')(p);
  assert.equal(walletOdds({machine:'enhanced',filters:['PG','C']},30,impossible).chance,0);
});

test('franchise plus real attributes can target an identity while every slot still honors the identity cap',async t=>{
  const {profileName}=await import('../src/data.js');
  if(profileName!=='original')return t.skip('Original Denver target belongs to the public pool.');
  const opts={machine:'franchise',team:'DEN',filters:['C','allStar']}, target=p=>p.identityId==='orig-109';
  assert.ok(walletOdds(opts,30,target).chance>walletOdds({...opts,filters:[]},30,target).chance);
  for(const version of [undefined,'ROOKIE','PRIME']){
    const rows=preview({...opts,version}), ids=new Set(rows.map(r=>r.player.identityId));
    assert.ok([...ids].every(id=>prob(rows,id)<=.5+1e-12));
    assert.ok(rows.some(r=>r.player.pos!=='C' && !r.player.awards.includes('allStar') && r.probability>0));
  }
});

test('finite wallet quotes reflect legal singles when a theme lacks guaranteed slots',()=>{
  const pool=[fixture('a'),fixture('b'),fixture('c')],opts={machine:'special',pool};
  const result=walletOdds(opts,53,p=>p.identityId==='a');
  assert.equal(result.cards,10);assert.equal(result.remaining,3);
  close(result.chance,1-(2/3)**10);close(result.expected,10/3);
  assert.throws(()=>walletOdds(opts,-1,()=>true));
  assert.throws(()=>walletOdds({machine:'opponent'},10,()=>true));
});

test('common enhanced filters return more matching options per ten coins, without a guaranteed hit',async t=>{
  const {profileName}=await import('../src/data.js');
  if(profileName!=='original')return t.skip('Original career calibration');
  for(const id of ['style-playmaker','style-rebounder','style-sixth','attr-threePoint','young']){
    const goal=filterCatalog.find(f=>f.id===id).matches;
    const opts={machine:'enhanced',filters:[id]};
    const enhanced=walletOdds(opts,10,goal);
    assert.equal(drawCost(opts),id==='young'?2:3);
    assert(enhanced.expected>walletOdds({machine:'general'},10,goal).expected,id);
    assert(enhanced.chance<1);
  }
});
