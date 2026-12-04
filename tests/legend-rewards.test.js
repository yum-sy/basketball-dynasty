import test from 'node:test';
import assert from 'node:assert/strict';
import {legendGrade,legendOdds,legendaryPool,legendarySeasons} from '../src/legend-rosters.js';
import {teams,preview,opponentOptions,filterCatalog} from '../src/data.js';

test('each scheduled NBA season has real candidates, including current rosters',()=>{
  for(const team of teams){
    const pool=legendaryPool(team);
    const years=new Set(pool.map(p=>p.year));
    assert(years.has(2026));
    assert(pool.every(p=>p.year<=2026 && /^(h-|espn-)/.test(p.identityId)));
    assert(legendarySeasons.filter(r=>r.team===team).every(r=>years.has(r.year)));
  }
});
test('wins stay in the played season; losses span the same franchise, with rare top grades',()=>{
  const team='LAL',year=2008;
  const win=preview(opponentOptions({won:true,team,year}));
  assert(win.every(r=>r.player.team===team && r.player.year===year));
  const loss=preview(opponentOptions({won:false,team,year}));
  assert(loss.every(r=>r.player.team===team));
  assert(new Set(loss.map(r=>r.player.year)).size>50);
  for(const rows of [win,loss])assert(Math.abs(rows.reduce((n,r)=>n+r.probability,0)-1)<1e-9);
  const mass=grade=>loss.filter(r=>legendGrade(r.player)===grade).reduce((n,r)=>n+r.probability,0);
  assert(mass('hall')>0 && mass('hall')<mass('starter'));
  assert.throws(()=>legendOdds(team,2031));
});

test('two distinct rotating offers persist; special tickets deliver the advertised version and scope',async()=>{
  const {createGame,command,rewardOffers}=await import('../src/game.js');
  const seen=new Set();
  for(let seed=0;seed<40;seed++){
    const s=command(createGame('legendary','ATL',seed),'skip');
    const offers=rewardOffers(s.reward);
    assert.equal(new Set(offers).size,2);
    assert(!offers.includes('draw'));
    assert.deepEqual(rewardOffers(JSON.parse(JSON.stringify(s.reward))),offers);
    for(const choice of offers){
      seen.add(choice);
      if(!choice.endsWith('Draw'))continue;
      const next=command(s,'reward',{choice});
      const [p]=next.pending;
      assert.equal(next.pending.length,1);
      if(choice==='filterDraw'){
        const ids=s.reward.ticketFilters;
        assert(ids.length>=1 && ids.length<=3 && new Set(ids).size===ids.length);
        const filters=ids.map(id=>filterCatalog.find(f=>f.id===id));
        const rows=preview(opponentOptions(s.reward,choice));
        assert(rows.length && rows.every(r=>filters.every(f=>f.matches(r.player))));
        assert(filters.every(f=>f.matches(p)));
      }else assert.equal(p.version,choice==='primeDraw'?'PRIME':'ROOKIE');
      assert.equal(p.team,s.reward.team);
      if(s.reward.won)assert.equal(p.year,s.reward.year);
    }
    const unoffered=['tactics','recover','growth'].find(key=>!offers.includes(key));
    assert.throws(()=>command(s,'reward',{choice:unoffered}));
  }
  for(const key of ['growth','recover','teamPractice','tactics','primeDraw','rookieDraw','filterDraw'])assert(seen.has(key));
});

test('final tower save resumes through the last reward, recruitment and inheritance',async()=>{
  const {createGame,command}=await import('../src/game.js');
  const {exportSave,importSave}=await import('../src/storage.js');
  const {setOpponent}=await import('../src/league.js');
  const checkpoint=s=>importSave(exportSave(s));
  for(const clear of [true,false]){
    const initial=createGame('legendary','CHI',64);
    initial.phase='tower';initial.floor=15;
    setOpponent(initial);
    let s=command(initial,'startMatch');
    // A final-possession fixture exercises both endings through the real settlement.
    s.match.quarter=4;s.match.clock=1;s.match.score=clear?[100,90]:[90,100];
    s=command(checkpoint(s),'skip');
    assert.equal(s.reason,clear?'clear':'towerLoss');
    assert.equal(s.phase,'ended');
    assert.throws(()=>command(s,'inherit'));
    s=command(checkpoint(s),'reward',{choice:'draw'});
    assert.throws(()=>command(s,'inherit'));
    s=command(checkpoint(s),'sign',{action:'pass'});
    const carry=s.roster.find(p=>p.pos==='C');
    carry.age=19;
    // The next retirement roll exceeds the young player's minimum retirement risk.
    s.rng=64;
    const next=checkpoint(command(checkpoint(s),'inherit',{id:carry.id}));
    assert.equal(next.roster[0].id,carry.id);
    assert.equal(next.roster[0].age,clear?26:21);
    assert.equal(new Set(next.roster.map(p=>p.pos)).size,5);
    const former=new Set(s.roster.map(p=>p.identityId));
    assert.equal(next.roster.filter(p=>former.has(p.identityId)).length,1);
    assert.deepEqual(next.seasons.at(-1).inheritance,{name:carry.name,retired:false});
    assert.equal(command(next,'startMatch').match.quarter,1);
    carry.age=48;
    const retired=command(s,'inherit',{id:carry.id});
    assert.deepEqual(retired.seasons.at(-1).inheritance,{name:carry.name,retired:true});
    assert(!retired.roster.some(p=>former.has(p.identityId)));
    assert.equal(retired.roster.length,12);
  }
});

test('the injury reward only treats an injured player and selects one by default',async()=>{
  const {createGame,command}=await import('../src/game.js');
  const s=createGame('legendary','ATL',9);
  s.reward={won:true,offers:['heal','growth'],category:'defense'};
  const injured=s.roster[4];
  injured.injury=3;
  assert.throws(()=>command(s,'reward',{choice:'heal',id:s.roster[0].id}));
  const healed=command(s,'reward',{choice:'heal'});
  assert.equal(healed.roster[4].injury,0);
  assert.equal(healed.reward,null);
});
