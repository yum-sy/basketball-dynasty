import {economy} from '../data/economy.js';
import {rules,luxuryTax,clamp} from './rules.js';
export function currentTax(s,payroll){
  const multiplier=(s.taxStreak??0)>=economy.repeaterSeasons?economy.repeaterMultiplier:1;
  return luxuryTax(payroll)*multiplier;
}
export function gamePayroll(s,annual=s.roster.reduce((sum,p)=>sum+p.salary,0)){
  return {salary:annual/29,tax:currentTax(s,annual)/29,minimum:Math.max(0,economy.minimumPayroll-annual)/29};
}
export function gameCostChange(s,annualChange){
  const annual=s.roster.reduce((sum,p)=>sum+p.salary,0);
  const before=gamePayroll(s,annual),after=gamePayroll(s,annual+annualChange);
  return (Math.max(annual+annualChange,economy.minimumPayroll)-Math.max(annual,economy.minimumPayroll))/29+after.tax-before.tax;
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
function receipts(fans,stadium,home,crisis=false){
  return {
    tickets:home?economy.ticketFloor+economy.ticketFacility*stadium+economy.ticketMarket*fans.market+economy.ticketSatisfaction*fans.satisfaction:0,
    merchandise:economy.merchandise+economy.merchMarket*fans.market+economy.merchStar*fans.stars,
    broadcast:economy.broadcast,
    sponsor:economy.sponsor+economy.sponsorPrestige*fans.prestige+(crisis?economy.crisisSponsor:0)
  };
}
export function bookGame(s,won,playoffs=false){
  const fans=fanMetrics(s),charges=gamePayroll(s);
  const cash={
    ...receipts(fans,s.buildings.stadium,s.home,s.money<0&&Object.values(s.coachProfiles??{}).includes('crisis')),
    minimum:-charges.minimum,operations:-economy.annualOperations/29,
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
export function financialClock(s,days){
  const end=s.day+days;
  if(s.money<0){
    s.crisisDay??=end;
    s.positiveDays=0;
  }
  if(s.crisisDay!=null){
    const deadline=s.crisisDay+economy.crisisDeadlineDays;
    const recovery=s.money>=0?s.day+economy.crisisRecoveryDays-s.positiveDays:Infinity;
    if(recovery<=end && recovery<=deadline){
      s.crisisDay=null;
      s.positiveDays=0;
    }else if(deadline<=end){
      if(s.money>=0)s.positiveDays+=Math.max(0,deadline-s.day);
      s.day=Math.max(s.day,deadline);
      s.phase='ended';
      s.reason='bankruptcy';
      s.opponent=null;
      return;
    }else if(s.money>=0)s.positiveDays+=days;
  }
  s.day=end;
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
  const previous=s.aiAccounts[team];
  const opening=previous?.cash??rules.openingMoney;
  const market=clamp((previous?.market??economy.baseMarket)+wins*.34-(29-wins)*.14,5,100);
  const satisfaction=clamp((previous?.satisfaction??economy.startFans)+wins*2-(29-wins),0,100);
  const fans={market,satisfaction,stars:prior.filter(p=>p.ovr>=85||p.legendary).length,
    prestige:Math.min(12,s.seasons.filter(year=>year.champion===team).length)};
  const revenue=receipts(fans,1,true);
  const homeGames=s.calendar.filter(round=>round.some(([home])=>home===team)).length;
  const income=homeGames*revenue.tickets+29*(revenue.merchandise+revenue.broadcast+revenue.sponsor)+wins*economy.winBonus;
  const tax=currentTax({taxStreak:previous?.taxStreak??0},cost);
  const cash=opening+income-Math.max(economy.minimumPayroll,cost)-tax-economy.annualOperations;
  const youth=prior.filter(p=>p.age<=24).length;
  const strategy=cash<0?'recovery':wins>=19?'contender':wins<=10?youth>=4?'youth':'rebuilding':'competitive';
  const budget=rules.cap*economy.budgets[strategy];
  s.aiAccounts[team]={cash,strategy,budget,wins,market,satisfaction,taxStreak:cost>rules.cap?(previous?.taxStreak??0)+1:0};
  return s.aiAccounts[team];
}

// A planning scenario, not a guaranteed payout. Keep market and roster fixed,
// omit win bonuses and use only fixtures whose home side is already known.
export function investmentPlan(s){
  const fixtures=s.phase==='regular'?s.calendar.slice(s.round):[];
  const home=fixtures.filter(round=>round.some(([host])=>host===s.team)).length;
  const gate=receipts(fanMetrics(s),s.buildings.stadium,true);
  const charges=gamePayroll(s);
  const perGame=gate.merchandise+gate.broadcast+gate.sponsor
    -charges.salary-charges.tax-charges.minimum-economy.annualOperations/29;
  const projected=s.money+perGame*fixtures.length+gate.tickets*home;
  const levels={...s.buildings,...s.coaches};
  const costs=Object.fromEntries(Object.entries(levels).map(([key,level])=>[key,level*3]));
  const available=Object.keys(levels).filter(key=>levels[key]<10);
  const affordable=key=>available.includes(key)&&costs[key]<=Math.min(s.money,projected);
  const injuries=s.roster.filter(p=>p.injury>0).length;
  const prospects=s.roster.filter(p=>p.age<=24 && p.potential>p.ovr).length;
  const returnThisYear=home*economy.ticketFacility;
  const choices=[
    ...(injuries?['medical']:[]),
    ...(returnThisYear>=costs.stadium?['stadium']:[]),
    ...(prospects?['training','head'].sort((a,b)=>levels[a]-levels[b]):[]),
    ...available.sort((a,b)=>levels[a]-levels[b])
  ];
  const key=choices.find(affordable);
  const after=key?projected-costs[key]+(key==='stadium'?returnThisYear:0):projected;
  return {key,after,projected,home,games:fixtures.length,injuries,prospects,returnThisYear,
    breakEven:Math.ceil(costs.stadium/economy.ticketFacility),maxed:!available.length};
}

// Project only commitments, not hypothetical renewals, future retirements or signings.
// Repeater status depends on salary actually booked in the current regular season.
export function futureCommitments(s,roster=s.roster){
  const payroll=roster.reduce((n,p)=>n+p.salary,0);
  const owed=roster.filter(p=>p.years>1||p.contractStartSeason===s.season+1);
  const salary=owed.reduce((n,p)=>n+p.salary,0);
  const booked=-(s.finance?.salary??0)+(s.phase==='regular'?(29-s.games)*payroll/29:0);
  const taxStreak=booked>rules.cap?(s.taxStreak??0)+1:0;
  const tax=currentTax({taxStreak},salary);
  return {salary,tax,places:owed.length,cost:Math.max(salary,economy.minimumPayroll)+tax};
}
