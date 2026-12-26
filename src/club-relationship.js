import {available} from "./health.js";
import {clamp} from "./rules.js";

import {projectedMinutes} from "./rotation-strategy.js";
import {roleMinutes,rosterAssignments} from "./roster-plan.js";
import {matchBalance} from "../data/match-balance.js";

// Match the rotation editor, including manual minute overrides.
export function plannedRoleMinutes(s,p,slot){
  if(s.rotationStrategy)return projectedMinutes(s)[p.id]??0;
  if(p.minutes!=null)return p.minutes;
  if(slot)return roleMinutes(slot);
  return s.roster.indexOf(p)<5?matchBalance.rotation.starterMinutes:matchBalance.rotation.benchMinutes;
}
function concerns(s,p) {
  const game=s.history.length;
  const offers=[];
  const base={playerId:p.id,identityId:p.identityId,name:p.name};
  const propose=(kind,priority,evidence={},stat="minutes",direction="min",target=12)=>{
    offers.push({...base,...evidence,kind,priority,promise:{stat,direction,target}});
  };
  if (s.games>=20 && p.years===1 && !(p.contractStartSeason>s.season))
    propose("renewal",70);
  const last=s.history.at(-1)?.season===s.season || !game ? s.lastMatch : null;
  const row=last?.box?.[0]?.[p.id];
  const lastPlayer=last?.sides?.[0]?.find(other=>other.id===p.id);
  if (row) {
    const lastMinutes=Math.round(row.seconds/60);
    if (row.seconds>=32*60 && p.fatigue>=55)
      propose("workload",90,{lastMinutes},"minutes","max",24);
    if (row.threeAtt>=5 && row.threeMade<=1)
      propose("coldShot",64,{lastThreeMade:row.threeMade,lastThreeAtt:row.threeAtt},"threeAtt","min",3);
    if (last?.starters?.[0] && !last.starters[0].includes(p.id) &&
        row.seconds>0 && row.seconds<=24*60 && row.pts>=12)
      propose("benchBreak",78,{lastPoints:row.pts,lastMinutes},"minutes","min",16);
    const season=s.seasonRecords?.[p.identityId];
    const earlierGames=(season?.games??0)-Number(row.seconds>0);
    if (earlierGames>=3 && (row.seconds>0 || lastPlayer && available(lastPlayer))) {
      const prior=(season.seconds-row.seconds)/earlierGames/60;
      if (prior>=16 && prior-row.seconds/60>=8)
        propose("minutes",60,{lastMinutes,usualMinutes:Math.round(prior)});
    }
  }
  if ((p.version==="VETERAN" || p.age>=30) && p.joinedAtGame!=null &&
      game>=p.joinedAtGame && game-p.joinedAtGame<=2)
    propose("arrival",74);
  if(offers.length && s.roster.length>=5){
    const slot=s.rotationPlan && Object.entries(rosterAssignments(s)).find(([,id])=>id===p.id)?.[0];
    const planned=plannedRoleMinutes(s,p,slot);
    const depth=s.roster.filter(available).length;
    for(const offer of offers){
      const goal=offer.promise;
      if(goal.stat!=="minutes")continue;
      if(goal.direction==="max"){
        goal.target=Math.min(24,Math.max(12,planned-5));
      }else{
        // A bench breakout earns a longer shift. A player who lost his role
        // wants his old share back. Do not ask for more than regulation allows.
        const stretch=planned+(planned>=25?3:5);
        goal.target=Math.min(48,Math.max(goal.target,stretch,
          offer.usualMinutes??0,offer.kind==="benchBreak"?offer.lastMinutes+2:0));
      }
    }
    // A team with no bench cannot promise rest or a competitive minute increase.
    return offers.filter(o=>o.promise.stat!=="minutes" || depth>5);
  }
  return offers;
}

export function getRelationship(s) {
  if (s.mode!=="career" || s.phase!=="regular" || s.match || s.pending?.length) return null;
  const game=s.history.length, book=s.relationships;
  if (book?.decision?.game===game && book.decision.season===s.season)
    return s.roster.some(p=>p.identityId===book.decision.identityId)?book.decision:null;
  if (book && game-book.lastGame<3) return null;
  const clubDecision=s.clubIssues?.decision;
  const committedPlayer=clubDecision?.game===game && clubDecision.season===s.season &&
    ["shots","reserveMinutes"].includes(clubDecision.review) ? clubDecision.offer.identityId : null;
  let best=null,bestScore=-Infinity;
  for (const p of s.roster) {
    if (p.identityId===committedPlayer || p.temporary || p.emergency || !available(p)) continue;
    for (const offer of concerns(s,p)) {
      if (book?.seen?.[p.identityId]?.[offer.kind]===s.season) continue;
      // Give a different player story a turn if the same concern was just addressed.
      const since=game-(book?.lastByKind?.[offer.kind]??-Infinity);
      const score=offer.priority-(since<6?24:0);
      if (score>bestScore){best=offer;bestScore=score;}
    }
  }
  return best;
}

export function respondToRelationship(s,{playerId,choice}) {
  const offer=getRelationship(s);
  if (!offer || offer.response || offer.playerId!==playerId || !["talk","trust"].includes(choice))
    throw Error("선택을 확인하세요.");
  const game=s.history.length;
  const book=s.relationships??={seen:{}};
  book.lastGame=game;
  book.lastByKind??={};
  book.lastByKind[offer.kind]=game;
  book.seen[offer.identityId]??={};
  book.seen[offer.identityId][offer.kind]=s.season;
  book.decision={...offer,season:s.season,game,response:choice};
  if (choice==="talk") {
    const p=s.roster.find(player=>player.id===playerId);
    p.morale=clamp((p.morale??65)+1,0,100);
  }
}

export function settleRelationship(s,m) {
  const book=s.relationships, decision=book?.decision;
  if (s.mode!=="career" || !decision) return;
  delete book.decision;
  if (decision.response!=="trust" || s.season!==decision.season) return;
  const p=s.roster.find(player=>player.identityId===decision.identityId);
  if (!p) return;
  const live=m.sides[0].find(player=>player.identityId===decision.identityId);
  const seconds=m.box[0][live?.id]?.seconds??0;
  const threeAtt=m.box[0][live?.id]?.threeAtt??0;
  const promise=decision.promise??{stat:"minutes",direction:"min",target:12};
  const actual=promise.stat==="threeAtt"?threeAtt:seconds/60;
  const kept=promise.direction==="max"?actual<=promise.target:actual>=promise.target;
  const outcome=!live || !available(live)?"excused":kept?"kept":"missed";
  if (outcome!=="excused") p.morale=clamp((p.morale??65)+(outcome==="kept"?3:-2),0,100);
  book.lastResult={name:decision.name,kind:decision.kind,game:s.history.length,minutes:promise.direction==="max"?Math.ceil(seconds/60):Math.floor(seconds/60),threeAtt,promise,outcome};
}
