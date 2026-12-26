import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {buildReel,replayClip,storyBeat} from '../src/broadcast-reel.js';
import {moment} from '../src/watch-playback.js';
import {broadcastSoundCues} from '../src/broadcast-sound.js';
import {importSave,exportSave} from '../src/storage.js';
const event=(props={})=>({quarter:4,clock:115,score:[92,90],side:0,points:2,playerId:'a',court:{active:[[],[]]},type:'make',...props});
test('a run counts only the current quarter and the live scorer never borrows points from the future',()=>{
  const events=Array.from({length:5},(_,i)=>event({score:[94+2*i,90]}));
  const beat=storyBeat(events,3);
  assert.equal(beat.kind,'run');assert.equal(beat.run,8);assert.equal(beat.total,8);
  events[0].quarter=3;
  assert.equal(storyBeat(events,3),null);
  events[2].side=1;
  assert.equal(storyBeat(events,4),null);
});
test('a steal and finish remain one clip even for a lead change; never join quarters',()=>{
  const steal=event({type:'steal',side:1,points:0,score:[89,90],clock:37});
  const shot=event({score:[91,90],clock:28});
  const list=buildReel([steal,shot]);
  assert.equal(list.length,1);assert.equal(list[0].start,0);assert.equal(list[0].category,'lead');
  steal.quarter=3;assert.equal(buildReel([steal,shot]).at(-1).start,1);
});
test('coach stop belongs to the defender, an exit takes precedence over celebration',()=>{
  const miss=event({type:'miss',points:0,defenderId:'d',side:1,court:{instruction:1}});
  const beat=storyBeat([miss],0);
  assert.equal(beat.id,'d');assert.equal(beat.side,0);
  assert.equal(storyBeat([event({exits:[{}]})],0),null);
});
test('a real reel uses recorded scores and clocks without mutating the run or pending reward',()=>{
  const s=command(createGame('legendary','DEN',14),'skip');
  const snapshot=exportSave(s);
  const events=s.lastMatch.events;
  const reel=buildReel(events);
  assert.equal(reel.length,12);assert.ok(new Set(reel.map(e=>e.category)).size>=4);
  for(const [i,event] of events.entries()){
    const clip=replayClip(events,i);
    assert.deepEqual(moment(clip,0).score,events[i-1]?.score??[0,0]);
    assert.equal(moment(clip,1).clock,event.clock);
    assert.deepEqual(moment(clip,1).score,event.score);
    assert.ok(broadcastSoundCues(clip,events[i-1]).every(c=>c.phase>=0&&c.phase<=1));
  }
  assert.equal(exportSave(s),snapshot);
  assert.deepEqual(buildReel(importSave(snapshot).lastMatch.events),reel);
});
test('only the final unbroken lead in the last 24 seconds is crowned',()=>{
  const shots=[event({score:[90,90],clock:25}),event({score:[92,90],clock:21}),
    event({side:1,points:3,score:[92,93],clock:13}),event({score:[94,93],clock:4})];
  assert.deepEqual(buildReel(shots).filter(v=>v.category==='winner').map(v=>v.index),[3]);
});
test('the career archive keeps a farewell stat line and the last actual highlight on reload',async()=>{
  const {assemble}=await import('../src/league.js');
  let s=createGame('career','ATL',42);
  s.roster=assemble(s,s.team,s.season);
  s.phase='offseason';
  for(const p of s.roster){
    p.age=44;
    s.records[p.identityId]={games:30,pts:600,high:41};
    s.history.push({season:s.season,memory:{identityId:p.identityId,name:p.name,kind:'high',value:41}});
  }
  s=importSave(exportSave(command(s,'nextSeason')));
  assert.ok(s.retired.length>0);
  const legend=s.retired[0];
  s.records[legend.id].pts++;
  assert.equal(legend.careerLine.pts,600);
  assert.equal(legend.lastMemory.memory.value,41);
});
