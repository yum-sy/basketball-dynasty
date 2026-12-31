import test from 'node:test';
import assert from 'node:assert/strict';
import {matchupForm} from '../src/playbook-form.js';
const en=(_,v)=>v,ko=k=>k;
const shot={side:0,type:'make',points:2,court:{offense:'Five Out',defense:'Drop Coverage'}};
test('matchup log keeps the latest three actions per play against that scheme only',()=>{
 const events=[shot,{...shot,points:3},{...shot,side:1},{...shot,court:{...shot.court,defense:'2-3 Zone'}},
  {...shot,points:0,type:'turnover'},shot,{...shot,court:{...shot.court,offense:'Isolation'}}];
 const form=matchupForm(events,0,'Drop Coverage',en);
 assert.deepEqual([...form],[['Isolation',['+2']],['Five Out',['+3','TO','+2']]]);
 assert.equal(matchupForm(events,1,'Isolation',ko).size,0);
});
test('defensive block is not a stop on a second chance, including team rebounds',()=>{
 const event={...shot,side:1,type:'block',points:0};
 const events=[{...event,reboundSide:1},{...event,court:{...shot.court,teamBoardSide:1}},{...event,reboundSide:0}];
 assert.deepEqual(matchupForm(events,1,'Five Out',ko).get('Drop Coverage'),['재공격','재공격','저지']);
});
