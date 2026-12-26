import test from 'node:test';
import assert from 'node:assert/strict';
import {callReport,benchRisk} from '../src/call-report.js';
import {command,createGame} from '../src/game.js';
import {planClip} from '../src/watch-playback.js';

const en=(_,value)=>value;
test('call summaries respect possession, contested boards and clocks',()=>{
 const shot={side:1,type:'block',points:0,shotType:'dunk',reboundSide:1,rebounderId:'b'};
 assert.deepEqual(callReport(shot,null,en),{path:'Dunk',tone:'open',result:'Block · Rival board'});
 assert.deepEqual(callReport({...shot,reboundSide:null,rebounderId:null,court:{teamBoardSide:1}},null,en),
   {path:'Dunk',tone:'open',result:'Block · Rival board'});
 assert.equal(callReport({...shot,reboundSide:0},null,en).result,'Block · Our board');
 assert.equal(callReport({...shot,reboundSide:0},null,en).tone,'good');
 assert.equal(callReport({...shot,type:'clock',rebounderId:null},null,en).result,'Shot clock');
 assert.equal(callReport({...shot,side:0,type:'make',points:2},null,en).tone,'good');
 assert.equal(callReport({...shot,type:'make',points:2,rebounderId:null},null,en).tone,'bad');
});
test('risk interruptions only trigger on threshold crossings, including fifth fouls',()=>{
 const events=[3,2,3,2].map(points=>({points,side:1,quarter:1}));
 assert.deepEqual(events.map((_,i)=>benchRisk(events,i)),['','','run','']);
 assert.equal(benchRisk([{court:{fifthFoul:'PG'}}],0),'fouls');
 assert.equal(benchRisk([{exits:[{side:0}]}],0),'exit');
 assert.equal(benchRisk([{exits:[{side:1}]}],0),'');
});
test('risk-aware fast watch preserves real game and stops at the first alert',()=>{
 let state=command(createGame('legendary','ATL',101),'startMatch'),alerts=0;
 while(state.match){
   const clip=planClip(state,'FAST',0,false,[],false,true);
   const m=clip.next.match??clip.next.lastMatch;
   for(let i=state.match.events.length;i<m.events.length;i++){
     if(benchRisk(m.events,i)){alerts++;assert.equal(i,m.events.length-1);}
   }
   state=clip.next;
 }
 assert.ok(alerts>0);
 const skipped=command(createGame('legendary','ATL',101),'skip');
 assert.deepEqual(state.lastMatch.events,skipped.lastMatch.events);
 assert.equal(state.rng,skipped.rng);
});
