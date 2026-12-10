import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {assemble} from '../src/league.js';
import {planClip,playTimeline,moment} from '../src/watch-playback.js';
import {courtFrame} from '../src/choreography.js';
import {broadcastSoundCues} from '../src/broadcast-sound.js';

function start(mode){
  const s=createGame(mode,'BOS',mode==='career'?10:917);
  if(mode==='career')s.roster=assemble(s,s.team,s.season);
  return command(s,'startMatch');
}

for(const mode of ['career','legendary']){
  for(const view of ['FAST','SMART','CLUTCH']){
    test(mode+' '+view+' cues follow only the presented plays through the final horn',()=>{
      let state=start(mode),through=0,horns=0,nets=0;
      const expected=command(state,'skip').lastMatch;
      while(state.match){
        const clip=planClip(state,view,through);
        const end=clip.next.match??clip.next.lastMatch;
        const previous=end.events.at(-2),event=clip.event;
        const cues=broadcastSoundCues(clip,previous);
        const played=name=>cues.filter(c=>c.name===name);
        const makes=Number(event.type==='make' || !!event.court?.andOne)+
          (event.court?.freeThrows??[]).filter(Boolean).length;
        assert.equal(played('net').length,makes);
        nets+=makes;
        for(const cue of played('net')){
          const after=moment(clip,cue.phase),before=moment(clip,cue.phase-.00001);
          assert(after.score[event.side]>before.score[event.side]);
        }
        for(const cue of played('dribble')){
          const pose=courtFrame(event,cue.phase,previous);
          assert.equal(pose.holder?.side,event.side);
          assert(pose.ball.z<=.03);
          assert(['advance','set'].includes(pose.phase));
        }
        assert(played('crowd').length<=1);
        if(event.type==='block' || (event.type==='make' && ['threePoint','dunk'].includes(event.shotType))){
          assert.equal(played('crowd').length,1);
        }
        assert.equal(played('buzzer').length,Number(event.clock===0));
        for(const cue of played('buzzer'))assert.equal(moment(clip,cue.phase).clock,0);
        horns+=played('buzzer').length;
        state=clip.next;through=clip.through;
      }
      assert.deepEqual(state.lastMatch.score,expected.score);
      assert.equal(horns,mode==='career'?5:4);
      assert(nets>0);
    });
  }
}

function calls(event,score,highlight=null){
  return broadcastSoundCues({
    event,score,highlight,index:2,startClock:event.clock+12,mode:'CLUTCH',
    timeline:playTimeline(event,null,12,true)
  },null);
}
test('clutch free throws cheer on the actual lead-taking make',()=>{
  const e={quarter:5,clock:2,score:[90,89],side:0,type:'free',points:2,court:{freeThrows:[true,true]}};
  const cues=calls(e,[88,89]);
  const nets=cues.filter(c=>c.name==='net');
  assert.equal(nets.length,2);
  assert.equal(cues.find(c=>c.name==='crowd').phase,nets[1].phase);
  const tied=calls({...e,points:1,court:{freeThrows:[false,true]}},[89,89]);
  assert.equal(tied.find(c=>c.name==='crowd').phase,tied.find(c=>c.name==='net').phase);
});
test('a missed role-trial shot can be featured without a swish or a cheer',()=>{
  const trial={kind:'trialThree',side:0};
  const e={quarter:2,clock:42,side:0,type:'miss',shotType:'threePoint',points:0,score:[26,30],court:{},highlights:[trial]};
  assert.deepEqual(calls(e,[26,30],trial),[]);
});
