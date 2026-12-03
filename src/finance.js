import {economy} from '../data/economy.js';
import {rules,luxuryTax,clamp} from './rules.js';
export function currentTax(s,payroll){
  const multiplier=(s.taxStreak??0)>=economy.repeaterSeasons?economy.repeaterMultiplier:1;
  return luxuryTax(payroll)*multiplier;
}
export function gamePayroll(s,annual=s.roster.reduce((sum,p)=>sum+p.salary,0)){
  return {salary:annual/29,tax:currentTax(s,annual)/29};
}
export function gameCostChange(s,annualChange){
  const annual=s.roster.reduce((sum,p)=>sum+p.salary,0);
  const before=gamePayroll(s,annual),after=gamePayroll(s,annual+annualChange);
  return after.salary+after.tax-before.salary-before.tax;
}
export function recruitmentBudget(s,annualChange){
  const perGame=gameCostChange(s,annualChange);
  let min=0,max=0;
  if(s.phase==='regular')min=max=Math.max(0,29-s.games);
  if(s.phase==='playoffs'){
    const {round,series}=s.playoffs;
    const matchup=series.find(x=>x.a===s.team || x.b===s.team);
    if(matchup){
      const target=round===4?3:2;
      const opponentWins=matchup.a===s.team?matchup.bw:matchup.aw;
      min=round===4?target-Math.max(matchup.aw,matchup.bw):target-opponentWins;
      max=2*target-1-matchup.aw-matchup.bw;
      for(let next=round+1;next<=4;next++)max+=next===4?5:3;
    }
  }
  return {perGame,min,max,shortTotal:perGame*min,longTotal:perGame*max};
}
export function fanMetrics(s){
  return {
    market:s.fanbase??economy.baseMarket,
    satisfaction:s.fans??economy.startFans,
    prestige:Math.min(12,s.seasons.filter(year=>year.champion===s.team).length),
    stars:s.roster.reduce((v,p)=>v+Number(p.ovr>=85||p.legendary),0)
  };
}
export function bookGame(s,won,playoffs=false){
  const fans=fanMetrics(s),charges=gamePayroll(s);
  const cash={
    tickets:s.home?economy.ticketFloor+economy.ticketFacility*s.buildings.stadium+economy.ticketMarket*fans.market+economy.ticketSatisfaction*fans.satisfaction:0,
    merchandise:economy.merchandise+economy.merchMarket*fans.market+economy.merchStar*fans.stars,
    broadcast:economy.broadcast,
    sponsor:economy.sponsor+economy.sponsorPrestige*fans.prestige+(s.money<0&&Object.values(s.coachProfiles??{}).includes('crisis')?economy.crisisSponsor:0),
    performance:playoffs?(won?3:1):won?economy.winBonus:0,
    salary:playoffs?0:-charges.salary,tax:playoffs?0:-charges.tax,
    postseason:playoffs?-(charges.salary+charges.tax):0
  };
  s.finance??={};
  for(const [key,amount] of Object.entries(cash)){
    s.finance[key]=(s.finance[key]??0)+amount;
    s.money+=amount;
  }
  const homegrown=s.roster.filter(p=>p.team===s.team&&!p.emergency).length;
  s.fanbase=clamp(fans.market+(won?.34:-.14)+fans.stars*.025+homegrown*.014,5,100);
  s.fans=clamp(s.fans+(won?2:-1),0,100);
}
export function closeAccounts(s){
  const finance=s.finance??{};
  const last=s.seasons.at(-1);
  if(last){last.finance={...finance};last.fanbase=s.fanbase??economy.baseMarket;}
  s.taxStreak=-(finance.salary??0)>rules.cap?(s.taxStreak??0)+1:0;
  s.finance={};
}
export function planClub(s,team,prior){
  s.aiAccounts??={};
  const teamRow=s.table[team],wins=teamRow?.w??14;
  const cost=prior.reduce((n,p)=>n+(p.salary??0),0);
  const opening=s.aiAccounts[team]?.cash??80;
  const receipts=113+2.45*wins+prior.filter(p=>p.ovr>=85||p.legendary).length*3;
  const cash=clamp(opening+receipts-cost-luxuryTax(cost),-200,400);
  const youth=prior.filter(p=>p.age<=24).length;
  const strategy=cash<0?'recovery':wins>=19?'contender':wins<=10?youth>=4?'youth':'rebuilding':'competitive';
  const budget=rules.cap*economy.budgets[strategy];
  s.aiAccounts[team]={cash,strategy,budget,wins};
  return s.aiAccounts[team];
}
