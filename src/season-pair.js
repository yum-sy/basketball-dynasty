import {players} from './data.js';
import {legendaryPool} from './legend-rosters.js';
import {specialistDrills,trainingRestriction} from './training.js';
import {attributeCeiling} from './training-caps.js';

// Keep only source references. A traded player's two cards from the same
// season count once. The collection grants no attributes or extra copies.
export function collectSeason(state,card){
  if(!card?.identityId || !Number.isInteger(card.year) || !card.team || card.emergency)return;
  const album=state.seasonCards??={};
  const key='p:'+card.identityId;
  const owned=album[key]??=[];
  if(!owned.some(row=>row.year===card.year))
    owned.push({year:card.year,team:card.team,id:card.sourceSeasonId??card.id});
}

const tactics={
  shooting:'Five Out',playmaking:'Motion Offense',handling:'Isolation',
  rebounding:'Post Up',physical:'Run and Gun',defense:'Man to Man'
};
function tacticFor(key,category){
  if(['interiorDefense','block','defensiveRebound'].includes(key))return 'Drop Coverage';
  if(key==='steal')return 'Full Court Press';
  if(['strength','offensiveRebound'].includes(key))return 'Post Up';
  return tactics[category];
}
const skills=Object.entries(specialistDrills).flatMap(([category,keys])=>keys.map(key=>({category,key})));
export function seasonPairs(s,p){
  if(!p)return [];
  const owned=s.seasonCards?.['p:'+p.identityId];
  if(!Array.isArray(owned))return [];
  const pairs=[];
  for(const ref of owned){
    if(ref.year===p.year)continue;
    const pool=s.mode==='legendary'?legendaryPool(ref.team):players;
    const source=pool.find(v=>v.identityId===p.identityId && v.id===ref.id && v.year===ref.year);
    if(!source)continue;
    const keys=skills.filter(({key})=>Number.isFinite(p.attributes?.[key]) && Number.isFinite(source.attributes?.[key]));
    if(!keys.length)continue;
    // Prefer the alternate season's distinguishing skills. A stronger active
    // version can still use the film for tactics, with no artificial growth.
    const score=k=>source.attributes[k]*2-p.attributes[k];
    keys.sort((a,b)=>score(b.key)-score(a.key));
    const trainable=s.mode==='career' && keys.find(({key,category})=>
      source.attributes[key]>p.attributes[key] && attributeCeiling(p,key)>p.attributes[key] &&
      !trainingRestriction(p,s,category));
    const {key,category}=trainable||keys[0];
    pairs.push({year:source.year,ovr:source.ovr,key,source:source.attributes[key],current:p.attributes[key],
      drill:trainable?category:null,tactic:tacticFor(key,category)});
  }
  return pairs.sort((a,b)=>b.year-a.year);
}
