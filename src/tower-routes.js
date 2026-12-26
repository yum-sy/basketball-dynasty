// Interpret the recorded season style in attacking coordinates. The actual
// shooter, assist, assigned ball screen, release and result belong to the log.
const ease=(v,a,b)=>{
  const p=Math.max(0,Math.min(1,(v-a)/(b-a)));
  return p*p*(3-2*p);
};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

export function rivalRoutes({court,home,attack,shooter,passer,screener,wing,t,poses}){
  const {rivalStyle:style,rivalVariant:variant}=court;
  const lead=home.indexOf(court.rivalLead);
  const cast=attack.map((_,i)=>i).filter(i=>i!==shooter&&i!==passer&&i!==screener);
  const set=ease(t,.09,.314);
  const lane=(x,y)=>[x,.5+wing*y];
  const move=(i,to,p=set,pose)=>{
    if(i==null||i<0||i===screener)return;
    attack[i]=mix(attack[i],to,p);
    if(p>.52 && pose)poses[i]=pose;
  };
  // Rotation order is PG through C. Keep the nearest available big inside.
  const [big,wingman,guard,last]=[...cast].reverse();
  const change=ease(t,.347,.625);
  const ordinary=court.offense!=='Pick and Roll' && court.offense!=='Run and Gun';
  // Counter sets replace the default spacing, but leave the real shot,
  // rebound, screen and final pass in the hands of the recorded players.
  const entry=set*(1-ease(t,.412,.649));
  const release=i=>cast.includes(i)?set:entry;
  const curl=t>.335 && t<.615?'sprint':null;
  switch(court.rivalPlan){
    case 'iso': {
      // Empty the near side for the star. If help comes the opposite
      // corner and both slots are already occupied for the kick-out.
      const star=lead>=0&&lead===passer?lead:shooter;
      move(star,lane(.687+.083*change,.278-.124*change),release(star));
      const clear=ease(t,.126,.384);
      const far=[lane(.932,-.396),lane(.75,-.367),lane(.654,-.176),lane(.868,-.163)];
      cast.filter(i=>i!==star).forEach((i,j)=>move(i,far[j],clear,t>.24&&t<.397?'sprint':null));
      return;
    }
    case 'post': {
      // Chicago's wing receives with his back to the basket. The centre
      // clears out and a baseline runner slips behind the double team.
      const star=lead>=0?lead:shooter;
      const [clear,cut,slot,corner]=cast.filter(i=>i!==star).reverse();
      move(star,lane(.823+.057*change,.216-.088*change),release(star),'post');
      if(passer!==star)move(passer,lane(.655,.328),entry);
      move(clear,lane(.793-.11*change,-.125-.122*change));
      move(cut,lane(.936,-.411+.421*change),set,curl);
      move(slot,lane(.777,-.383));
      move(corner,lane(.646,.124));
      return;
    }
    case 'highLow': {
      // Slow the Lakers down into two staggered targets rather than the
      // usual wide sprint. The high big flashes as the low big seals.
      const low=lead>=3?lead:home.length-1;
      const high=home.length-1===low?low-1:home.length-1;
      move(low,lane(.894+.025*change,.148-.031*change),release(low),'post');
      move(high,lane(.714+.068*change,-.243+.134*change),release(high),'post');
      const [cut,corner,space]=cast.filter(i=>i!==low&&i!==high);
      move(cut,lane(.721+.185*change,-.379+.165*change),set,curl);
      move(corner,lane(.916,.398));
      move(space,lane(.667,.307));
      return;
    }
    case 'cut': {
      // Counter a perimeter denial by back-cutting behind the wing.
      const cutter=lead>=0?lead:shooter;
      const [hub,trail,corner,slot]=cast.filter(i=>i!==cutter).reverse();
      const back=ease(t,.311,.547);
      move(cutter,lane(.717+.192*back,.37-.278*back),cast.includes(cutter)?set:set*(1-ease(t,.512,.665)),curl);
      if(passer!==cutter)move(passer,lane(.778,-.174),entry);
      move(hub,lane(.777,-.309+.155*change));
      move(trail,lane(.86-.204*change,.389));
      move(corner,lane(.909,-.392));
      move(slot,lane(.654,-.213));
      return;
    }
    case 'kick': {
      // Draw the help in, then send two shooters out to the corners.
      move(passer,lane(.831,-.06),entry);
      move(big,lane(.803-.141*change,.149+.031*change));
      move(wingman,lane(.778+.145*change,-.212-.194*change),set,curl);
      move(guard,lane(.837+.076*change,.247+.159*change),set,curl);
      move(last,lane(.684,-.32));
      return;
    }
    case 'roll':
      // Lift the weak-side wing while the actual pick and roll runs.
      move(cast[0],lane(.932,.408));
      move(cast[1],lane(.901-.221*change,-.384+.136*change),set,curl);
      move(cast[2],lane(.823+.113*change,-.396));
      return;
    case 'swing':
      move(passer,lane(.647,-.171),entry);
      move(big,lane(.813,-.145));
      move(wingman,lane(.717+.178*change,.359),set,curl);
      move(guard,lane(.918-.202*change,-.416),set,curl);
      move(last,lane(.669,.166));
      return;
    case 'run': {
      const jump=ease(t,.018,.265),dash=ease(t,.22,.495);
      move(big,lane(.675+.222*dash,-.127),jump,t<.51?'sprint':null);
      move(wingman,lane(.771+.164*dash,.375),jump,t<.51?'sprint':null);
      move(guard,lane(.785+.144*dash,-.396),jump,t<.51?'sprint':null);
      move(last,lane(.601+.104*dash,.223),set);
      return;
    }
  }
  // Variants only change the approach, never a shot or the logged assist.
  switch(variant){
    case 'early': {
      // Sprint to both arcs before the defence sets; trail with a high screen.
      const jump=ease(t,.015,.205),fan=ease(t,.205,.428);
      const [runner,corner,trail,slot]=cast.sort((a,b)=>Number(b===lead)-Number(a===lead));
      move(runner,lane(.77-.092*fan,.22+.086*fan),jump,t<.425?'sprint':null);
      move(corner,lane(.795+.126*fan,-.403),jump,t<.425?'sprint':null);
      move(trail,lane(.735,-.11),set,screener<0 && t<.42?'screen':null);
      move(slot,lane(.918,.391),jump);
      return;
    }
    case 'stepback': {
      // Clear the handler's wing before he changes direction. Keep a lob
      // target opposite the ball and the two shooters outside the lane.
      const clear=ease(t,.043,.304);
      move(big,lane(.89,-.144),clear);
      move(wingman,lane(.923,-.403),clear);
      move(guard,lane(.68,-.297),clear);
      move(last,lane(.939,.414),clear);
      return;
    }
    case 'relay': {
      // A forward surveys from the elbow. A cutter slices the baseline
      // below a second post while a guard takes the vacated wing.
      const hub=lead>=0?lead:passer;
      const [block,cut,angle,reset]=cast.filter(i=>i!==hub).reverse();
      move(hub,lane(.77,-.157),release(hub),'post');
      move(block,lane(.862+.036*change,.158),set,'post');
      move(cut,lane(.936,-.412+.344*change),set,curl);
      move(angle,lane(.923-.164*change,.401),set,curl);
      move(reset,lane(.631,-.333));
      return;
    }
    case 'tandem':
      // Pair the two-man side action with a weak-side baseline exchange.
      move(big,lane(.886,-.159),set,'post');
      move(wingman,lane(.912-.193*change,-.411+.096*change),set,curl);
      move(guard,lane(.673+.254*change,.319+.085*change),set,curl);
      return;
    case 'snake':
      // Leave an open elbow for the handler to pull up behind the pick.
      move(big,lane(.892,-.38));
      move(wingman,lane(.648,-.258));
      move(guard,lane(.922,.393));
      return;
  }
  switch(style){
    case 'triangle': {
      // Sideline triangle: post, wing and corner, with a weak-side pair.
      const enter=set*(1-ease(t,.366,.62));
      // A centre-led triangle establishes the block before the entry.
      // Perimeter stars threaten the wing, then cut off the post instead.
      const lowBlock=variant==='low';
      const middle=lead>=0 && (lead>=3||lowBlock) && lead!==screener;
      const low=middle?lead:lowBlock?big:passer>=0?shooter:big;
      const primary=passer>=0?passer:shooter;
      const wingman=primary!==low?primary:cast.find(i=>i!==low);
      if(ordinary){
        move(wingman,lane(.712,.293),enter);
        move(low,lane(lowBlock?.907:middle?.889:.852,.133),enter,'post');
      }
      if(cast.includes(low))move(low,lane((lowBlock?.904:.873)+.019*change,.134),set,'post');
      if(cast.includes(wingman))move(wingman,lane(.717,.31),set);
      const [corner,weak,point]=cast.filter(i=>i!==low&&i!==wingman);
      move(corner,lane(.933,.413-.036*change));
      move(weak,lowBlock?lane(.705,-.344):lane(.819+.081*change,-.178-.155*change));
      move(point,lane(.651,-.272+.146*change));
      if(!middle && cast.includes(lead)&&lead!==low){
        const cut=ease(t,.362,.604);
        move(lead,lane(.735+.18*cut,-.364+.264*cut),set,t>.36&&t<.6?'sprint':null);
      }
      break;
    }
    case 'split': {
      // A hub at the elbow and a pair splitting off a pin-down. The
      // scorer comes back for the return pass; a second threat cuts away.
      const turn=ease(t,.334,.55);
      if(ordinary)move(passer,lane(.789,-.136),set*(1-ease(t,.42,.62)));
      const plant=set*(1-ease(t,.428,.64));
      if(screener<0)move(big,lane(.764,.184),plant,'screen');
      const pair=cast.filter(i=>screener>=0||i!==big);
      const [curl,lift,space]=pair.sort((a,b)=>Number(b===lead)-Number(a===lead));
      const track=curl===lead?lane(.849-.189*turn,.148+.153*turn):lane(.688+.225*turn,.296-.397*turn);
      move(curl,track,set,t>.32&&t<.55?'sprint':null);
      move(lift,lane(.932-.194*change,-.389+.09*change));
      move(space,lane(.91,.395));
      break;
    }
    case 'showtime': {
      const run=ease(t,.213,.51);
      const launch=ease(t,.02,.246);
      if(variant==='trail'){
        // A trailing big arrives behind the ball and pops to the arc as
        // the first two runners pull the defence to the deep corners.
        const pop=ease(t,.392,.624);
        move(big,lane(.734-.083*pop,-.075-.17*pop),set,t>.29&&t<.39?'screen':null);
        move(wingman,lane(.779+.136*run,.398),launch,t<.47?'sprint':null);
        move(guard,lane(.803+.117*run,-.394),launch,t<.47?'sprint':null);
        move(last,lane(.712,.206));
        break;
      }
      // First wave takes both lanes; the rim runner beats the trailer.
      move(cast[0],lane(.829+.10*run,.395-.203*run),launch,t<.54?'sprint':null);
      move(cast[1],lane(.757+.158*run,-.388+.109*run),launch,t<.54?'sprint':null);
      move(cast[2],lane(.683+.184*run,-.037),launch,t<.54?'sprint':null);
      move(cast[3],lane(.566+.132*run,.201));
      break;
    }
    case 'post': {
      if(variant==='elbow' && ordinary){
        // High post hub: a guard loops under the basket and the other
        // lifts to the slot. Preserve the recorded outlet and finish.
        const hub=lead>=0&&lead!==screener?lead:big;
        const [cut,lift,space,corner]=cast.filter(i=>i!==hub);
        move(hub,lane(.779,-.103),cast.includes(hub)?set:set*(1-ease(t,.39,.611)),'post');
        move(cut,lane(.704+.195*change,.331-.485*change),set,t>.34&&t<.62?'sprint':null);
        move(lift,lane(.91-.225*change,-.395+.148*change));
        move(space,lane(.917,.399));
        move(corner,lane(.689,.324));
        break;
      }
      // A low-block seal and a baseline slice after the entry.
      const seal=set*(1-ease(t,.466,.655));
      if(ordinary)move(passer>=0?passer:shooter,lane(.88,-.148),seal,'post');
      move(big,lane(.796+.088*change,.194),set,'post');
      move(wingman,lane(.927,.397-.675*change),set,t>.365&&t<.605?'sprint':null);
      move(guard,lane(.682,.286));
      move(last,lane(.719,-.294));
      break;
    }
    case 'swing': {
      if(variant==='stretch' && ordinary){
        // Stretch four screens near the elbow and fades into space;
        // leave a lane open for the second cutter.
        const four=lead>=0&&lead!==screener?lead:big;
        const fade=ease(t,.391,.569);
        const [roll,corner,lift]=cast.filter(i=>i!==four);
        move(four,lane(.784-.105*fade,.141+.162*fade),cast.includes(four)?set:set*(1-ease(t,.465,.665)),cast.includes(four)&&t<.395?'screen':null);
        move(roll,lane(.733+.162*change,-.261+.134*change));
        move(corner,lane(.912,-.402));
        move(lift,lane(.93,.418));
        break;
      }
      // Reverse the ball, then fill behind the baseline cutter.
      const reverse=ease(t,.273,.594);
      if(ordinary)move(passer,lane(.65,-.065),set*(1-ease(t,.383,.632)));
      move(cast[0],lane(.887-.155*reverse,-.395+.065*reverse));
      move(cast[1],lane(.928,.39-.775*reverse),set,t>.28&&t<.59?'sprint':null);
      move(cast[2],lane(.683+.19*reverse,.326+.057*reverse));
      move(cast[3],lane(.804-.135*reverse,-.098));
      break;
    }
    case 'drive': {
      // Empty the lane for a rim attack. One weak-side player waits in
      // the dunker spot; both shooters lift as the handler turns downhill.
      const lift=ease(t,.355,.599);
      move(big,lane(.911,-.212+.053*lift));
      move(wingman,lane(.915-.276*lift,-.409+.126*lift),set,lift>0&&lift<1?'sprint':null);
      move(guard,lane(.671+.25*lift,.284+.123*lift),set,lift>0&&lift<1?'sprint':null);
      move(last,lane(.66,.224));
      break;
    }
    case 'spread': {
      const pop=ease(t,.275,.488);
      move(big,lane(.837-.181*pop,-.156-.115*pop));
      move(wingman,lane(.916,-.407));
      move(guard,lane(.916,.407));
      move(last,lane(.682,.276));
      break;
    }
    case 'press': {
      // After forcing a turnover, cut from the slot as the corners widen.
      const dive=ease(t,.393,.622);
      move(big,lane(.676+.22*dive,.22-.101*dive),set,dive>0&&dive<1?'sprint':null);
      move(wingman,lane(.88+.042*change,-.386));
      move(guard,lane(.737+.165*change,.402));
      move(last,lane(.676,-.286));
      break;
    }
  }
}

// The screened defender stays on the pick. Two *different* available players
// spring the trap, opening a weak-side passing lane before the shot.
export function rivalTrap({attack,defense,guard,handlerIndex,outletIndex,screened,t,poses}){
  const available=defense.map((_,i)=>i).filter(i=>i!==screened);
  const [point,helper]=available.sort((a,b)=>Number(b===guard)-Number(a===guard));
  const ball=mix(attack[outletIndex],attack[handlerIndex],ease(t,.205,.322));
  const pinch=ease(t,.078,.274)*(1-ease(t,.415,.609));
  for(const i of [point,helper]){
    // Keep the trailing guard on the near shoulder: the portrait camera
    // also needs room for the rim, especially high above the arc.
    const y=Math.min(.925,Math.max(.075,ball[1]+(i===point?-.103:.152)));
    const position=[Math.min(.975,ball[0]+(i===point?.057:-.023)),y];
    defense[i]=mix(defense[i],position,pinch);
    if(pinch>.48)poses[i]='press';
  }
  // Third defender shows at the nail instead of collapsing onto the pick.
  for(const [j,i] of available.slice(2).entries()){
    defense[i]=mix(defense[i],[[.823,.541],[.811,.135],[.908,.773]][j],pinch*.78);
  }
}
