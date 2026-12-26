import {legendaryPool} from './legend-rosters.js';
import {towerStyle} from './tower-style.js';
import {random} from './rules.js';

// Season start years. These are gameplay invitations, not historical rankings.
const final=new Set('CHI1995 LAL1986 LAL2000 GSW2015 GSW2016 BOS1985'.split(' '));
const titans=new Set([...final,...'LAL1971 CHI1991 CHI1996 MIA2012 SAS2013 HOU2017 BOS2023 OKC2024 SAS2015'.split(' ')]);
const legends=new Set('PHX2004 PHX2021 DAL2006 CLE2008 UTA1996 MIA2022 OKC2011 BOS1972 PHI1966'.split(' '));
const key=r=>r.team+r.year;
const cache=new WeakMap();
const clamp=x=>Math.min(1,Math.max(0,x));

function index(records){
  if(cache.has(records))return cache.get(records);
  const playoffs=records.filter(r=>r.playoffs && r.wins+r.losses>0);
  const years=new Map(),titles=new Map();
  for(const r of playoffs){
    if(!years.has(r.team)){
      const groups=new Map();
      for(const p of legendaryPool(r.team)){
        if(!groups.has(p.year))groups.set(p.year,[]);
        groups.get(p.year).push(p);
      }
      years.set(r.team,groups);
    }
    if(r.champion)titles.set(r.team,[...(titles.get(r.team)??[]),r.year]);
  }
  const profiles=new Map();
  for(const r of playoffs){
    const unit=(years.get(r.team).get(r.year)??[]).sort((a,b)=>b.ovr-a.ovr).slice(0,8);
    const plan=towerStyle({mode:'legendary',phase:'tower',opponent:r.team,opponentYear:r.year},unit);
    const strength=unit.reduce((n,p)=>n+p.ovr,0)/(unit.length||1);
    const best=k=>Math.max(0,...unit.map(p=>p.attributes[k]));
    const fit=(best('passing')+best('interiorDefense')+best('perimeterDefense')+
      best(plan?.outside>0?'threePoint':'insideScoring'))/4;
    const rings=(titles.get(r.team)??[]).filter(y=>Math.abs(y-r.year)<=4).length;
    const rate=r.wins/(r.wins+r.losses);
    const score=25*clamp((rate-.45)/.4)+(r.champion?25:r.conferenceChampion?19:5)+
      25*clamp((strength-64)/20)+15*clamp((fit-65)/30)+(r.champion?6:0)+Math.min(4,rings*2);
    profiles.set(r,{score,strength,style:plan?.id,rate});
  }
  const ranked=playoffs.filter(r=>!titans.has(key(r))).sort((a,b)=>profiles.get(b).score-profiles.get(a).score);
  const top=playoffs.filter(r=>titans.has(key(r)));
  // Overlap adjacent bands. Scale cutoffs with archive size.
  const band=(lo,hi=1)=>ranked.slice(Math.floor(lo*ranked.length),Math.ceil(hi*ranked.length));
  const pools=[band(.25),band(.105,.49),band(.026,.21),
    ranked.filter((r,i)=>i<ranked.length*.067||legends.has(key(r))||profiles.get(r).rate>=.77),
    top,top.filter(r=>final.has(key(r)))];
  // A title or a conference finish alone does not predict an easier match.
  // Use the lower half of the contenders by actual eight-man rotation.
  const lower=pools[1].filter(r=>!pools[2].includes(r) && !legends.has(key(r)))
    .sort((a,b)=>profiles.get(a).strength-profiles.get(b).strength);
  lower.length=Math.ceil(lower.length/2);
  const data={profiles,pools,lower,latest:Math.max(...playoffs.map(r=>r.year))};
  cache.set(records,data);
  return data;
}
export function towerPaths(records){return index(records).pools;}
export function towerCandidates(records,floor){
  if(!Number.isInteger(floor)||floor<1||floor>15)throw Error('타워 단계가 유효하지 않습니다.');
  return towerPaths(records)[Math.floor((floor-1)/3)+(floor===15?1:0)];
}

export function drawTower(s,records){
  const {floor}=s,{profiles,pools,lower,latest}=index(records);
  const history=s.history.filter(g=>g.phase==='tower');
  const seen=new Set(history.map(g=>g.opponent+g.opponentYear));
  const roll=random(s);
  const ambush=floor>=5 && floor<=9 && roll<.055 && !history.some(g=>g.drawKind==='ambush');
  const opening=floor>=10 && floor<=14 && roll<.045 && !history.some(g=>g.drawKind==='opening');
  const kind=ambush?'ambush':opening?'opening':'normal';
  const pool=ambush?pools[5]:opening?lower:towerCandidates(records,floor);
  const fresh=pool.filter(r=>!seen.has(key(r)));
  const different=fresh.filter(r=>r.team!==s.opponent);
  const rows=different.length?different:fresh;
  if(!rows.length)throw Error('이 단계에 필요한 역사적 플레이오프 결과가 없습니다.');
  const counts=new Map();
  for(const g of history)counts.set(g.opponent,(counts.get(g.opponent)??0)+1);
  const diverse=rows.filter(r=>(counts.get(r.team)??0)<2);
  const previous=s.towerDraw?.style;
  const last=s.seasons?.filter(g=>g.floor===15).slice(-2)??[];
  const bins=[[],[],[],[]];
  for(const row of diverse.length?diverse:rows){
    const age=latest-row.year;
    bins[age<10?0:age<20?1:row.year>=1990?2:3].push(row);
  }
  const recent=history.filter(g=>g.opponentYear>latest-20).length;
  const share=Math.max(.4,Math.min(.85,.67+.12*(.65*history.length-recent)));
  const weights=[share*7/13,share*6/13,(1-share)*.68,(1-share)*.32];
  const tickets=[];
  for(const [i,bin] of bins.entries()){
    for(const row of bin){
      const profile=profiles.get(row);
      const replay=last.some(g=>g.lastDuel?.team===row.team && g.lastDuel.year===row.year);
      // Six finalists represent just four clubs. Avoid counting the two
      // Warriors seasons as the entire modern era at the last gate.
      const eraWeight=floor===15 ? 1 : weights[i]/bin.length;
      const weight=eraWeight * (.28**(counts.get(row.team)??0)) *
        (profile.style===previous ? .32 : 1)*(replay ? .18 : 1);
      tickets.push({row,weight});
    }
  }
  let ticket=random(s)*tickets.reduce((n,t)=>n+t.weight,0);
  const row=(tickets.find(t=>(ticket-=t.weight)<0)??tickets.at(-1)).row;
  s.towerDraw={kind,style:profiles.get(row).style};
  return row;
}
