import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReel,storyBeat} from '../src/broadcast-reel.js';
import {highlightDetails,retainedBoard,planClip} from '../src/watch-playback.js';
import {command,createGame} from '../src/game.js';

const board={type:'block',side:1,playerId:'a',defenderId:'d',points:0,score:[10,4],quarter:1,clock:210,
  court:{active:[[],[]]},reboundSide:1,rebounderId:'r'};
const shot={type:'make',side:1,playerId:'r',points:2,score:[10,6],quarter:1,clock:207,
  court:{active:[[],[]]},shotType:'dunk'};

test('a recovered block and a putback play once and give credit to the rebounder',()=>{
  const events=[board,shot];
  assert.deepEqual(highlightDetails(...events).map(d=>d.kind),['block','secondChance']);
  const [entry,...rest]=buildReel(events);
  assert.equal(entry.category,'putback');
  assert.equal(entry.start,0);
  assert.equal(entry.index,1);
  assert.equal(entry.beat.id,'r');
  assert.equal(rest.length,0);
  assert.equal(storyBeat([board,{...shot,playerId:'a'}],1).kind,'second');
  assert.equal(storyBeat([board,{...shot,shotType:'threePoint'}],1).kind,'second');
  assert.equal(storyBeat([board,{...shot,assistId:'a'}],1).kind,'second');
  assert.equal(storyBeat([board,{...shot,quarter:2}],1).kind,'dunk');
  assert.equal(retainedBoard({...board,reboundSide:0}),false);
  assert.equal(retainedBoard({...board,type:'free',court:{freeThrows:[true,false]}}),true);
});

test('a block remains available if the follow-up has no replay because of an exit',()=>{
  const reel=buildReel([board,{...shot,shotType:'inside',exits:[{}]}]);
  assert.deepEqual(reel.map(r=>r.category),['block']);
});

test('fast broadcast follows a featured recovery through the actual next attempt',()=>{
  let followed=0;
  for(let seed=1;seed<=3;seed++){
    let state=command(createGame('legendary','DEN',seed),'startMatch'),through=0,follow=false;
    while(state.match){
      const c=planClip(state,'FAST',through);
      if(follow){
        assert.equal(c.count,1);
        assert.equal(c.detailed,true);
        followed++;
      }
      follow=c.detailed && retainedBoard(c.event) && c.event.clock>0;
      through=c.through;
      state=c.next;
    }
  }
  assert(followed>0);
});
