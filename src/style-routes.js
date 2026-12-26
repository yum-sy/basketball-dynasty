// Match events decide who owns the ball, makes the screen and finishes.
// Shape only the supporting cast. All routes run in attack-right coordinates.
const smooth = (t,a,b) => {
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
};
const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const lane = (x,y,wing) => [x,.5+wing*y];

export function supportRoutes({court,home,attack,shooter,passer,screener,wing,t,poses}){
  const {styleId:style,styleBranch:branch}=court;
  const movers=home.map((_,i)=>i).filter(i=>i!==shooter && i!==passer && i!==screener);
  const crew=i=>court.styleCrew?.includes(home[i]);
  // The same reserve or big keeps their assignment throughout the play.
  if(style==='bench'||style==='towers'||branch==='stretch'){
    const priority=i=>home[i]===court.styleSpark?2:crew(i)?1:0;
    movers.sort((a,b)=>priority(b)-priority(a));
  }
  const step=smooth(t,.09,.322);
  for(const [rank,i] of movers.entries()){
    const sign=rank%2?-wing:wing;
    let target,pose;
    switch(style){
      case 'break': {
        // Two runners beat the ball up each sideline, a third dives through
        // the middle, the trailer stays behind as a safety valve.
        const front=rank<2;
        const run=smooth(t,.265,.54);
        target=front?lane(.775+.146*run,.349-.052*run,sign):
          rank===2?lane(.71+.158*run,-.11,wing):lane(.593+.093*run,.098,wing);
        if(branch==='run' && rank===0)target=lane(.789+.124*run,.227-.114*run,sign);
        if(branch==='trail' && rank===1)target=lane(.6+.084*run,.21+.081*run,sign);
        if(t<.54)pose='sprint';
        break;
      }
      case 'motion': {
        // A pair of staggered basket cuts and two replacements. The inside
        // and outside paths are separated so they never swap through a body.
        const cut=smooth(t,.31+(rank%2)*.085,.62+(rank%2)*.085);
        target=rank<2?mix(lane(.74,.36,sign),lane(.916,-.235,sign),cut):
          mix(lane(.87,.383,sign),lane(.665,.175,sign),cut);
        if(branch==='swing')target=rank<2?
          mix(lane(.71,.253,sign),lane(.907,.402,sign),cut):
          mix(lane(.91,.385,sign),lane(.669,.181,sign),cut);
        if(branch==='cut' && rank===0)target=lane(.718+.196*cut,.331-.247*cut,sign);
        if(cut>.04 && cut<.94)pose='sprint';
        break;
      }
      case 'arc': {
        // Fan out, then drift into both corners and lift up the wings.
        const fan=smooth(t,.29,.518);
        target=rank<2?lane(.802+.092*fan,.31+.102*fan,sign):
          lane(.695-.033*fan,.272+.069*fan,sign);
        if(branch==='stretch' && rank<2)target=lane(.864-.178*fan,.167+.084*fan,sign);
        if(branch==='stretch' && rank>=2)target=lane(.825+.097*fan,.392,sign);
        if(branch==='screen'&&rank===0){
          target=mix(lane(.79,.265,sign),target,smooth(t,.452,.628));
          if(t>.314 && t<.452)pose='screen';
        }
        break;
      }
      case 'ace': {
        // Empty the lead player's side. If the star is off the ball keep
        // them available for a reversal at the top rather than a decoy drive.
        const ace=home.indexOf(court.styleAce);
        const clearSide=ace===passer?-wing:wing;
        const order=ace>=0 && movers.includes(ace)?
          [ace,...movers.filter(j=>j!==ace)].indexOf(i):rank;
        target=[lane(.672,-.202,clearSide),lane(.919,-.401,clearSide),
          lane(.755,-.385,clearSide),lane(.854,-.225,clearSide)][order];
        if(branch==='hub' && order===1){
          target=mix(target,lane(.892,.131,clearSide),smooth(t,.36,.639));
          if(t>.36 && t<.639)pose='sprint';
        }
        if(branch==='slash'&&order===3)target=lane(.835,-.405,clearSide);
        break;
      }
      case 'bench': {
        // Reserves curl in a second wave after the first line has settled.
        const curl=smooth(t,.364,.631);
        if(rank<2){
          target=mix(lane(.63,.304,sign),lane(.887,.178,sign),curl);
          if(branch==='gun')target=mix(lane(.807,.174,sign),lane(.921,.398,sign),curl);
          if(branch==='spark'&&home[i]===court.styleSpark)target=mix(lane(.682,.322,sign),lane(.914,-.087,sign),curl);
          if(t>.364&&t<.628)pose='sprint';
        }else target=lane(.747,.388,sign);
        break;
      }
      case 'towers': {
        // When one big has the ball the other seals the opposite block.
        // Perimeter players clear the paint instead of sharing their lane.
        if(!crew(i)||rank>=2){
          const guardSlot=rank-Math.min(2,movers.filter(crew).length);
          target=[lane(.736,.364,wing),lane(.736,-.364,wing),lane(.634,.07,wing),lane(.91,.392,wing)][guardSlot];
          break;
        }
        const crash=smooth(t,branch==='glass'?.449:.602,.814);
        const low=crew(shooter)||rank===1;
        target=low?lane(.881+.022*crash,.186-.034*crash,crew(shooter)?-sign:sign):
          lane(.794+.077*crash,.183,sign);
        if(branch==='high' && !low)target=lane(.783,.111,sign);
        pose=t<.67?'post':'boxOut';
        break;
      }
      default: return;
    }
    attack[i]=mix(attack[i],target,style==='break'?smooth(t,.025,.254):step);
    if(t>.21&&pose)poses[i]=pose;
  }
}

