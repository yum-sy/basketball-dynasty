import assert from 'node:assert/strict';
import {createGame,rules} from '../src/game.js';
import {assemble} from '../src/league.js';
import {openMatch,possession} from '../src/match.js';
import {teams,profileName} from '../src/data.js';
const games=Number(process.argv[2]??1000);
if(!Number.isSafeInteger(games)||games<1)throw Error('Positive integer required');
const s=createGame('career',teams[0],0x7e17);
const squads=Object.fromEntries(teams.map(team=>[team,assemble(s,team,2020)]));
const stats={pts:0,fgm:0,fga:0,threeMade:0,threeAtt:0,ftm:0,fta:0,ast:0,reb:0,stl:0,blk:0,tov:0,pf:0};
const distribution=new Uint32Array(300);
let overtime=0,homeWins=0,actions=0,possessions=0;
for(let i=0;i<games;i++){
  const home=i%teams.length,away=(home+1+Math.floor(i/teams.length)%(teams.length-1))%teams.length;
  s.team=teams[home];s.opponent=teams[away];s.roster=squads[s.team];
  s.tactics.offense=rules.offense[i%rules.offense.length];
  s.aiTactics.defense=rules.defense[Math.floor(i/rules.offense.length)%rules.defense.length];
  const match=openMatch(s,squads[s.opponent]);
  while(!match.done){possession(s,match);actions++;}
  possessions+=match.possessions[0]+match.possessions[1];
  overtime+=Number(match.quarter>4);homeWins+=Number(match.score[0]>match.score[1]);assert.notEqual(...match.score);
  for(let k=0;k<2;k++){
    const rows=Object.values(match.box[k]);
    assert.equal(rows.reduce((n,r)=>n+r.pts,0),match.score[k]);
    assert.equal(rows.reduce((n,r)=>n+r.seconds,0)/5,2880+300*(match.quarter-4));
    distribution[Math.min(299,match.score[k])]++;
    for(const row of rows)for(const key of Object.keys(stats))stats[key]+=row[key];
  }
}
function quantile(q){
  let sum=0;
  for(const [points,n] of distribution.entries()){sum+=n;if(sum>=games*2*q)return points;}
}
console.log(JSON.stringify({profileName,games,fixedSeed:0x7e17,season:2020,homeWins,overtime,actions,possessionsPerTeam:possessions/(2*games),pointQuantiles:[.1,.5,.9].map(quantile),perTeam:Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,v/(games*2)])),fieldGoal:stats.fgm/stats.fga,threePoint:stats.threeMade/stats.threeAtt,freeThrow:stats.ftm/stats.fta},null,2));
