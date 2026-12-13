import {command} from '../../src/game.js';

export function signStartingFive(state){
  while(state.roster.length<5)state=command(state,'emergency');
  return state;
}
