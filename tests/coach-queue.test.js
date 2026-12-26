import test from 'node:test';
import assert from 'node:assert/strict';
import {atBoundary} from '../src/coach-queue.js';
import {command,createGame} from '../src/game.js';
import {planClip} from '../src/watch-playback.js';
import {signStartingFive} from './fixtures/match-roster.js';

for(const mode of ['career','legendary']){
  test(mode+' edits leave the filmed play intact and affect only future possessions',()=>{
    const club=createGame(mode,'DEN',18);
    const before=command(mode==='career'?signStartingFive(club):club,'startMatch');
    const clip=planClip(before,'FAST',0);
    const snapshot=structuredClone(clip.next.match);
    const pending={tactics:{offense:'Post Up',defense:'2-3 Zone'},calls:{0:'Run and Gun'}};
    const result=atBoundary(clip.next,pending);
    assert.deepEqual(clip.next.match,snapshot);
    assert.equal(result.rng,clip.next.rng);
    assert.deepEqual(result.match.events,snapshot.events);
    assert.equal(result.tactics.offense,'Post Up');
    assert.equal(result.match.playCalls[0],'Run and Gun');
    const next=command(result,'step',{count:12}).match;
    const attacks=next.events.slice(snapshot.events.length).filter(e=>e.side===0);
    assert.equal(attacks[0].court.playCall,'Run and Gun');
    assert(!attacks[1].court.playCall);
    assert.equal(atBoundary(clip.next,{timeout:true}).match.timeouts[0],snapshot.timeouts[0]-1);
    assert.equal(atBoundary(clip.next,null),clip.next);
    assert.throws(()=>atBoundary(clip.next,{calls:{0:'bogus'}}));
  });
}
