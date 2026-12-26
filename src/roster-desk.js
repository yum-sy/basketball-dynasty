import {rotationSlots,rosterAssignments,tacticalRating} from './roster-plan.js';
import {trainingPotential} from './training-caps.js';
import {rules} from './rules.js';

const storageKey=(s,kind)=>'bd-desk-'+s.mode+'-'+s.team+'-'+kind;
function read(s,kind){
  try{
    const data=JSON.parse(localStorage.getItem(storageKey(s,kind)));
    if(Array.isArray(data))return data;
  }catch{/* disabled storage */}
  return [];
}
function write(s,kind,data){
  try{localStorage.setItem(storageKey(s,kind),JSON.stringify(data));return true;}
  catch{return false;}
}
export const stars=s=>new Set(read(s,'favorites'));
export function toggleStar(s,p){
  const favorites=stars(s);
  if(favorites.has(p.identityId))favorites.delete(p.identityId);
  else favorites.add(p.identityId);
  return write(s,'favorites',[...favorites]);
}
export function rosterMetrics(s,p){
  return {
    energy:Math.max(0,100-p.fatigue),
    growth:Math.max(0,trainingPotential(p)-p.ovr),
    fit:Math.round(tacticalRating(p,p.pos,s.tactics))
  };
}
export function orderedRoster(s,order,favorites){
  const plan=rosterAssignments(s);
  const rows=rotationSlots.flatMap(slot=>{
    const p=s.roster.find(player=>player.id===plan[slot]);
    if(!p)return [];
    const metrics=rosterMetrics(s,p);
    return [{p,slot,metrics,starred:favorites.has(p.identityId)}];
  });
  if(order==='favorite')rows.sort((a,b)=>Number(b.starred)-Number(a.starred));
  else if(order!=='rotation')rows.sort((a,b)=>b.metrics[order]-a.metrics[order]);
  return rows;
}

// Keep quick slots local to the club. Only portable plan choices are stored;
// never overwrite minute assignments, opponent matchups, or game state.
export function getPresets(s){
  const slots=read(s,'plans');
  return Array.from({length:3},(_,index)=>{
    const plan=slots[index];
    if(!plan||!rules.offense.includes(plan.offense)||!rules.defense.includes(plan.defense))return null;
    const {offense,defense,tempo,outside,focus}=plan;
    const star=s.roster.find(p=>p.identityId===focus);
    return {offense,defense,tempo:[-1,0,1].includes(tempo)?tempo:0,outside:[-1,0,1].includes(outside)?outside:0,
      focusId:star?.id??'',missing:Boolean(focus&&!star)};
  });
}
export function savePreset(s,index,{offense,defense,tempo,outside,focusId}){
  if(!Number.isInteger(index)||index<0||index>2)return false;
  const slots=read(s,'plans').slice(0,3);
  slots[index]={offense,defense,tempo,outside,focus:s.roster.find(p=>p.id===focusId)?.identityId};
  return write(s,'plans',slots);
}
