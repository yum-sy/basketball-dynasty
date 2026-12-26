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

const suffix=/^(?:jr|sr|ii|iii|iv|v|주니어|시니어|[이삼사오2-5]세)\.?$/i;
function parts(name){
  const words=name.trim().split(/\s+/);
  if(words.length>1 && suffix.test(words.at(-1)))words.pop();
  return words;
}
export function surname(name){
  return parts(name).at(-1);
}
// Keep one-syllable surnames attached to a readable given name. Very long
// families use a given name instead of squeezing glyphs into the court tag.
function tag(words){
  const last=words.at(-1);
  if(words.length===1)return last;
  if(/^[가-힣]$/.test(last))return words[0].length>4?words[0]:words[0]+' '+last;
  if(last.length>(/[가-힣]/.test(last)?5:10) && words[0].length>=2)return words[0];
  return last;
}
export function courtNames(sides,localize){
  const names=new Map(), counts=new Map();
  for(const side of sides??[])for(const player of side){
    const words=parts(localize(player.name));
    const key=tag(words);
    names.set(player.name,words);
    counts.set(key,(counts.get(key)??0)+1);
  }
  const labels=new Map(), used=new Set();
  for(const [id,words] of names){
    const key=tag(words);
    let label=key;
    if(counts.get(key)>1 && words.length>1){
      const first=words[0], last=words.at(-1);
      label=/^\p{Script=Latin}/u.test(first)?first[0]+'. '+last:first+' '+last;
    }
    if(used.has(label))label=localize(id);
    labels.set(id,label);
    used.add(label);
  }
  return name=>labels.get(name)??tag(parts(localize(name)));
}

// Describe the scheme that was actually on the floor. These are opposing
// choices, not counterfactual claims about why a player made or missed.
const coverReads={
  '2-3 Zone':['2–3 골밑 밀집','2–3 packs paint'],
  '3-2 Zone':['3–2 외곽 견제','3–2 guards arc'],
  'Switch Defense':['스위치 수비','Switch'],
  'Drop Coverage':['골밑 후퇴','Drop'],
  'Double Team':['더블 팀','Double team'],
  'Full Court Press':['전방 압박','Press'],
  'Man to Man':['맨투맨','Man-to-man']
};
const attackReads={
  'Pick and Roll':['픽 앤 롤','Pick & roll'],
  'Triangle Offense':['트라이앵글','Triangle'],
  'Five Out':['파이브 아웃','Five out'],
  'Run and Gun':['속공','Fast break'],
  Isolation:['1대1','Isolation'],
  'Post Up':['포스트업','Post up'],
  'Motion Offense':['모션 오펜스','Motion']
};
export function oppositionRead(event,t){
  const c=event.court;
  if(!c)return '';
  if(event.side===1){
    const attack=attackReads[c.offense];
    return attack?t('상대 공격 · '+attack[0],'Rival attack · '+attack[1]):'';
  }
  if(c.previousCover && c.previousCover!==c.defense && coverReads[c.defense]){
    const [ko,en]=coverReads[c.defense];
    return t('상대 수비 변경 → '+ko,'Defense → '+en);
  }
  if(c.closeOut)return t('상대 외곽 압박','vs Closeout');
  if(c.offense==='Pick and Roll'&&c.defense==='Switch Defense')return t('상대 마크 교대','vs Switch');
  if(c.offense==='Pick and Roll'&&c.defense==='Man to Man')return t('상대 추격','vs Chase');
  const read=coverReads[c.defense];
  return read?t('상대 '+read[0],'vs '+read[1]):'';
}

// A post call does not guarantee a post touch. In particular the simulation
// records assisted kicks separately. Never turn a solo pull-up into a pass.
export function executionPath(event,report,t){
  if(!report.path)return '';
  if(event.court?.offense==='Post Up' && !event.assistId && event.shotType==='threePoint'){
    return t('외곽 선택 · 3점','Outside three');
  }
  if(event.court?.offense==='Pick and Roll' && !event.assistId &&
      ['threePoint','midrange'].includes(event.shotType)){
    return event.shotType==='threePoint'?t('풀업 3점','Pull-up 3'):t('풀업 2점','Pull-up 2');
  }
  return report.path;
}
