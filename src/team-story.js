// Keep evidence on the match it belongs to. No future outcomes in a live read.
const finishing={threePoint:'threePoint',midrange:'midrange',post:'postScoring',dunk:'insideScoring',layup:'insideScoring',inside:'insideScoring'};
const skills=new Set([...Object.values(finishing),'passing','steal','block','offensiveRebound','defensiveRebound']);
export function rememberGains(before,after){
  const rows=[];
  for(const p of after.roster){
    const old=before.roster.find(x=>x.id===p.id);
    if(!old)continue;
    const gains={};
    for(const key of skills){
      const prior=before.nextGains?.find(r=>r.id===p.id)?.gains?.[key];
      const from=Number.isFinite(prior)?prior:old.attributes[key];
      if(Number.isFinite(from)&&p.attributes[key]>from)gains[key]=from;
    }
    if(Object.keys(gains).length)rows.push({id:p.id,gains});
  }
  if(rows.length)after.nextGains=rows;
  else delete after.nextGains;
}
export function attachGains(s){
  const m=s.match;
  if(s.nextGains?.length)m.gains=s.nextGains;
  delete s.nextGains;
  if(s.history.length)m.newcomers=s.roster.filter(p=>p.joinedAtGame===s.history.length).map(p=>p.id);
}
export function storyPlays(m){
  if(!m?.sides?.[0]||!m.events?.length)return [];
  const seen=new Set(),links=new Map(),out=[];
  const roster=m.sides[0];
  function mark(id,key,index){
    const player=roster.find(p=>p.id===id);
    if(!player||seen.has(id))return;
    const from=m.gains?.find(g=>g.id===id)?.gains?.[key];
    const to=player.attributes?.[key];
    const improved=Number.isFinite(from)&&to>from;
    if(!improved&&!m.newcomers?.includes(id))return;
    seen.add(id);
    out.push({index,start:index,id,key,from:improved?from:null,to});
  }
  m.events.forEach((e,index)=>{
    if(!e.court)return;
    if(e.reboundSide===0&&e.rebounderId)mark(e.rebounderId,e.side===0?'offensiveRebound':'defensiveRebound',index);
    if(e.side===1 && ['block','steal'].includes(e.type))mark(e.defenderId,e.type,index);
    if(e.side!==0||e.type!=='make')return;
    if(Object.hasOwn(finishing,e.shotType))mark(e.playerId,finishing[e.shotType],index);
    if(!e.assistId||e.assistId===e.playerId)return;
    mark(e.assistId,'passing',index);
    const key=JSON.stringify([e.assistId,e.playerId]);
    links.set(key,{index,start:index,id:e.playerId,passer:e.assistId,count:(links.get(key)?.count??0)+1});
  });
  const best=[...links.values()].sort((a,b)=>b.count-a.count);
  return [...out.sort((a,b)=>Number(b.from!=null)-Number(a.from!=null)),...best.filter(p=>p.count>=2).slice(0,3)];
}
export function recordBench(s,m){
  if(!m.events.length)return;
  const usage=[new Map(),new Map()];
  let calls=0;
  for(const e of m.events){
    if(e.type==='free'||!e.court)continue;
    if(e.court.playCall)calls++;
    const scheme=e.side===0?e.court.offense:e.court.defense;
    if(scheme)usage[e.side].set(scheme,(usage[e.side].get(scheme)??0)+1);
  }
  const [top,defense]=usage.map(map=>[...map].sort((a,b)=>b[1]-a[1])[0]?.[0]);
  if(!top)return;
  s.coachTrail=[...(s.coachTrail??[]),{top,defense,calls}].slice(-5);
}
export function bestLink(five,scheme,focus){
  const key=scheme==='Five Out'?'threePoint':scheme==='Post Up'?'postScoring':
    scheme==='Isolation'?'midrange':'insideScoring';
  const pairs=[];
  for(const p of five)for(const q of five){
    if(p===q||(focus&&q.id!==focus))continue;
    const pass=p.attributes?.passing,finish=q.attributes?.[key];
    if(Number.isFinite(pass+finish))pairs.push({p,q,key,pass,finish});
  }
  return pairs.sort((a,b)=>b.pass+b.finish-a.pass-a.finish)[0];
}
