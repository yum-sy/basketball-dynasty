import {available} from "./health.js";
import {positions} from "./rules.js";

const blankSide=()=>({reb:0,tov:0,threeMade:0,threeAtt:0});

function boxTotals(box){
  if(!Array.isArray(box) || box.length!==2)return null;
  const sides=box.map(side=>Object.values(side??{}));
  if(sides.some(rows=>!rows.length))return null;
  return sides.map(rows=>rows.reduce((sum,row)=>{
    for(const key of Object.keys(sum))sum[key]+=row[key]??0;
    return sum;
  },blankSide()));
}

// The halves are compared against the teams actually faced, including temporary players.
export function recordHalfGame(state,match){
  if(state.mode!=="career" || state.phase!=="regular" || state.games>=15)return;
  const game=state.games+1, totals=boxTotals(match.box);
  if(!totals)return;
  const current=state.firstHalfStats?.season===state.season?state.firstHalfStats:null;
  if(current?.lastGame>=game)return;
  const half=current??{season:state.season,count:0,lastGame:0,sides:[blankSide(),blankSide()]};
  for(const [i,side] of totals.entries()){
    for(const key of Object.keys(side))half.sides[i][key]+=side[key];
  }
  half.count++;half.lastGame=game;
  state.firstHalfStats=half;
}

function evidence(state){
  const half=state.firstHalfStats;
  const recorded=half?.season===state.season && half.count>0;
  if(recorded && half.count>=3)return {count:half.count,sides:half.sides};
  // Pre-tracking saves can contain up to three genuine two-sided rebounding/turnover lines.
  const recent=(state.recentTeamStats??[]).filter(r=>r.season===state.season &&
    r.totals?.length===2 && r.totals.every(s=>Number.isFinite(s?.reb) && Number.isFinite(s?.tov))).slice(-3);
  if(recorded && half.count>=recent.length)return {count:half.count,sides:half.sides};
  if(recent.length){
    const sides=[blankSide(),blankSide()];
    for(const r of recent)for(const [i,side] of r.totals.entries()){
      sides[i].reb+=side.reb;sides[i].tov+=side.tov;
    }
    return {count:recent.length,sides};
  }
  const last=state.history?.at(-1);
  const totals=last?.phase==="regular" && last.season===state.season && boxTotals(state.lastMatch?.box);
  return {count:totals?1:0,sides:totals||[blankSide(),blankSide()]};
}

function depth(state){
  const players=state.roster.filter(available);
  const missing=positions.find(pos=>!players.some(p=>p.pos===pos || p.secondaryPositions?.includes(pos)));
  return {available:players.length,injured:state.roster.length-players.length,position:missing??null};
}

export function allStarBreakReport(state){
  if(state.mode!=="career" || state.phase!=="regular" || state.games!==15 || state.match)return null;
  const {count,sides:[us,them]}=evidence(state);
  const report={season:state.season,games:15,sampleGames:count,...depth(state),comparisonKind:null,own:null,opponent:null};
  if(report.available<7 || (report.position && report.injured))return {...report,kind:"depth"};
  if(!count)return {...report,kind:"limited"};
  // Compare material per-game deficits on comparable scales; one stray miss is insufficient.
  const rates=[
    {kind:"rebounds",own:us.reb/count,opponent:them.reb/count,priority:(them.reb-us.reb)/(3*count)},
    {kind:"turnovers",own:us.tov/count,opponent:them.tov/count,priority:(us.tov-them.tov)/(2*count)},
  ];
  if(us.threeAtt>=8*count && them.threeAtt>=8*count){
    const own=100*us.threeMade/us.threeAtt,opponent=100*them.threeMade/them.threeAtt;
    rates.push({kind:"perimeter",own,opponent,priority:(opponent-own)/4});
  }
  const worst=rates.sort((a,b)=>b.priority-a.priority)[0];
  const compared={...report,comparisonKind:worst.kind,own:Number(worst.own.toFixed(1)),opponent:Number(worst.opponent.toFixed(1))};
  if(worst.priority>=1)return {...compared,kind:worst.kind};
  if(report.position || report.available<9)return {...report,kind:"depth"};
  return {...compared,kind:count===15?"keep":"limited"};
}

export function halfSeasonTarget(report){
  if(report.kind==="depth")return report.position??"style-sixth";
  return {rebounds:"style-rebounder",turnovers:"style-playmaker",perimeter:"attr-threePoint"}[report.kind]??null;
}
