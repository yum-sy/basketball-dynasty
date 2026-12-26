import {createGame,command,rewardExchangeTargets} from '../src/game.js';
import {teams} from '../src/data.js';
function manageReward(s){
  const best=[...s.roster].sort((a,b)=>b.ovr-a.ovr);
  const choice=s.reward.offers.includes('teamPractice')?'teamPractice':'draw';
  s=command(s,'reward',{choice});
  if(s.pending.length){
    const pick=s.pending[0],owned=best.find(p=>p.identityId===pick.identityId),weak=best.at(-1);
    const eligible=new Set(rewardExchangeTargets(s,pick).map(p=>p.id));
    const target=best.find(p=>eligible.has(p.id));
    const action=owned&&owned.stars<5?'star':!owned&&pick.ovr>weak.ovr?'sign':target?'exchange':'pass';
    s=command(s,'sign',{action,releaseId:weak.id,targetId:target?.id});
  }
  return s;
}
let repeat=0,shared=0,rerolls=0;
const refresh=process.argv.includes('--refresh');
const stats={},missions={};
for(let i=0;i<8;i++){
 let s=createGame('legendary',teams[i],12345+i),prev=[];
 while(s.phase==='regular'){
  s=command(command(s,'autoLineup',{mode:'overall'}),'skip');
  const rows=Object.values(s.lastMatch.box[0]);
  for(const key of ['ast','stl','blk','threeMade','reb','oreb','bench','double','pts','tov']){
    (stats[key]??=[]).push(rows.reduce((n,r)=>n+(key==='bench'?(!s.lastMatch.starters[0].includes(r.id)?r.pts:0):key==='double'?Number(r.pts>=10):r[key]),0));
  }
  const same=s.reward.offers.filter(k=>prev.includes(k)).length;
  repeat+=Number(same===2);shared+=Number(same>0);prev=s.reward.offers;
  const m=s.reward.goal;
  if(m)(missions[m.key]??=[]).push(+m.hit);
  if(refresh && s.stamps>=3 && s.reward.canRefresh && !s.reward.offers.includes('teamPractice')){
    s=command(s,'refreshOffers');
    rerolls++;
  }
  s=manageReward(s);
 }
 console.log(i,s.floor,s.wins);
}
console.log({repeat,shared,rerolls});
for(const [k,v] of Object.entries(stats))console.log(k,[.25,.5,.75].map(q=>v.sort((a,b)=>a-b)[Math.floor(v.length*q)]));
for(const [k,v] of Object.entries(missions))console.log(k,v.reduce((a,b)=>a+b)/v.length);
