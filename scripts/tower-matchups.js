// Diagnostic matchups from a completed season. Never reuse a result or grant a retry.
import {createGame,command} from '../src/game.js';
import {rules} from '../src/rules.js';
import {scouting} from '../src/run-plan.js';
import {towerCandidates} from '../src/tower.js';
import {legendarySeasons} from '../src/legend-rosters.js';
import assert from 'node:assert/strict';
const reps=Number(process.argv[2]??50),seed=Number(process.argv[3]??11);
const pairs=[['CHI',1995],['GSW',2016],['LAL',1986],['PHI',1966],['SAS',2013],['MIL',2020],['BOS',2023],['OKC',2024],['LAL',1999],['LAL',1971]];
let base=createGame('legendary','DEN',seed);
for(let i=0;i<82;i++){
  base=command(base,'skip');
  const choice=['teamPractice','prospectCamp','growth','tactics','recover','heal'].find(k=>base.reward.offers.includes(k));
  base=command(base,'reward',{choice});
}
base=command(base,'enterTower');
for(const [opponent,opponentYear] of pairs){
  const floor=[7,10,13,4,1].find(n=>towerCandidates(legendarySeasons,n)
    .some(x=>x.team===opponent&&x.year===opponentYear));
  assert(floor,'Missing tower season '+opponent+opponentYear);
  const s={...base,opponent,opponentYear,floor,towerDraw:undefined};
  const {plan}=scouting(s);
  for(const defense of rules.defense){
    const setup=command(s,'tactics',{defense});
    let wins=0,diff=0,pts=0,att=0,threes=0,ast=0,fg=0,shots=0,rim=0,elapsed=0,n=0;
    for(let j=0;j<reps;j++){
      const m=command({...setup,rng:Math.imul(j+seed*1000,2654435761)>>>0},'skip').lastMatch;
      assert.equal(m.rivalStyle,plan.rivalStyle);
      wins+=Number(m.score[0]>m.score[1]);diff+=m.score[0]-m.score[1];pts+=m.score[1];
      for(const b of Object.values(m.box[1])){att+=b.fga;threes+=b.threeAtt;ast+=b.ast;fg+=b.fgm;}
      for(const e of m.events)if(e.side===1){
        n++;elapsed+=e.court.elapsed;
        if(e.shotType){shots++;rim+=Number(!['midrange','threePoint'].includes(e.shotType));}
      }
    }
    const pct=(a,b)=>Math.round(a/b*1000)/10;
    console.log(JSON.stringify({floor,opponent,opponentYear,style:plan.rivalStyle,defense,reps,wins,diff:diff/reps,pts:pts/reps,arc:pct(threes,att),ast:pct(ast,fg),rim:pct(rim,shots),seconds:pct(elapsed,n)/100}));
  }
}
