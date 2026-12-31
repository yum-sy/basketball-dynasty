import {rewardGrowthTargets,individualForecast} from './game.js';
import {identities} from './identity-play.js';
import {projectedMinutes} from './rotation-strategy.js';

// Rank only deterministic improvements the coach can actually grant.
// Keep the original roster order behind the suggestion and let the coach
// override it, including for a long-term project outside the rotation.
export function growthPick(s,starters){
  const targets=rewardGrowthTargets(s);
  if(!targets.length)return {targets};
  const mins=projectedMinutes(s);
  const style=identities.find(x=>x.id===s.identity?.id);
  const lead=s.tactics.focusId??[...starters].sort((a,b)=>b.ovr-a.ovr)[0]?.id;
  const serves=p=>style?.id==='ace'?p.id===lead:
    style?.id==='bench'?!starters.some(x=>x.id===p.id):
    style?.id==='towers'?['PF','C'].includes(p.pos):true;
  const change=g=>g.to-g.from;
  const rows=targets.map(player=>{
    const forecast=individualForecast(s,player.id);
    const gains=forecast.gains.filter(g=>g.key!=='potential').sort((a,b)=>change(b)-change(a));
    const minutes=mins[player.id]??0;
    const fit=minutes && serves(player) && gains.find(g=>style?.keys.includes(g.key));
    const gain=fit||gains[0];
    return {player,gain,minutes,aligned:!!fit,ovr:forecast.after-forecast.before};
  });
  const active=rows.filter(row=>row.minutes>0 && row.gain);
  if(!active.length)return {targets};
  // When there is no immediate style gain, favour the rotation as a whole.
  active.sort((a,b)=>Number(b.aligned)-Number(a.aligned) ||
    change(b.gain)*b.minutes-change(a.gain)*a.minutes || b.ovr-a.ovr);
  const pick=active[0];
  return {...pick,targets:[pick.player,...targets.filter(p=>p!==pick.player)]};
}
