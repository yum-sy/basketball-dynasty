// Run with the local historical profile via node --import ./scripts/local-profile.js scripts/data_sim.js
import assert from 'node:assert/strict';
import {players,preview,profileName,sampler} from '../src/data.js';
let state=17328;
function random() {
  state=(Math.imul(1664525,state)+1013904223)>>>0;
  return state/4294967296;
}
const scenarios=[
  {machine:'general'}, {machine:'enhanced',filters:['mvp']},
  {machine:'franchise',team:'LAL',filters:['PG','mvp','allStar']},
  {machine:'enhanced',filters:['PG','mvp'],version:'ROOKIE'}, {machine:'enhanced',filters:['PG','mvp'],version:'PRIME'}
];
for(const options of scenarios){
  const rows=preview(options), sample=sampler(rows), n=200_000;
  const ids=new Map();
  for(const {player,probability} of rows) ids.set(player.identityId,(ids.get(player.identityId)??0)+probability);
  assert.ok(Math.max(...ids.values())<=.5+1e-10);
  const isTarget=s=>s.awards.includes('mvp');
  const expected=rows.reduce((v,r)=>v+(isTarget(r.player)?r.probability:0),0);
  let hits=0;
  for(let i=0;i<n;i++) if(isTarget(sample(random))) hits++;
  const delta=Math.abs(hits-n*expected), sd=Math.sqrt(n*expected*(1-expected));
  assert.ok(delta<=6*sd+1,'observed frequency differs from normalized preview');
  console.log(JSON.stringify({profileName,seasons:players.length,options,draws:n,mvpExpected:expected,mvpObserved:hits/n}));
}
