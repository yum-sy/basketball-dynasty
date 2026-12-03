// Editable gameplay balance. Monetary amounts are millions of game dollars.
export const rules = {
  openingCoins: 100, openingMoney: 150, cap: 150,
  emergencyFee:.25, coachFee:2, coachProfiles:['prospect','veteran','morale','crisis'],
  taxBands: [[15,1.5],[15,2.5],[15,4],[Infinity,6]],
  salaries: [[100,50],[95,40],[90,30],[85,20],[80,12],[70,7],[60,3],[50,1],[0,.5]],
  grants: [10,15,20,25,30,40], stars: [0,0,.02,.04,.07,.10],
  opponentBands:[[10,.10,.30],[20,.15,.40],[35,.25,.50],[50,.30,.55],[65,.40,.65],[82,.45,.75]],
  retirement:[[45,.90],[44,.75],[43,.60],[42,.45],[41,.30],[40,.20],[38,.12],[35,.05],[30,.01],[0,.001]],
  rosterSize: 12, quarter: 720, overtime: 300,
  shots:{dunk:.85,inside:.65,layup:.58,post:.48,midrange:.42,threePoint:.35,freeThrow:.75},
  training:{
    shooting:['midrange','threePoint','freeThrow'],scoring:['insideScoring','driving','postScoring'],
    playmaking:['passing','ballHandling','offBallMovement'],defense:['perimeterDefense','interiorDefense','steal','block','defensiveRebound'],
    physical:['speed','strength','vertical','stamina']
  },
  exchange: [[100,25],[95,18],[90,12],[80,8],[70,5],[60,3],[50,2],[0,1]],
  offense: ['Pick and Roll','Triangle Offense','Five Out','Run and Gun','Isolation','Post Up','Motion Offense'],
  defense: ['Man to Man','2-3 Zone','3-2 Zone','Switch Defense','Full Court Press','Double Team','Drop Coverage']
};
export const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
export function random(s) {
  s.rng = (Math.imul(s.rng,1664525)+1013904223)>>>0;
  return s.rng/4294967296;
}
export function shuffle(s,items) {
  const a=[...items];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1)); [a[i],a[j]]=[a[j],a[i]];}
  return a;
}
const initialTerms={ROOKIE:4,STANDARD:3,PRIME:2,VETERAN:1};
export const initialContractYears=version=>initialTerms[version]??initialTerms.STANDARD;
export const releaseCost=p=>Math.max(0,p.salary??0)*Math.max(0,p.years??0)*.5;
export const salaryFor = ovr => rules.salaries.find(([min])=>ovr>=min)[1];
export function luxuryTax(payroll) {
  let excess=Math.max(0,payroll-rules.cap), tax=0;
  for(const [width,rate] of rules.taxBands){const portion=Math.min(excess,width);tax+=portion*rate;excess-=portion;}
  return tax;
}
export const positions=['PG','SG','SF','PF','C'];
