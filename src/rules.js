// Editable gameplay balance. Monetary amounts are millions of game dollars.
export const rules = {
  openingCoins: 100, openingMoney: 150, cap: 150,
  taxBands: [[15,1.5],[15,2.5],[15,4],[Infinity,6]],
  salaries: [[100,50],[95,40],[90,30],[85,20],[80,12],[70,7],[60,3],[50,1],[0,.5]],
  grants: [10,15,20,25,30,40], stars: [0,0,.02,.04,.07,.10],
  rosterSize: 12, quarter: 720, overtime: 300,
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
export const salaryFor = ovr => rules.salaries.find(([min])=>ovr>=min)[1];
export function luxuryTax(payroll) {
  let excess=Math.max(0,payroll-rules.cap), tax=0;
  for(const [width,rate] of rules.taxBands){const portion=Math.min(excess,width);tax+=portion*rate;excess-=portion;}
  return tax;
}
export const positions=['PG','SG','SF','PF','C'];
