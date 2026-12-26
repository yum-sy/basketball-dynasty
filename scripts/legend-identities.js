// Same opening fixtures and schemes, varying only the active team identity.
// This isolates shot mix and lineup effects from recruitment choices.
import {createGame,command} from '../src/game.js';
import {teams} from '../src/data.js';
import {identities} from '../src/identity.js';

const count=Number(process.argv[2]??120);
const level=Number(process.argv[3]??1);
const rows=[];
for(const id of ['base',...identities.map(x=>x.id)]){
  const metrics={win:0,margin:0,rim:0,ast:0,three:0,reb:0,forced:0,bench:0,ace:0};
  for(let i=0;i<count;i++){
    const s=createGame('legendary',teams[i%teams.length],12345+i);
    if(id!=='base')s.identity={id,level};
    const m=command(s,'skip').lastMatch;
    const lead=m.sides[0].filter(p=>m.starters[0].includes(p.id)).sort((a,b)=>b.ovr-a.ovr)[0];
    metrics.win+=Number(m.score[0]>m.score[1])*100;
    metrics.margin+=m.score[0]-m.score[1];
    metrics.rim+=m.events.filter(e=>e.side===0 && ['inside','layup','dunk','post'].includes(e.shotType)).length;
    for(const p of Object.values(m.box[0])){
      metrics.ast+=p.ast;
      metrics.three+=p.threeAtt;
      metrics.reb+=p.reb;
      if(!m.starters[0].includes(p.id))metrics.bench+=p.pts;
      if(p.id===lead.id)metrics.ace+=p.fga;
    }
    for(const p of Object.values(m.box[1]))metrics.forced+=p.tov;
  }
  rows.push({id,...Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,+(v/count).toFixed(2)]))});
}
console.table(rows);
