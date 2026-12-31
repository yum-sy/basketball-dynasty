import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame,rules} from '../src/game.js';
import {players} from '../src/data.js';
import {seasonPairs,collectSeason} from '../src/season-pair.js';
import {legendaryPool} from '../src/legend-rosters.js';
import {trainingRatings} from '../src/training.js';

test('second season records only accepted cards and a legal training preview without a free upgrade',()=>{
 const options=players.filter(v=>v.identityId===players[0].identityId);
 const s=command({...createGame('career','ATL',1),pending:[options[0]]},'sign');
 const p=s.roster[0],card=options.find(v=>v.version==='PRIME' && v.year!==p.year);
 const legacy={...s,pending:[card]};delete legacy.seasonCards;
 const ignored=command(legacy,'sign',{action:'pass'});
 assert.deepEqual(seasonPairs(ignored,p),[]);
 const next=command(legacy,'sign',{action:'star'});
 assert.equal(next.roster.length,1);
 assert.equal(next.roster[0].stars,2);
 assert.equal(next.rng,s.rng);
 assert.equal(legacy.seasonCards,undefined);
 const [pair]=seasonPairs(next,next.roster[0]);
 assert.equal(pair.year,card.year);
 assert(pair.drill && trainingRatings(p,pair.drill).includes(pair.key));
 const repeated=command({...next,pending:[card]},'sign',{action:'replace'});
 assert.deepEqual(seasonPairs(repeated,repeated.roster[0]).map(r=>r.year),[p.year]);
 assert.equal(repeated.roster[0].salary,p.salary);
 collectSeason(repeated,{...card,team:'BOS'});
 assert.equal(repeated.seasonCards['p:'+p.identityId].length,2);
});
test('legendary film has no career drill, normal tactic costs and survives inheritance without RNG effects',()=>{
 const s=createGame('legendary','ATL',7);
 const card=legendaryPool('ATL').find(c=>s.roster.some(p=>p.identityId===c.identityId&&p.year!==c.year));
 const next=command({...s,pending:[card]},'sign',{action:'replace'});
 const player=next.roster.find(p=>p.identityId===card.identityId);
 const [pair]=seasonPairs(next,player);
 assert.equal(pair.drill,null);
 assert([...rules.offense,...rules.defense].includes(pair.tactic));
 const after=command({...next,phase:'ended',reason:'loss'},'inherit',{});
 assert(after.seasonCards['p:'+card.identityId].some(c=>c.year===pair.year));
 assert(!createGame('career','ATL',7).seasonCards);
});

test('an older save retains the known card on release and can study it after a later signing',()=>{
 const first=players[0],next=players.find(v=>v.identityId===first.identityId && v.year!==first.year);
 const s=command({...createGame('career','ATL',4),pending:[first]},'sign');
 delete s.seasonCards;
 const released=command(s,'release',{id:s.roster[0].id});
 const returned=command({...released,pending:[next]},'sign');
 assert.deepEqual(seasonPairs(returned,returned.roster[0]).map(row=>row.year),[first.year]);
 assert.equal(returned.roster[0].stars,1);
 assert.equal(s.seasonCards,undefined);
});
