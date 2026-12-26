// The current possession is already simulated. Batch changes at its boundary
// so editing a pending selection cannot spend familiarity more than once.
import {command} from './game.js';
export function atBoundary(next,pending){
  if(!next.match || !pending)return next;
  let result=next;
  if(pending.tactics){
    const {offense,defense,focusId,tempo,outside}=pending.tactics;
    result=command(result,'tactics',{offense,defense,focusId,tempo,outside});
  }
  for(const side of [0,1]){
    const tactic=pending.calls?.[side];
    if(tactic)result=command(result,'callPlay',{side,tactic});
  }
  if(pending.timeout===true)result=command(result,'timeout');
  return result;
}