export function coverRoutes({court,away,attack,defense,guard,handlerIndex,screened,t,poses,vacate,shooter}){
  if(court.styleId==='press'){
    // Pin the real handler on both shoulders. Let the primary defender
    // recover into an actual contest or steal, including when a pass beats us.
    const helper=handlerIndex!==guard && handlerIndex!==screened && handlerIndex<away.length?
      handlerIndex:away.findIndex((_,i)=>i!==guard&&i!==screened);
    const ball=attack[handlerIndex];
    const close=smooth(t,.05,.28)*(1-smooth(t,.411,.624));
    for(const i of [guard,helper]){
      if(i===screened||i<0)continue;
      const dy=i===guard?-.119:.119;
      const spot=[Math.min(.98,ball[0]+(i===guard?.045:-.043)),Math.min(.925,Math.max(.075,ball[1]+dy))];
      if(i===helper&&court.styleBranch==='gamble'){
        const receiver=shooter!==handlerIndex?attack[shooter]:attack.find((_,j)=>j!==handlerIndex);
        const intercept=mix(ball,receiver,.53);
        const jump=smooth(t,.241,.403);
        spot[0]+=(intercept[0]-spot[0])*jump;
        spot[1]+=(intercept[1]-spot[1])*jump;
      }
      if(court.styleBranch==='contain')spot[0]=Math.min(.98,ball[0]+.063);
      defense[i]=mix(defense[i],spot,close);
      if(t>.18&&t<.53)poses[i]='press';
    }
    // Help defenders rotate away from the trap rather than stacking a
    // third sprite on the handler's shoulder in the narrow camera view.
    for(let i=0;i<defense.length;i++){
      if(i===screened||i===guard||i===helper)continue;
      let point=defense[i];
      for(const j of [guard,helper]){
        const clear=vacate(point,defense[j],i,t);
        point=mix(point,clear,1.38);
        point[0]=Math.min(.974,Math.max(.02,point[0]));
      }
      defense[i]=mix(defense[i],point,close);
    }
  }else if(court.styleId==='towers'){
    const bigs=away.map((_,i)=>i).filter(i=>court.styleCrew?.includes(away[i]));
    for(const [slot,i] of bigs.slice(0,2).entries()){
      if(i===screened)continue;
      const plant=smooth(t,.146,.325)*(i===guard?1-smooth(t,.43,.65):1);
      defense[i]=mix(defense[i],slot?[.905,.656]:[.858,.339],plant);
      if(t>.25&&t<.659)poses[i]='anchor';
    }
    const paint=bigs.slice(0,2);
    if(!paint.includes(guard))paint.push(guard);
    for(let i=0;i<defense.length;i++){
      if(i===screened||paint.includes(i))continue;
      for(const big of paint)defense[i]=vacate(defense[i],defense[big],i,t);
      paint.push(i);
    }
  }
}
