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
