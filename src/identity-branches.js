// A path changes where the next shot comes from, not just its make rate.
// The season line helps the coach decide; it never grants hidden stat boosts.
const path=(key,ko,en,keys,metric,planKo,planEn,play)=>({key,ko,en,keys,metric,planKo,planEn,play});
export const specializations={
  break:[
    path('run','림 러너','Rim runners',['speed','insideScoring'],'fgm','속공 때 골밑 직행','Attack the rim on the break',
      x=>({rimChance:.26*x,outside:-.12*x,rim:.024*x})),
    path('trail','트레일러','Trail shooters',['speed','threePoint'],'threeMade','속공 때 후방 슈터에게 패스','Find trailing shooters on breaks',
      x=>({outside:.22*x,assist:.19*x,rimChance:-.18*x}))
  ],
  motion:[
    path('cut','백도어 컷','Backdoor cuts',['offBallMovement','driving'],'fgm','컷인으로 골밑 마무리','Cut behind defenders to the rim',
      x=>({outside:-.09*x,rimChance:.2*x,rim:.015*x})),
    path('swing','스윙 패스','Swing passes',['passing','threePoint'],'ast','패스로 외곽 찬스 창출','Swing the ball for open threes',
      x=>({outside:.11*x,assist:.1*x,time:.7}))
  ],
  arc:[
    path('screen','무빙 슈터','Off screens',['threePoint','offBallMovement'],'threeMade','스크린을 타는 슈터에게 집중','Feed shooters moving off screens',
      (x,stars)=>({crew:stars,usage:.6*x,assist:.17*x,time:.8})),
    path('stretch','스트레치 빅','Stretch big',['threePoint','passing'],'ast','빅맨이 외곽으로 빠져 돌파 공간 확보','Bigs space the floor for drives',
      (x,stars)=>({crew:stars,usage:.46*x,rimChance:.18*x,rim:.024*x,board:-.01}))
  ],
  towers:[
    path('glass','세컨드 찬스','Crash glass',['offensiveRebound','strength'],'reb','빅맨이 골밑에 남아 공격 리바운드','Bigs crash for second chances',
      x=>({board:.042*x,outside:-.065*x,rimChance:.085*x})),
    path('high','하이로우','High-low',['passing','postScoring'],'ast','빅맨 패스로 컷인·외곽 기회','Bigs feed cutters and shooters',
      x=>({assist:.21*x,outside:.06*x,rimChance:.17*x,turnover:-.012*x,three:.016*x}))
  ],
  press:[
    path('gamble','패싱 레인','Jump passes',['speed','steal'],'stl','가로채기 집중 · 뒷공간 노출','Gamble for steals, expose the rim',
      x=>({turnover:.028*x,rim:.018})),
    path('contain','볼 압박','Contain',['perimeterDefense','stamina'],'stl','가로채기보다 상대 3점 억제','Trade steals for perimeter stops',
      x=>({turnover:-.015*x,three:-.023*x,outside:-.095*x}))
  ],
  bench:[
    path('spark','식스맨','Sixth man',['driving','ballHandling'],'pts','후보 둘 이상일 때 돌파형 후보에게 집중','With 2+ subs, feature the best slasher',
      (x,stars)=>({crew:stars,usage:.85*x,rimChance:.16*x,outside:-.09*x})),
    path('gun','벤치 포격','Bench barrage',['threePoint','offBallMovement'],'threeMade','후보 둘 이상일 때 빠른 외곽 공격','With 2+ subs, fire early threes',
      x=>({outside:.15*x,time:-1.6*x}))
  ],
  ace:[
    path('slash','해결사','Closer',['driving','insideScoring'],'pts','에이스에게 몰아주고 돌파','Feed your ace for drives',
      x=>({usage:.65*x,outside:-.12*x,rimChance:.18*x})),
    path('hub','플레이메이커','Playmaker',['passing','ballHandling'],'ast','에이스 슛 비중을 줄이고 동료에게 연결','Your ace shares shots and sets up teammates',
      x=>({usage:-.63*x,assist:.28*x,turnover:-.018*x,rimChance:.08*x,three:.02*x,rim:.02*x}))
  ]
};
export function branchOf(identity){
  if(identity?.level===2)return specializations[identity.id]?.find(b=>b.key===identity.branch);
}
export const branchEligible=(b,p)=>b.key!=='stretch'||['C','PF'].includes(p.pos);
export const specialty=(b,p)=>b.keys.reduce((sum,key)=>sum+(p.attributes?.[key]??p.ovr),0)/b.keys.length;
export function branchLeads(b,pool){
  return pool.filter(p=>branchEligible(b,p)).sort((a,c)=>specialty(b,c)-specialty(b,a)).slice(0,b.key==='screen'?2:1);
}
export function specialize(b,crew,base,strength){
  if(!b||!base)return base;
  const stars=branchLeads(b,crew);
  if(!stars.length)return base;
  const rating=stars.reduce((sum,p)=>sum+specialty(b,p),0)/stars.length;
  if(b.key==="hub"||b.key==="high")base.creatorId=stars[0].id;
  const bonus=b.play(Math.min(1.2,strength)*Math.max(.15,Math.min(1,(rating-50)/35)),stars);
  for(const [key,value] of Object.entries(bonus)){
    base[key]=key==='crew'?value:(base[key]??0)+value;
  }
  return base;
}
