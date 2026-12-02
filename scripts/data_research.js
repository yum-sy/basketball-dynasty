// Local-only comparative pricing research using the game's production pools and probability tables.
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {themes} from '../data/special.js';
import {drawCost,filterCatalog,players,preview,profileName,sampler} from '../src/data.js';
if(profileName!=='historical') throw new Error('Run node --import ./scripts/local-profile.js scripts/data_research.js');
const cases=[
  ['MVP','h-jordami01'],['Hall of Fame','h-rodmade01'],['All-Star','h-korveky01'],
  ['defensive specialist','h-bowenbr01'],['regular starter','h-fishede01'],['bench','h-scalabr01'],
  ['high-potential rookie','h-jamesle01']
];
const quantities=[10,20,50], quantiles=[.1,.5,.9], versions=['ROOKIE','STANDARD','PRIME','VETERAN'];
const distributions=new Map();
const themePools=themes.map(theme=>({theme,pool:players.filter(theme.includes)}));
const filterById=new Map(filterCatalog.map(f=>[f.id,f]));
const matchCounts=new Map(filterCatalog.map(f=>[f.id,players.reduce((n,p)=>n+Number(f.matches(p)),0)]));
let seed=713407;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function targetMatches(player,id){
  return player.identityId===id && (id!=='h-jamesle01' || (player.version==='ROOKIE' && player.potential>=85));
}
function probabilityReport(options,id,version){
  const filters=(options.filters??[]).map(f=>filterById.get(f));
  const key=JSON.stringify([options.machine,options.team,options.themeId,options.filters,version]);
  // Cache repeated large unfiltered tables; other combinations are usually unique to a target.
  let rows=distributions.get(key);
  if(!rows){
    rows=preview({...options,version});
    if(!filters.length)distributions.set(key,rows);
  }
  let p=0,identityProbability=0,match=0;
  const targetVersions=Object.fromEntries(versions.map(v=>[v,0]));
  for(const {player,probability} of rows){
    if(player.identityId===id){identityProbability+=probability;targetVersions[player.version]+=probability;}
    if(targetMatches(player,id))p+=probability;
    if(filters.every(f=>f.matches(player)))match+=probability;
  }
  const sample=sampler(rows), n=10_000;
  let hits=0;
  for(let i=0;i<n;i++)if(targetMatches(sample(random),id))hits++;
  if(Math.abs(hits-n*p)>6*Math.sqrt(n*p*(1-p))+1)throw new Error('Draw differs from theoretical preview');
  return {target:p,identityProbability,targetVersions,allFilters:match,capped:identityProbability>=.5-1e-10,trials:n,hits};
}
function costs(miss,price,slots){
  const logMiss=miss===0?-Infinity:Math.log(miss),win=1-miss;
  return {price,expectedCoins:win>0?price/win:null,
    coinQuantiles:Object.fromEntries(quantiles.map(q=>[q,miss===1?null:Math.max(1,Math.ceil(Math.log1p(-q)/logMiss))*price])),
    chanceInDraws:Object.fromEntries(quantities.map(n=>[n,-Math.expm1(logMiss*(n/slots))]))};
}
function scenario(label,id,options){
  const normal=probabilityReport(options,id);
  const single=costs(1-normal.target,drawCost(options),1);
  let pack;
  const insufficient=['ROOKIE','PRIME'].find(version=>{
    try{preview({...options,version});return false;}catch(error){
      if(error.message.includes('최소 두 명'))return true;throw error;
    }
  });
  if(insufficient)pack={available:false,reason:'fewer than two identities in '+insufficient};
  else{
    const rookie=probabilityReport(options,id,'ROOKIE'),prime=probabilityReport(options,id,'PRIME');
    const miss=(1-normal.target)**8*(1-rookie.target)*(1-prime.target);
    pack={available:true,rookie,prime,...costs(miss,drawCost(options,10),10)};
  }
  return {label,machine:options.machine,team:options.team,theme:options.themeId,filters:options.filters??[],normal,single,pack};
}
const report=[];
for(const [role,id] of cases){
  const seasons=players.filter(p=>p.identityId===id);
  if(!seasons.length)throw new Error('Missing identity '+id);
  const eligible=role==='high-potential rookie'?seasons.filter(p=>p.version==='ROOKIE'):seasons;
  const candidates=eligible.map(player=>({player,filters:filterCatalog.filter(f=>f.matches(player))}))
    .sort((a,b)=>b.filters.length-a.filters.length||b.player.ovr-a.player.ovr||a.player.id.localeCompare(b.player.id));
  const {player,filters}=candidates[0];
  const ids=filters.map(f=>f.id).sort((a,b)=>matchCounts.get(a)-matchCounts.get(b)||a.localeCompare(b));
  const variants=[scenario('general',id,{machine:'general'})];
  for(const count of [1,3,5,8]){
    if(ids.length<count){variants.push({label:'enhanced-'+count,available:false,reason:'fewer than '+count+' distinct matching filters on any eligible season'});continue;}
    variants.push(scenario('enhanced-'+count,id,{machine:'enhanced',filters:ids.slice(0,count)}));
  }
  for(const count of [0,3])variants.push(scenario(count?'franchise-multiple':'franchise',id,{machine:'franchise',team:player.team,filters:ids.slice(0,count)}));
  // Compare the narrowest implemented theme containing any season of this identity.
  const chosen=themePools.filter(t=>t.pool.some(p=>p.identityId===id)).sort((a,b)=>a.pool.length-b.pool.length)[0];
  for(const count of [0,3]){
    const label=count?'special-multiple':'special';
    if(chosen)variants.push(scenario(label,id,{machine:'special',themeId:chosen.theme.id,pool:chosen.pool,filters:ids.slice(0,count)}));
    else variants.push({label,available:false,reason:'no implemented theme contains this identity'});
  }
  report.push({role,id,name:player.name,representativeSeason:player.id,version:player.version,eligibleFilterCount:ids.length,variants});
}
const root=resolve('.local-data');
await mkdir(root,{recursive:true});
await writeFile(resolve(root,'odds-research.json'),JSON.stringify({seed:713407,profileName,report},null,2)+'\n');
for(const row of report){
  const actual=row.variants.filter(v=>v.single);
  const general=actual[0], best=actual.filter(v=>v.single.expectedCoins!==null).reduce((a,b)=>a.single.expectedCoins<b.single.expectedCoins?a:b), 
    pack=actual.filter(v=>v.pack?.expectedCoins).reduce((a,b)=>a.pack.expectedCoins<b.pack.expectedCoins?a:b);
  console.log(JSON.stringify({role:row.role,configurations:actual.length,eligibleFilterCount:row.eligibleFilterCount,
    generalOdds:general.normal.target,generalCost:general.single.expectedCoins,best:best.label,bestCost:best.single.expectedCoins,
    bestPack:pack.label,bestPackCost:pack.pack.expectedCoins}));
}
