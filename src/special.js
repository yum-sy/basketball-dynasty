import {wonMatch} from './match.js';
import {players} from './data.js';
import {random} from './rules.js';
import {specialBalance as b,themes} from '../data/special.js';
const pools=new Map();
function pool(theme){
  if(!pools.has(theme.id))pools.set(theme.id,players.filter(theme.includes));
  return pools.get(theme.id);
}
export function specialOptions(state){
  const active=state?.mode==='career'&&state.special?.active;
  const theme=themes.find(t=>t.id===active?.id);
  return theme?{label:theme.label,remaining:active.remaining,pool:pool(theme)}:null;
}
function winAchievement(s,name,coins){
  if(!s.achievements.includes(name)){s.achievements.push(name);s.coins+=coins;}
}
function matchMilestones(s){
  const box=Object.values(s.lastMatch.box[0]),won=wonMatch(s.lastMatch);
  const sum=stat=>box.reduce((n,r)=>n+r[stat],0);
  for(const [stat,thresholds,label] of [['pts',[30,40,50,60],'득점'],['reb',[15,20,25],'리바운드'],['ast',[12,15,20],'어시스트'],['stl',[5,7,10],'스틸'],['blk',[5,7,10],'블록']]){
    const top=Math.max(...box.map(p=>p[stat]));
    for(const mark of thresholds)if(top>=mark)winAchievement(s,stat==='ast'?label+' '+mark+'개':'한 경기 '+mark+label,2+thresholds.indexOf(mark));
  }
  for(const mark of [14,18,22])if(sum('threeMade')>=mark)winAchievement(s,'한 경기 3점슛 '+mark+'개',2);
  if(box.some(r=>[r.pts,r.ast,r.reb,r.blk,r.stl].filter(v=>v>=10).length>=3))winAchievement(s,'트리플 더블',5);
  if(!won)return;
  if(s.lastMatch.quarter>4)winAchievement(s,'연장 승부',2);
  for(const wins of [5,10,15,20,25,29])if(s.wins>=wins)winAchievement(s,'시즌 '+wins+'승',3);
  if(s.roster.slice(0,5).length===5&&s.roster.slice(0,5).every(p=>p.age<=24))winAchievement(s,'세대 교체',4);
  const key=s.tactics.offense;
  s.tacticWins??={};s.tacticWins[key]=(s.tacticWins[key]??0)+1;
  for(const mark of [5,25,100])if(s.tacticWins[key]>=mark)winAchievement(s,key+' '+mark+'승',3);
}
export function updateSpecial(state,completedMatch=false){
  if(state.mode!=='career')return;
  const s=state.special??={active:null,queue:[],unlocked:[],eligibleAt:{},games:0};
  if(completedMatch){
    s.games++;
    matchMilestones(state);
    if(s.active && --s.active.remaining===0){
      s.eligibleAt[s.active.id]=s.games+b.cooldown;s.active=null;
    }
  }
  for(const theme of themes){
    if(state.achievements.includes(theme.achievement)&&!s.unlocked.includes(theme.id)&&pool(theme).length>=2){
      s.unlocked.push(theme.id);s.queue.push(theme.id);
    }
  }
  if(s.active)return;
  if(s.queue.length){s.active={id:s.queue.shift(),remaining:b.firstGames};return;}
  if(completedMatch)for(const id of s.unlocked){
    if(s.games<(s.eligibleAt[id]??Infinity))continue;
    s.eligibleAt[id]=s.games+b.recheck;
    if(random(state)<b.returnChance){s.active={id,remaining:b.returnGames};break;}
  }
}
