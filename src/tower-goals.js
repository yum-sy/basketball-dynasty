export const entryBands=[[1,4],[5,3],[10,2],[30,1]];
export const entryFloor=rank=>entryBands.find(([limit])=>rank<=limit)[1];

// Rates measure efficiency, margins compare equal-length games. Percent
// targets round progress down so the visible target always matches settlement.
const goals=[
 ['ast',60,'어시스트 비율','Assisted FGs','rate','패스 중심','Ball movement'],
 ['bench',30,'벤치 득점 비중','Bench share','rate','벤치 활용','Bench minutes'],
 ['threeMade',36,'3점 성공률','3PT','rate','외곽 슈터','Shooters'],
 ['oreb',22,'공격 리바운드율','OREB','rate','빅맨 활용','Bigs'],
 ['ace',23,'한 선수 득점 비중','Top scorer share','rate','에이스 집중','Go-to scorer'],
 ['blk',1,'블록 차','Block gap','gap','골밑 보호','Rim protection'],
 ['reb',1,'리바운드 차','REB gap','gap','제공권','Rebounding'],
 ['tov',1,'실책 우위','Fewer TOs','gap','수비 압박','Pressure'],
 ['two',56,'2점 성공률','2PT','rate','골밑 공략','Attack inside']
];

function measure(key,m){
 const [ours,theirs]=m.box.map(side=>Object.values(side));
 const sum=(stat,rows=ours)=>rows.reduce((n,row)=>n+row[stat],0);
 const pct=(part,total)=>total>0?Math.floor(100*part/total):0;
 switch(key){
   case 'ast':return pct(sum('ast'),sum('fgm'));
   case 'bench':return !m.starters?.[0]?0:pct(sum('pts',ours.filter(row=>!m.starters[0].includes(row.id))),sum('pts'));
   case 'oreb':return pct(sum('oreb'),sum('oreb')+sum('reb',theirs)-sum('oreb',theirs));
   case 'ace':return pct(Math.max(0,...ours.map(row=>row.pts)),sum('pts'));
   case 'two':return pct(sum('fgm')-sum('threeMade'),sum('fga')-sum('threeAtt'));
   case 'threeMade':return pct(sum('threeMade'),sum('threeAtt'));
   case 'tov':return sum('tov',theirs)-sum('tov');
   default:return sum(key)-sum(key,theirs);
 }
}

// Separate shuffled decks so viewing a goal never advances the simulation RNG.
export function gameGoal(s,m){
 const index=s.games, size=goals.length;
 let seed=(s.goalSeed??1)>>>0,previous;
 for(let round=0;round<=Math.floor(index/size);round++){
   const deck=goals.slice();
   for(let i=size-1;i>0;i--){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const j=Math.floor(seed/4294967296*(i+1));
     [deck[i],deck[j]]=[deck[j],deck[i]];
   }
   if(deck[0]===previous)[deck[0],deck[1]]=[deck[1],deck[0]];
   previous=deck.at(-1);
   if(round<Math.floor(index/size))continue;
   const [key,target,ko,en,unit,hintKo,hintEn]=deck[index%size];
   const goal={key,target,ko,en,unit,hintKo,hintEn};
   if(!m)return goal;
   const value=measure(key,m);
   return {...goal,value,hit:value>=target && m.forfeitSide!==0};
 }
}
