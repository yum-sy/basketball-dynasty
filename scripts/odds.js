// Usage: node scripts/odds.js identity-id '[{"machine":"enhanced","filters":["mvp"]}]'
import { players,preview,drawCost } from '../src/data.js';
const target=process.argv[2]??players[0].identityId;
if(!players.some(s=>s.identityId===target)) throw Error('Unknown identity: '+target);
const scenarios=JSON.parse(process.argv[3]??'[{"machine":"general"},{"machine":"enhanced","filters":["mvp"]}]');
function chance(options){return preview(options).reduce((sum,row)=>sum+(row.player.identityId===target?row.probability:0),0);}
function quantile(miss,cost,fraction){
  if(miss===1)return null;
  if(miss===0)return cost;
  return Math.ceil(Math.log1p(-fraction)/Math.log(miss))*cost;
}
for(const options of scenarios){
  const p=chance(options),cost=drawCost(options),rookie=chance({...options,version:'ROOKIE'}),prime=chance({...options,version:'PRIME'});
  const miss=(1-p)**8*(1-rookie)*(1-prime),pack=drawCost(options,10);
  console.log(JSON.stringify({target,options,single:{cost,chance:p,expectedCoins:p?cost/p:null},tenPack:{cost:pack,slotChance:{ordinary:p,rookie,prime},atLeastOneBy:[1,2,5].map(packs=>({draws:10*packs,chance:1-miss**packs})),expectedCoins:miss===1?null:pack/(1-miss),coinQuantiles:[.1,.5,.9].map(f=>({fraction:f,coins:quantile(miss,pack,f)}))}},null,2));
}
