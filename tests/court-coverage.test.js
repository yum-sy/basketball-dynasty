import assert from 'node:assert/strict';
import test from 'node:test';
import {courtFrame} from '../src/choreography.js';
import {rules} from '../src/rules.js';

const sides=['abcde','fghij'].map(line=>[...line].map(id=>({id})));
const active=sides.map(side=>side.map(player=>player.id));
function play(defense,assistId='b'){
  return {side:0,playerId:'a',assistId,defenderId:'f',type:'make',shotType:'layup',
    court:{active,offense:'Pick and Roll',defense}};
}
const frame=(event,t)=>courtFrame(event,t,null,sides);
const at=(event,t,id)=>frame(event,t).players.find(p=>p.id===id);

test('screen partner stays visible off the ball and peels to the recorded catch on either end',()=>{
  for(const defense of rules.defense){
    const event=play(defense);
    for(const side of [0,1]){
      event.side=side;
      event.court.active=side?[active[1],active[0]]:active;
      for(let k=33;k<=51;k++){
        const {players}=frame(event,k/100);
        const partner=players.find(p=>p.screenPartner);
        assert.equal(partner.id,'a');
        assert.equal(partner.pose,'screen');
        const handler=players.find(p=>p.id==='b');
        const x=p=>(p.x-.5)*(726+p.y*124);
        assert(Math.abs(x(handler)-x(partner))>=17||Math.abs(handler.y-partner.y)>.147);
      }
      assert.equal(frame(event,.66).holder.id,'a');
      assert.equal(frame(event,.90).ball.x,side?1-.953:.953);
    }
  }
});
test('drop keeps the helper low, switch sends him to the handler and double closes both shoulders',()=>{
  const drop=play('Drop Coverage',null),swap=play('Switch Defense',null),trap=play('Double Team',null);
  assert(at(drop,.47,'g').x>.88);
  assert.equal(at(drop,.47,'g').pose,'anchor');
  assert(at(swap,.50,'f').y<.30);
  assert(at(swap,.50,'g').y>.50);
  const ball=at(trap,.45,'a');
  assert(at(trap,.45,'f').x>ball.x);
  assert(at(trap,.45,'g').x<ball.x);
  assert.deepEqual(frame(drop,.45).ball,frame(swap,.45).ball);
  for(const [scheme,front] of [['2-3 Zone',2],['3-2 Zone',3]]){
    const defense=frame(play(scheme),.42).players.filter(p=>p.side);
    assert.equal(defense.filter(p=>p.pose==='press').length,front);
    assert.equal(defense.filter(p=>p.pose==='anchor').length,5-front);
  }
});

test('both sides of a switch stay readable and the helper keeps the passer through the pop',()=>{
  const event={...play('Switch Defense'),shotType:'threePoint',defenderId:'h'};
  const actors=frame(event,.46).players.filter(p=>p.responding);
  assert.deepEqual(actors.map(p=>p.id),['h','i']);
  assert(at(event,.32,'h').y<at(event,.32,'i').y);
  assert(at(event,.51,'h').y>at(event,.51,'i').y);
  const passer=at(event,.69,'b'),helper=at(event,.69,'i');
  assert(Math.hypot(passer.x-helper.x,passer.y-helper.y)<.1);
  const drop={...event,court:{...event.court,defense:'Drop Coverage'}};
  assert(at(drop,.48,'h').x-at(drop,.32,'h').x>.072);
  assert(at(drop,.56,'h').x-at(drop,.56,'a').x>.16);
  assert.deepEqual(frame(event,.56).ball,frame(drop,.56).ball);
});

test('trap closes from the elbow while drop guard recovers before the pass',()=>{
 const trap=play('Double Team'),drop=play('Drop Coverage');
 const gap=(e,t,id)=>{
   const defender=at(e,t,id),handler=at(e,t,'b');
   return Math.hypot(handler.x-defender.x,handler.y-defender.y);
 };
 assert(gap(trap,.29,'f')>gap(trap,.43,'f')+.06);
 assert(gap(drop,.5,'g')<.1);
 assert(gap(drop,.5,'f')>.16);
});
