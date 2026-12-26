// A point is in right-facing sprite pixels, measured from the floor between
// the feet. Scale and mirror once at the end, including the ball attachment.
const mix=(a,b,t)=>a+(b-a)*t;
const sat=n=>Math.max(0,Math.min(1,n));
const point=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const arm=(a,b,t)=>a.map((p,i)=>point(p,b[i],t));
const arc=(a,b,c,t)=>point(point(a,b,t),point(b,c,t),t);
const tau=2*Math.PI;

// During a crossover or a shot, keep the drawn segments inside their reach
// without moving the contact point. Bend less as the arm straightens out.
function limitElbow(shoulder,elbow,wrist){
  const mid=point(shoulder,wrist,.5);
  const half=Math.hypot(mid[0]-wrist[0],mid[1]-wrist[1]);
  const longest=Math.max(Math.hypot(elbow[0]-shoulder[0],elbow[1]-shoulder[1]),
    Math.hypot(elbow[0]-wrist[0],elbow[1]-wrist[1]));
  return longest<=6.4?elbow:point(mid,elbow,sat((6.4-half)/Math.max(.001,longest-half)));
}

// The guide palm cradles the side of the ball until release. The shooting
// hand lifts from underneath; only that wrist snaps toward the basket.
function jumperForm(move,b,cx,cy){
  const follow=b.follow??sat(((b.t??.68)-.68)/.055);
  // Return away from the face instead of reversing the set motion.
  const r=follow>0?1:b.release??0;
  const load=sat((b.gather??0)+(b.release??0));
  const catchWeight=(b.catch??0)*(1-r);
  const rhythm=b.rhythm??0;
  const high=(move==='fade' ? .55 : move==='snap' ? -.3 : 0)-rhythm*.35;
  const pocket=point([cx+7,cy+1],[10,cy+1],catchWeight);
  const set=[cx+4.6,cy-10-high];
  const apex=[cx+2.9,cy-14.1-high];
  const split=(move==='snap' ? .44 : .56)-rhythm*.055;
  const ball=r<split?arc(pocket,[cx+8,cy-6],set,r/split):
    arc(set,[cx+3.5,cy-11],apex,(r-split)/(1-split));
  const [x,y]=ball;
  const guide=point([x-3.65,y+1.45],[cx-7,cy+3],follow);
  const wrist=[x+1.4+r*.6,y+2.8];
  const rise=sat((r-split)/(1-split));
  const elbow=point([cx+8,cy+5-r*8],[cx+6,cy-5],rise);
  const far=point(point([cx-1,cy+5],[cx-6.7,cy-6],sat(r/split)),[cx-7,cy],follow);
  const snap=sat(follow*2.2);
  const fingers=point([wrist[0]-1.5,wrist[1]-1],[wrist[0]+3,wrist[1]+2.2],snap);
  return {load,ball,arms:[[far,guide,[guide[0]+1,guide[1]-1.6]],[elbow,wrist,fingers]]};
}

