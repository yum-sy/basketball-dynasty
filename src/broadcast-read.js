import {command} from './game.js';

// The committed state may trail the visible score by several compressed plays.
// Inspect only finished possessions, never commit the partially seen shot or
// show the coach how a free throw ends before the ball reaches the basket.
export function viewedMatch(state,clip,finished){
  if(!clip || clip.before!==state)return state.match;
  if(finished)return clip.next.match??clip.next.lastMatch;
  const prior=clip.count>1?command(state,'step',{count:clip.count-1}).match:state.match;
  return {...prior,active:clip.event.court.active};
}

export function playCaption(event,localize,t){
  if(!event)return '';
  if(event.type==='block'||event.type==='steal'){
    const play=event.type==='block'?t('블록','Block'):t('스틸','Steal');
    if(event.defenderName)return localize(event.defenderName)+' · '+play+' ← '+localize(event.name);
    return localize(event.name)+' · '+(event.type==='block'?t('블록당함','Blocked'):t('공 뺏김','Stripped'));
  }
  return localize(event.text);
}

const suffix=/^(?:jr|sr|ii|iii|iv|v|주니어|시니어|[2-5]세)\.?$/i;
function parts(name){
  const words=name.trim().split(/\s+/);
  if(words.length>1 && suffix.test(words.at(-1)))words.pop();
  return words;
}
export function surname(name){
  return parts(name).at(-1);
}
export function courtNames(sides,localize){
  const names=new Map(), counts=new Map();
  for(const side of sides??[])for(const player of side){
    const name=localize(player.name);
    const key=surname(name);
    names.set(player.name,name);
    counts.set(key,(counts.get(key)??0)+1);
  }
  const labels=new Map(), used=new Set();
  for(const [id,name] of names){
    const words=parts(name);
    const last=words.at(-1);
    let label=last;
    if(counts.get(last)>1 && words.length>1){
      const first=words[0];
      label=/^[A-Za-z]/.test(first)?first[0]+'. '+last:first+' '+last;
      if(used.has(label))label=name;
    }
    labels.set(id,label);
    used.add(label);
  }
  return name=>labels.get(name)??surname(localize(name));
}
