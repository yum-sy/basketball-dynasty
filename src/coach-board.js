import {sets,movementRead} from './choreography.js';
import {projectedMinutes} from './rotation-strategy.js';
import {identities} from './identity-play.js';
import {branchOf} from './identity-branches.js';


const calls={
 roll:['스크린 뒤 골밑으로','Roll to the rim'],pop:['스크린 뒤 외곽으로','Pick and pop'],
 screenDrive:['스크린 타고 돌파','Turn the corner'],postKick:['외곽으로 킥아웃','Kick out'],
 postCut:['골밑 컷인','Cut off the post'],postSeal:['골밑 자리 선점','Seal the paint'],
 flare:['외곽으로 빠져나가기','Flare to the wing'],stepBack:['스텝백','Step back'],
 backdoor:['수비 뒤로 컷인','Backdoor cut'],drive:['돌파','Drive'],
 breakWing:['속공 외곽 지원','Fill the wing'],breakRim:['골밑으로 질주','Run the lane'],pullUp:['풀업','Pull up']
};
export function routeCall(clip,t,translate,localize){
  if(t<.32||t>=.68)return '';
  const event=clip.event;
  const action=movementRead(event,clip.court.sides);
  if(!calls[action] || (event.court.offense==='Pick and Roll' && t<.51) ||
    (action==='stepBack' && t<.5))return '';
  return localize(event.name)+' · '+translate(...calls[action]);
}

// Use the same frontcourt coordinates as the broadcast. Numbering connects
// the five court positions to the corresponding players, even for two guards.
export function formationPoints(scheme){
  const points=sets[scheme].map(([x,y])=>[12+136*y,12+(1-x)*300]);
  // Offset the two bigs around the pick to leave room for the numbered badges.
  if(scheme==='Pick and Roll'){
    points[3][0]+=9;
    points[4][0]-=3;
    points[4][1]-=4;
  }
  return points;
}

export function tacticsBoard(s,five,scheme,{rosterText:t,localize,h,btn}){
  if(!five.length || !sets[scheme])return '';
  const minutes=projectedMinutes(s);
  const points=formationPoints(scheme);
  const court=points.slice(0,five.length).map(([x,y],i)=>
    '<g transform="translate('+x+' '+y+')"><circle r="9" stroke="#081e2b" stroke-width="2" fill="'+(i?'#b8f0d7':'#ffbd5d')+'"/><text text-anchor="middle" y="4" fill="#122d39">'+(i+1)+'</text></g>').join('');
  const rows=five.map((p,i)=>{
    const name=h(localize(p.name));
    return btn('player','<i>'+(i+1)+'</i><span>'+name+'</span><b>'+minutes[p.id]+t('분','m')+'</b>','',
      'data-id="'+h(p.id)+'" aria-label="'+name+' '+minutes[p.id]+t('분',' min')+'"');
  }).join('');
  return '<div class="schemeMap"><svg aria-hidden="true" viewBox="0 0 160 130"><g fill="none" stroke="#80aaa2" stroke-width="1.5"><path d="M5 6H155V126H5Z M56 6V53H104V6" /><circle cx="80" cy="53" r="18"/><path d="M14 6V31 A68 68 0 0 0 146 31V6 M72 13H88"/></g><circle cx="80" cy="18" r="4" stroke="#ffae6f" fill="none" stroke-width="2"/>'+court+'</svg><div><small>'+t(s.match?'코트 위 · 목표 시간':'선발 · 목표 시간',s.match?'On court · Target':'Starters · Target')+'</small>'+rows+'</div></div>';
}

export function cabinetData(s){
  const tower=s.mode==='legendary';
  const past=s.seasons.map(row=>tower?
    {won:row.result==='clear',identity:row.lastDuel?.identity,wins:row.wins,floor:row.floor}:
    {won:row.champion===s.team,year:row.season,wins:row.wins});
  if(tower && s.phase==='ended')past.push({won:s.reason==='clear',identity:s.identity,wins:s.wins,floor:s.floor});
  if(!tower && s.phase==='offseason')past.push({won:s.champion===s.team,year:s.season,wins:s.wins});
  const titles=past.filter(x=>x.won);
  return {titles,played:past.length,best:Math.max(s.wins,...past.map(r=>r.wins??0)),
    peak:Math.max(s.floor??0,...past.map(r=>r.floor??0))};
}
const cup='<svg aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="#cb772e" d="M2 4h20v6h-2v2h-3v-2h3V6H4v4h3v2H4v-2H2zM10 13h4v6h4v3H6v-3h4z"/><path fill="#ffcb5a" d="M6 2h12v9h-2v3h-2v2h-4v-2H8v-3H6zM8 18h8v2H8z"/><path fill="#fff3ae" d="M6 2h12v2H6zM8 5h2v6H8z"/></svg>';
export function trophyRoom(s,{rosterText:t}){
  const {titles,played,best,peak}=cabinetData(s);
  const tower=s.mode==='legendary';
  const style=b=>t(b.ko,b.en);
  const honors=titles.slice().reverse().map(x=>{
    const type=branchOf(x.identity)??identities.find(b=>b.id===x.identity?.id);
    return '<span>'+cup+(tower?(type?style(type):t('타워 정복','Tower clear')):x.year+'–'+String(x.year+1).slice(2))+'</span>';
  }).join('');
  const unlocked=new Set(titles.map(x=>x.identity?.id).filter(Boolean));
  return '<details class="trophyRoom"><summary>'+cup+'<b>'+t('감독 트로피 룸','Trophy room')+' · '+titles.length+'</b><small>'+t('최다 ','Best ')+best+t('승','W')+(tower&&peak?' · '+peak+'F':'')+'</small></summary><div>'+
    '<p>'+t('완료한 '+(tower?'도전 ':'시즌 '),tower?'Runs finished · ':'Seasons finished · ')+played+(tower?t(' · 정복 철학 ',' · Styles cleared ')+unlocked.size+'/'+identities.length:'')+'</p>'+
    (honors||'<p>'+t(tower?'15층을 정복해 첫 트로피를 획득하세요.':'챔피언 결정전에서 첫 트로피에 도전하세요.',tower?'Clear floor 15 to earn a trophy.':'Win the finals to earn a trophy.')+'</p>')+
    (tower?'<div>'+identities.map(b=>'<i class="'+(unlocked.has(b.id)?'earned':'')+'">'+(unlocked.has(b.id)?'★ ':'☆ ')+style(b)+'</i>').join('')+'</div>':'')+'</div></details>';
}