// Hips and feet are independent so a player can lower the seat without
// shortening the shin, and drive a knee rather than stretching both legs.
export function athletePose(motion,b){
  const release=b.release??0, gather=b.gather??0, land=b.land??0;
  const pass=b.pass??0, receive=b.catch??0;
  const move=b.move||'set';
  const dunk=move==='wind'||move==='hammer';
  const layup=['wind','scoop','hook','floater','hammerUp'].includes(move);
  const handle=motion==='handle'||(b.carrier && !b.free);
  const low=motion==='press'?1:handle?(1-receive)*(1-sat(gather+release)):0;
  const slide=['press','defend','anchor','steal'].includes(motion);
  const planted=b.free||motion==='inbound'||motion==='screen'||motion==='post'||motion==='boxOut';
  const big=b.gait==='pivot'||b.gait==='power';
  const hand=handle?(b.hand??1):1;
  const open=1-sat(gather+release+land);
  const brace=(b.brace??0)*open;
  const cross=(b.crossover??0)*low;
  const reach=b.reach??0,secure=b.secure??0;
  const board=sat(reach+secure);
  // A new possession starts with the catch already at chest height.
  // Fade the hold without rewinding the overhead reach.
  const cradle=b.outlet?1:secure;
  const direction=b.boardSide??1;
  const shift=(b.shift??0)*open*(1-board);
  const rhythm=b.rhythm??0;
  const run=planted?0:(b.running??Number(motion==='sprint'))*open*(1-.82*brace)*(1-cross)*(1-board);
  const cycle=(b.cycle??0)*tau;
  const drive=Math.cos(cycle)*run;
  // Sink through the loaded knee before pushing off. A catch comes down
  // against the ribs; never extend the arms while the player is landing.
  const dip=Math.max(land*2,gather*((big?2:2.7)-rhythm*.62),2.9*brace,secure*2.4,
    (1-release)*(planted?1.8:low?1.6*low:motion==='defend'?1:0))+
    1.25*cross+.85*Math.abs(shift)*(1-brace);
  const lean=run*(slide?.4:2.3)+(low?1.7*low:motion==='post'?-1.5:0)*(1-release)+gather*.8+
    release*(move==='hook'?-2.8:move==='fade'?-3:move==='pull'?-1:layup?1.6:0);
  const hip=[-.45*dip+shift*1.65+cross*hand*1.3,-10+dip-Math.abs(drive)*.7];
  const chest=[hip[0]+lean+shift*1.25+cross*hand+board*direction*1.5,hip[1]-8];
  const feet=[-1,1].map(d=>{
    const swing=d*drive;
    const recover=Math.max(0,d*Math.sin(cycle))*run;
    const leg=[hip[0]+d*2,hip[1]];
    // Defenders push off the trailing foot, then recover it towards
    // the lead foot. The feet must never cross on a lateral slide.
    if(slide){
      const plant=Math.max(0,d*shift);
      const spread=4.6+drive*1.5+brace+plant;
      return [leg,[d*(spread-.9)+dip*.35+shift*.85,-5.8+plant*.8],
        [d*spread,-1.5-recover*1.4*(1-plant)]];
    }
    const width=b.free?3:(planted?5:3+low)+1.2*brace+1.7*cross;
    const foot=[d*width*(1-run)+swing*(big?5:6)-2*recover,-1.5-recover*4.5];
    const knee=[mix(leg[0],foot[0],.55)+.4+dip*.85+recover*3,mix(leg[1],foot[1],.5)-recover*.8];
    if(b.free)return [leg,knee,foot];
    if(board){
      const tuck=reach*(1-secure);
      return [leg,point(knee,[3*d+1,-7.5],tuck),point(foot,[3*d-1,-3.7],tuck)];
    }
    const up=d===1&&layup;
    const kick=move==='fade'?2:move==='pull'?1:0;
    const jumpKnee=up?[7,-11]:[d===1?5+kick:-2+kick,d===1?-7:-6];
    const jumpFoot=up?[6,-5]:d===1?[4+2*kick,dunk?-4:-2]:[-5+kick,dunk?-5:-3];
    return [leg,point(knee,jumpKnee,release),point(foot,jumpFoot,release)];
  });
  const [cx,cy]=chest;
  const shoulder=d=>[cx+(slide||low?3.6:3.6-run*2.1)*d,cy+1];
  const boardBall=board?arc([direction*4,-30],[direction*12,-24],[6,-16],cradle):null;
  const height=sat(b.dribble??.72);
  const grip=Math.max(sat(gather+release),pass,receive);
  const up=sat((release-.25)/.75);
  const bend=sat(release*2);
  const dribble=[8*hand,mix(-3,-14,height)];
  let ball=point(dribble,[8,cy+3],Math.max(gather,pass,receive));
  const jumper=!dunk && !layup && (gather||release) ? jumperForm(move,b,cx,cy) : null;
  if(jumper){
    const caught=point(point(dribble,[8,cy+3],receive),[10,cy+1],receive);
    ball=point(caught,jumper.ball,jumper.load);
  }
  const arms=[-1,1].map(d=>{
    const pivot=jumper?point(shoulder(d),[cx+(d===1?3.6:-3.6),cy-1.45],jumper.load):
      board?point(shoulder(d),[cx+3*d,cy-1.8],board):shoulder(d);
    const swinging=d*drive;
    let limb=[[cx+5*d*(1-run)-swinging*5-run,cy+5-run],
      [cx+5*d*(1-run)-swinging*8+run*2,cy+9-run*6+swinging*3.5]];
    if(motion==='screen')limb=[[cx+d*5,cy+6],[cx+d,cy+5]];
    if(slide||motion==='boxOut')limb=[[cx+d*8,cy+2],[cx+d*12,cy+(motion==='press'?-1:3)+swinging*2]];
    if(motion==='post')limb=[[cx+d*7,cy+4],[cx+d*7,cy-1]];

    if(['rebound','anchor','block','contest','celebrate'].includes(motion)){
      const reach=sat(.25+(b.lift??0)/3);
      const raised=motion==='contest'&&d===-1?[[cx-7,cy+2],[cx-10,cy+6]]:
        [[cx+6*d,cy-4],[cx+d*(motion==='block'?9:7),cy-(d===1?10:8)]];
      limb=arm([[cx+8*d,cy+1],[cx+10*d,cy-3]],raised,
        ['anchor','celebrate'].includes(motion)?1:reach);
    }
    if(motion==='rebound' && !b.boardWinner && land){
      // An unsuccessful challenger lands with empty hands beside the hips.
      limb=arm(limb,[[cx+6*d,cy+4],[cx+7*d,cy+8]],sat(land*1.25));
    }
    if(slide && shift){
      // The lead hand bothers the dribble while the other guards the lane.
      limb=arm(limb,[[cx+d*7,cy-1],[cx+d*11,cy-5]],Math.max(0,d*shift));
    }
    if(brace){
      // A planted screen tucks both arms. A post seal widens the elbows,
      // while the pursuing defender absorbs contact with bent forearms.
      const seal=motion==='post'||motion==='boxOut';
      const contact=motion==='screen'?[[cx+4.5*d,cy+5],[cx+d,cy+2]]:
        [[cx+7*d,cy+3],[cx+(seal?10:5)*d,cy+(seal?2:-2)]];
      limb=arm(limb,contact,brace);
    }
    if(b.poke){
      const tap=d===1?[[cx+8,cy+2],[cx+12,cy+4]]:[[cx-5,cy+4],[cx-9,cy+7]];
      limb=arm(limb,tap,b.poke);
    }
    if(b.swat){
      // Lead hand above the release, trailing elbow down for balance.
      const palm=d===1?[[cx+5,cy-5],[cx+9,cy-10]]:[[cx-6,cy+2],[cx-9,cy+6]];
      limb=arm(limb,palm,b.swat);
    }
    if(motion==='handle'||b.carrier){
      const handLoad=sat(.5+d*hand*1.6);
      limb=arm([[cx+7*d,cy+4],[cx+10*d,cy+2]],
        [[cx+d*6,cy+5-height*2],[hand*8,Math.min(-6,dribble[1]-2.5)]],handLoad);
    }
    if(cross){
      const active=sat(.5+d*hand);
      const wrist=point([cx+8*d,cy+2],[8*hand+d*1.3,Math.min(-6,dribble[1]-2)],.32+.68*active);
      limb=arm(limb,[[cx+5*d,cy+5],wrist],cross);
    }
    if(board){
      const [x,y]=boardBall;
      const wrist=[x+d*3,y+2];
      limb=arm(limb,[[cx+6*d,cy-5+cradle*9],wrist],board);
    }
    if(grip){
      const near=d===1;
      const start=near?[[cx+7,cy+6],[6,cy+4]]:[[cx-4,cy+6],[2,cy+5]];
      const throwPose=near?[[cx+8,cy+2],[10,cy+1]]:[[cx+1,cy+2],[6,cy+1]];
      const load=arm(start,throwPose,Math.max(pass,receive));
      if(jumper){
        const [elbow,wrist,fingers]=jumper.arms[near?1:0];
        const startPose=arm(limb,load,Math.max(pass,receive));
        const [e,w]=arm(startPose,[elbow,wrist],jumper.load);
        if(near && b.follow>0)w[0]+=4*Math.sin(Math.PI*jumper.load);
        const end=point(startPose[1],fingers,jumper.load);
        if(near && b.follow>0)end[0]+=4*Math.sin(Math.PI*jumper.load);
        return [pivot,limitElbow(pivot,e,w),w,end];
      }
      limb=arm(limb,load,grip);
      if(release){
        // Lift the ball past the face, extend the elbow, then let the wrist
        // fall over the fingertips. The guide arm peels away at the apex.
        const scoop=move==='scoop';
        const wx=cx+(scoop?12:move==='wind'?10:move==='hook'?4:move==='floater'?9:7);
        const wy=cy-(scoop?4:move==='wind'?8:move==='set'?9:move==='hook'?11:10);
        const wrist=arc(load[1],[cx+(scoop?11:move==='hook'?14:7),cy-(scoop?0:8)],[wx,wy],release);
        const elbow=arc(load[0],[cx+10,cy+(scoop?4:0)],
          [move==='hook'?cx+6:mix(cx+4,wx,.48),mix(cy,wy,.47)],up);
        const guide=move==='hook'?[[cx-6,cy+4],[cx-10,cy+2]]:layup||move==='fade'?[[cx-7,cy+4],[cx-10,cy+6]]:
          move==='hammer'?[[cx-2,cy-4],[wx-4.4,wy]]:
          [[cx-5,cy+1],[cx-5,cy-4]];
        if(near){
          limb=[elbow,wrist];
          ball=point(ball,[wrist[0]+(scoop?2:0),wrist[1]-3],bend);
        }else limb=arm(limb,guide,bend);
        if(!gather && release<1 && b.shooting){
          // The wrist follows the ball, then drops on an outside arc rather
          // than retracing the curl into the original shooting pocket.
          limb=arm([[cx+5*d,cy+5],[cx+6*d,cy+9]],limb,release);
        }
      }
    }
    const wrist=limb[1];
    const loose=[wrist[0]+(wrist[0]-limb[0][0])*.2,wrist[1]+(wrist[1]-limb[0][1])*.2];
    const snap=sat((release-.78)/.22)*sat(((b.t??.72)-.666)/.044);
    const fingers=d===1&&(!layup||move==='hook')&&!dunk?
      point(loose,[wrist[0]+3,wrist[1]+2],snap):loose;
    return [pivot,limitElbow(pivot,limb[0],wrist),wrist,fingers];
  });
  if(!jumper && (pass||receive))ball=point(ball,[10,cy+1],Math.max(pass,receive)*(1-bend));
  if(board)ball=boardBall;
  return {hip,chest,feet,arms,ball,twoHands:board>.78 || (!!jumper && jumper.load>.65)};
}
