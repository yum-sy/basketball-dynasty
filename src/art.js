import {athletePose} from "./athlete.js";
import { courtFrame, reducedCourtProgress, shotArrivalPhase } from "./choreography.js";
// Original pixel artwork. All geometry is drawn on a fixed-resolution grid.
const skins = [
  "#e9ab79",
  "#a76548",
  "#744536",
  "#f2c488",
  "#bd8058",
  "#925a41",
  "#cf966e",
  "#694239",
];
export function hash(value) {
  return [...String(value)].reduce(
    (v, c) => (Math.imul(v, 31) + c.charCodeAt(0)) >>> 0,
    7,
  );
}
function rng(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function box(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function line(c, x, y, x2, y2, color, width = 1) {
  c.fillStyle = color;
  const length = Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y), 1));
  for (let i = 0; i <= length; i++)
    c.fillRect(
      Math.round(x + ((x2 - x) * i) / length),
      Math.round(y + ((y2 - y) * i) / length),
      width,
      width,
    );
}
function poly(c, pts, color) {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function ellipse(c, x, y, rx, ry, color, outline = false) {
  for (let i = -ry; i <= ry; i++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (i * i) / (ry * ry))));
    if (outline) {
      box(c, x - w, y + i, 2, 1, color);
      box(c, x + w - 1, y + i, 2, 1, color);
    } else box(c, x - w, y + i, 2 * w + 1, 1, color);
  }
}
const hairColors = [
  "#302d29",
  "#4e352b",
  "#28292c",
  "#77533e",
  "#ac8358",
  "#716451",
  "#533e39",
  "#24272a",
];
const gearColors = ["#f3e8c5", "#293e38", "#9a6347", "#d49c54", "#638c85"];
const appearances = new Map();
function appearance(seed) {
  if (appearances.has(seed)) return appearances.get(seed);
  const pick = rng(hash(seed)),
    choose = (n) => Math.floor(pick() * n);
  const profile = {
    skin: skins[choose(8)],
    hairColor: hairColors[choose(8)],
    build: choose(6),
    height: choose(7),
    reach: choose(5),
    hair: choose(24),
    beard: choose(10),
    headband: choose(5),
    sleeve: choose(10),
    leg: choose(8),
    undershirt: choose(6),
    shoe: choose(12),
    number: choose(100),
  };
  appearances.set(seed, profile);
  return profile;
}
const digits = [
  "111101101101111",
  "010110010010111",
  "111001111100111",
  "111001011001111",
  "101101111001001",
  "111100111001111",
  "111100111101111",
  "111001010010010",
  "111101111101111",
  "111101111001111",
];
function jerseyNumber(c, number, ink) {
  String(number)
    .padStart(2, "0")
    .split("")
    .forEach((digit, index) => {
      for (let bit = 0; bit < 15; bit++)
        if (digits[digit][bit] === "1")
          box(
            c,
            -3 + index * 4 + (bit % 3),
            -17 + Math.floor(bit / 3),
            1,
            1,
            ink,
          );
    });
}
function drawHead(c,a,high){
  const {skin,hairColor:hair}=a,dark="#25332e";
  box(c, -3, -26 - high, 6, 7, skin);
  box(c, -4, -25 - high, 1, 4, skin);
  if (a.hair > 1) {
    box(c, -3, -27 - high, 6, 2, hair);
    box(c, -4, -26 - high, 2, 2 + (a.hair % 4), hair);
    if (a.hair >= 8) box(c, -2, -28 - high, (a.hair % 4) + 2, 2, hair);
    if (a.hair >= 16) box(c, -5, -27 - high, 3, 2 + (a.hair % 5), hair);
  }
  if (a.beard >= 6)
    box(
      c,
      -2,
      -21 - high,
      3 + (a.beard % 2),
      1 + (a.beard % 3 === 0 ? 1 : 0),
      hair,
    );
  if (a.headband > 1) box(c, -3, -25 - high, 6, 1, gearColors[a.headband % 5]);
  box(c, 2, -23 - high, 1, 1, dark);
}
function athleteScale(a,scale,facing,b){
  return [facing*scale*(.94+a.build*.025)*(b.gait==="pivot"||b.gait==="power"?1.08:1),scale*(.94+a.height*.02)];
}

function worldBall(x,y,sx,sy,rig){
  return [Math.round(x)+sx*rig.ball[0],Math.round(y)+sy*rig.ball[1]];
}

export function athleteBall(x,y,seed,size,motion,facing,body){
  const [sx,sy]=athleteScale(appearance(seed),size,facing,body);
  return worldBall(x,y,sx,sy,athletePose(motion,body));
}

function drawAthlete(c,x,y,a,jersey,scale,motion,facing,year,body){
  const [sx,sy]=athleteScale(a,scale,facing,body);
  const rig=athletePose(motion,body);
  const {feet,arms,hip,chest}=rig;
  const dark="#172c3b",trim=jersey==="#f1e5bd"?dark:"#fff1c8";
  const bone=(u,v,color,w=2)=>line(c,u[0]-w/2,u[1]-w/2,v[0]-w/2,v[1]-w/2,color,w);
  const arm=(points,near)=>{
    const [shoulder,elbow,wrist,fingers]=points;
    bone(shoulder,elbow,dark,3);
    bone(elbow,wrist,dark,3);
    bone(shoulder,elbow,a.skin);
    bone(elbow,wrist,!near&&a.sleeve>5?gearColors[a.sleeve%5]:a.skin);
    if(rig.twoHands)bone(wrist,fingers,dark,3);
    bone(wrist,fingers,a.skin);
    if(rig.twoHands)box(c,wrist[0]-1,wrist[1],2,1,trim);
    box(c,shoulder[0]-1,shoulder[1]-1,2,2,a.undershirt>5?trim:jersey);
  };
  c.save();
  c.translate(Math.round(x),Math.round(y));
  c.scale(sx,sy);
  for(const [i,[thigh,knee,ankle]] of feet.entries()){
    bone(thigh,knee,dark,3);
    bone(knee,ankle,dark,3);
    bone(thigh,knee,a.skin);
    bone(knee,ankle,!i&&a.leg>4?gearColors[a.leg%5]:a.skin);
    box(c,ankle[0]-1,ankle[1]-2,2,2,"#eadcbb");
    box(c,ankle[0]-2,ankle[1],5,2,dark);
    box(c,ankle[0]-1,ankle[1],4,1,gearColors[a.shoe%5]);
  }
  arm(arms[0],false);
  const [hx,hy]=hip;
  box(c,hx-4,hy-1,9,year<1995?4:5,dark);
  box(c,hx-4,hy,9,year<1995?2:3,jersey);
  box(c,hx-4,hy+1,1,2,trim);box(c,hx+4,hy+1,1,2,trim);
  if(year<1995)box(c,hx-4,hy+2,9,1,trim);
  for(let i=0;i<9;i++){
    const mid=chest[0]+(hx-chest[0])*i/8;
    box(c,mid-4,chest[1]+i,9,1,dark);
    box(c,mid-3,chest[1]+i,7,1,jersey);
  }
  c.save();
  c.translate(Math.round((hx+chest[0])/2),Math.round(chest[1]+18));
  if(facing<0){c.translate(1,0);c.scale(-1,1);}
  jerseyNumber(c,a.number,trim);
  c.restore();
  c.save();
  c.translate(Math.round(chest[0]),Math.round(chest[1]+18));
  box(c,-2,-20,5,2,a.skin);
  drawHead(c,a,0);
  c.restore();
  // Keep the guide forearm readable over hair, behind the ball. Leave
  // the face clear while the player is still bringing the ball up.
  if(rig.twoHands && arms[0][2][1]<chest[1]-7){
    const [,elbow,wrist,fingers]=arms[0];
    bone(elbow,wrist,dark,3);
    bone(elbow,wrist,a.skin);
    bone(wrist,fingers,a.skin);
    box(c,wrist[0]-1,wrist[1],2,1,trim);
  }
  arm(arms[1],true);
  c.restore();
  return worldBall(x,y,sx,sy,rig);
}

export function sprite(
  c,
  x,
  y,
  seed,
  jersey = "#eb8757",
  pose = 0,
  scale = 1,
  motion = "idle",
  facing = 1,
  year = 2020,
  move = "",
  release = 0,
  body = {},
) {
  const a = appearance(seed),
    skin = a.skin,
    dark = "#25332e";
  if(body.role)return drawAthlete(c,x,y,a,jersey,scale,motion,facing,year,body);
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(
    facing * scale * (0.9 + a.build * 0.04),
    scale * (0.91 + a.height * 0.03) * (motion === "defend" ? 0.94 : 1),
  );
  if(motion==="post"||motion==="boxOut")c.transform?.(1,0,.19,.89,0,0);
  if(motion==="sprint")c.transform?.(1,0,-.15,1,0,0);
  const big=body.gait==="pivot"||body.gait==="power";
  const handling=motion==="handle";
  const low=handling && body.gait==="creator";
  if(big)c.scale(1.1,1);
  if(body.gather && body.move==="pull")c.transform?.(1,0,.26*body.gather,1,0,0);
  if(handling||motion==="press"||body.gather){
    const lean=low?.17:body.gait==="slasher"?.23:.07;
    c.transform?.(1,0,-lean,1-(body.gather?.18*body.gather:low?.21:big?.08:.12),0,0);
  }
  if(move==="fade"||move==="pull")c.transform?.(1,0,(move==="fade"?.32:.17)*release,1,0,0);
  if(move==="scoop"||move==="wind")c.transform?.(1,0,-.22*release,1,0,0);
  if(move==="hammer")c.transform?.(1,0,-.12*release,1,0,0);
  const wide = a.build % 3,
    high = a.height % 2,
    step = pose % 2;
  box(c, -5, -3, 11, 3, "#936849");
  const stride=motion==="sprint"?(pose%3-1)*(big?4:6):
    motion==="press"||low?5:handling&&big?3:body.gather?(move==="snap"?-2:move==="pull"?6:3):
    ["boxOut","screen","post"].includes(motion)?3:0;
  if(release>.2 && ['hook','scoop','floater','fade','wind','pull'].includes(move)){
    const knee=move==="fade"?10:7;
    line(c,-2,-9,-6,-2,skin,3);
    line(c,2,-9,knee,-12,skin,3);
    line(c,knee,-12,knee+1,-6,skin,3);
    box(c,knee,-6,5,2,dark);
    box(c,-7,-2,5,2,dark);
  }else if(stride){
    for(const d of [-1,1]){
      const foot=d*(3+stride),ankle=-2-(motion==="sprint"&&d*stride<0?3:0);
      line(c,d*3,-9,foot,ankle,skin,3);
      box(c,foot-1,ankle,5,2,gearColors[a.shoe%5]);
    }
  }else{
  box(c, -4, -9, 3, 8 - step, skin);
  box(c, 2, -9, 3, 7 + step, skin);
  if (a.leg > 2) box(c, -4, -8, 3, 2 + (a.leg % 3), gearColors[a.leg % 5]);
  box(c, -5, -2 - step, 4, 2, gearColors[a.shoe % 5]);
  box(c, 2, -3 + step, 4 + (a.shoe % 2), 2, gearColors[a.shoe % 5]);
  }
  box(c, -4, -12, 9, 5, dark);
  box(c, -4, -8, 3, 1, "#f1dfb0");
  box(c, 2, -8, 3, 1, "#f1dfb0");
  box(c, -4, -19 - high, 8 + wide, 9 + high, jersey);
  box(c,-4,-18-high,1,8+high,dark);
  box(c,3+wide,-18-high,1,8+high,dark);
  if(year<1995){
    // Short trunks with a twin stripe, then the longer 1990s cut.
    box(c,-4,-11,9,3,jersey);
    box(c,-4,-10,9,1,"#fff0c6");
    box(c,-4,-8,9,1,"#fff0c6");
    box(c,-4,-7,3,1,skin);box(c,2,-7,3,1,skin);
  }else if(year<2010){
    box(c,-4,-11,9,5,dark);
    box(c,-4,-10,9,3,jersey);
    box(c,-4,-10,1,4,"#ffda87");box(c,4,-10,1,4,"#ffda87");
  }else box(c,-3,-11,6+wide,1,"#fff0c6");
  box(c, -3, -20 - high, 6, 2, skin);
  if(body.gather>.12 && (move==="snap"||move==="pull")){
    const snap=move==="snap";
    line(c,-4,-18,snap?-5:-10,snap?-25:-14,skin,2);
    line(c,4,-18,snap?7:11,snap?-24:-13,skin,3);
  }else if(handling){
    const d=body.hand<0?-1:1;
    line(c,4*d,-17,9*d,-11,skin,3);
    line(c,9*d,-11,10*d,-7,skin,2);
    line(c,-4*d,-17,-10*d,big?-17:-12,skin,2);
  }else if(motion==="press"||motion==="anchor"){
    for(const d of [-1,1]){
      line(c,4*d,-17,9*d,-19,skin,3);
      line(c,9*d,-19,motion==="anchor"?9*d:14*d,motion==="anchor"?-29:-15,skin,2);
    }
  }else if(move && release>.12){
    const hand={
      hook:[11,-22,7,-33],wind:[12,-21,13,-32],hammerUp:[7,-22,8,-28],floater:[8,-21,11,-32],pull:[7,-24,11,-31],set:[6,-21,8,-27],snap:[6,-24,8,-31],fade:[7,-23,10,-29],
      hammer:[8,-22,10,-32],scoop:[9,-16,13,-21]
    }[move];
    const [ex,ey,wx,wy]=hand;
    line(c,-4,-18,-9,["hammer","hammerUp","set"].includes(move)?-25:-14,skin,2);
    line(c,4,-18,ex,ey,skin,2);
    line(c,ex,ey,wx,wy,skin,2);
    if(move==="snap")line(c,wx,wy,wx+4,wy+3,skin,2);
    if(move==="hammer")line(c,-9,-25,5,-32,skin,2);
    box(c,wx,wy+2,2,2,"#fff3c8");
  }else if (["shoot", "block", "rebound", "celebrate", "dunk"].includes(motion)) {
    line(c, -4, -18 - high, -7, -21 - high, skin, 2);
    line(c, -7, -21 - high, -6, -25 - high, skin, 2);
    line(c, 4 + wide, -18 - high, 7, -23 - high, skin, 2);
    line(c, 7, -23 - high, motion === "dunk" ? 10 : 7, -28 - high, skin, 2);
  } else if (motion==="contest") {
    line(c,-4,-17,-10,-14,skin,3);
    line(c,4,-18,8,-23,skin,3);
    line(c,8,-23,10,-31,skin,3);
    box(c,8,-32,4,3,skin);
  } else if (motion==="boxOut") {
    for(const d of [-1,1]){
      line(c,d*4,-17,d*10,-15,skin,3);
      line(c,d*10,-15,d*12,-12,skin,2);
    }
  } else if (motion==="post"){
    line(c,-4,-17,-9,-15,skin,3);
    line(c,-9,-15,-8,-19,skin,2);
    line(c,4,-17,8,-12+step*2,skin,3);
  } else if (motion === "screen") {
    line(c,-5,-18,-5,-13,skin,2);
    line(c,5,-18,5,-13,skin,2);
    line(c,-5,-13,5,-14,skin,2);
  } else if (motion === "sprint") {
    line(c,-4,-18,-8,-13+step*2,skin,2);
    line(c,4,-17,9,-20+step*3,skin,2);
  } else if (motion === "pass" || motion === "defend" || motion === "steal") {
    line(c, -4, -18 - high, -8, -15 - high, skin, 2);
    line(c, 4 + wide, -18 - high, 10, -17 - high, skin, 2);
    if (motion === "pass") line(c, -8, -15 - high, 4, -16 - high, skin, 2);
  } else {
    box(c, -5, -18 - high, 2, 5, skin);
    box(c, -6, -15 + step, 2, 3 + a.reach, skin);
    box(c, 4 + wide, -18 - high, 2, 5, skin);
    box(c, 5 + wide, -15 - (pose % 3), 3, 3, skin);
  }
  if (a.undershirt > 2) {
    box(c, -5, -18 - high, 2, 2, gearColors[a.undershirt % 5]);
    box(c, 4 + wide, -18 - high, 2, 2, gearColors[a.undershirt % 5]);
  }
  if (a.sleeve > 2)
    box(c, -6, -15 + step, 2, 2 + (a.sleeve % 3), gearColors[a.sleeve % 5]);
  jerseyNumber(c, a.number,jersey==="#f1e5bd"?"#112e43":"#fff1c8");
  drawHead(c,a,high);
  c.restore();
}
const arenaWidth = 944;
const viewWidth = 480;
const viewHeight = 220;
// Keep game controls in place while filling the existing canvas with a closer shot.
const broadcastZoom = 1.2;


const cameraStates = new WeakMap();
const standColors = ["#40576b", "#995d5a", "#b38156", "#688792", "#5b716b", "#a6a2a0", "#686780", "#804f5c"];
const floorInk = "#fff1c9";
let backdrop;
const spectators = [];

function project(x, y, depth = 1) {
  return [arenaWidth / 2 + (x - .5) * (726 + y * 124), 80 + y * 132 * depth];
}
function courtLine(c, ax, ay, bx, by, color = floorInk, width = 1) {
  line(c, ...project(ax, ay), ...project(bx, by), color, width);
}
function courtArc(c, cx, cy, rx, ry, from, to) {
  let previous = null;
  for (let i = 0; i <= 78; i++) {
    const a = from + (to - from) * i / 78;
    const point = project(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
    if (previous) line(c, ...previous, ...point, floorInk);
    previous = point;
  }
}

function fanSprite(c, x, y, shirt, face) {
  box(c,x,y+2,6,3,shirt);
  box(c,x+2,y,3,3,face);
  box(c,x+1,y-1,4,2,"#343337");
}
function stands(c, rand) {
  box(c, 0, 0, arenaWidth, 83, "#172432");
  for (let x = -30; x < arenaWidth; x += 62) {
    line(c, x, 0, x + 30, 8, "#384553", 2);
    line(c, x + 30, 8, x + 60, 0, "#384553", 2);
    box(c, x + 17, 2, 24, 1, "#736e67");
    box(c, x + 20, 3, 17, 2, "#eedab3");
  }
  for (let tier = 0; tier < 7; tier++) {
    const y = 10 + tier * 8 + (tier >= 3 ? 3 : 0);
    box(c, 0, y + 5, arenaWidth, 2, tier < 3 ? "#253548" : "#344858");
    for (let x = -4 + (tier % 2) * 4; x < arenaWidth; x += 8) {
      if ((x + tier * 2 + 950) % 116 < 10) {
        box(c, x, y + 4, 7, 1, "#807e78");
        continue;
      }
      const px = x + Math.floor(rand() * 2), py = y + (rand() > .6 ? 1 : 0);
      const shirt = standColors[Math.floor(rand() * standColors.length)];
      const face = ["#9f7963","#b98e70","#785d52","#cfaa87"][Math.floor(rand() * 4)];
      if (tier >= 2 && rand() < .20) spectators.push({x:px,y:py,shirt,face});
      else fanSprite(c,px,py,shirt,face);
    }
    if (tier === 2) {
      box(c, 0, y + 7, arenaWidth, 2, "#47867e");
      for (let x = 5; x < arenaWidth; x += 16) box(c, x, y + 7, 7, 1, "#93bbb1");
    }
  }
  box(c, 0, 66, arenaWidth, 14, "#23313d");
  for (let x = 0; x < arenaWidth; x += 58) {
    box(c, x + 1, 68, 55, 8, x % 116 ? "#39776f" : "#855845");
    for (let k = 0; k < 3; k++) {
      line(c, x + 6 + k * 4, 73, x + 10 + k * 4, 70, "#dfcda4");
    }
    box(c, x + 25, 70, 21, 1, "#d4c7a6");
    box(c, x + 25, 73, 14, 1, "#c7b897");
  }
}
// A different paint colour for every three floors and a gold championship lane.
const palettes=['#28556a','#2b507d','#463d70','#77354a','#71342b','#965326'];
function crown(c,x,y,u,color){
  const rows=['000010000','100111001','110111011','111111111','011111110','000000000','011111110'];
  rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')box(c,x+(i-4)*u,y+j*u,u,u,color);}));
}
function towerTrim(c,floor){
  const paint=palettes[floor===15?5:Math.floor((floor-1)/3)];
  const gold=floor===15?'#ffe581':'#ffcb70';
  box(c,0,65,arenaWidth,14,'#101d35');
  for(let x=8;x<arenaWidth;x+=72){
    box(c,x,66,70,11,paint);
    crown(c,x+8,68,1,gold);
    c.fillStyle='#fff2bf';c.font='bold 9px monospace';
    if((x-8)%144===0)c.fillText(String(floor).padStart(2,'0')+' / 15',x+18,75);
    else for(let i=0;i<5;i++)box(c,x+19+7*i,70,5,3,i<Math.ceil(floor/3)?gold:'#132643');
    for(let i=0;i<3;i++)line(c,x+59+i*3,73,x+62+i*3,69,gold);
  }
  for(let x=42;x<arenaWidth;x+=86){
    box(c,x-10,8,22,2,gold);
    poly(c,[[x-9,10],[x+10,10],[x+10,33],[x,39],[x-9,33]],'#0c1930');
    box(c,x-7,10,15,20,paint);crown(c,x,14,1,gold);
    for(let i=0;i<5;i++)box(c,x-7+3*i,25,2,3,i<Math.ceil(floor/3)?gold:'#172b46');
  }
  for(const x of [0,arenaWidth-94]){
    for(let y=84;y<212;y+=13)box(c,x,y,94,2,paint);
  }
}

let cachedFloor;
function background(floor=0) {
  if (backdrop && cachedFloor===floor) return backdrop;
  cachedFloor=floor;
  spectators.length=0;
  backdrop = document.createElement("canvas");
  backdrop.width = arenaWidth;
  backdrop.height = viewHeight;
  const c = backdrop.getContext("2d"), rand = rng(112);
  stands(c, rand);
  box(c, 0, 79, arenaWidth, 147, floor?"#111e38":"#355e5b");
  if(floor)towerTrim(c,floor);
  const edges = [[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>project(x,y));
  c.save();
  poly(c, edges, "#dcb280");
  c.clip();
  const wood = ["#d9aa79","#e0b581","#e4bb88","#dbaf7d","#e7bf8d"];
  for (let y = 80, row = 0; y < 213; row++) {
    const height = 3 + Math.floor((y - 80) / 42);
    for (let x = -70 + (row % 3) * 23; x < arenaWidth; x += 72) {
      box(c, x, y, 72, height, wood[Math.floor(rand()*wood.length)]);
      box(c, x, y, 1, height, "#d2a675");
      if (rand() > .5) box(c, x + rand()*34, y + 1, 12 + rand()*19, 1, "#deb281");
    }
    y += height;
  }
  for (const side of [0,1]) {
    const mirror = x => side ? 1-x : x;
    const lane = [[0,.34],[.2,.34],[.2,.66],[0,.66]];
    poly(c, lane.map(([x,y])=>project(mirror(x),y)), floor?palettes[floor===15?5:Math.floor((floor-1)/3)]:"#bb7659");
    for (let i=0;i<3;i++) courtLine(c,mirror(lane[i][0]),lane[i][1],mirror(lane[i+1][0]),lane[i+1][1]);
    const arc=(cx,rx,ry,from,to)=>courtArc(c,mirror(cx),.5,side ? -rx : rx,ry,from,to);
    arc(.2,.063,.119,-Math.PI/2,Math.PI/2);
    // Lane spaces and the broken half of the free-throw circle make
    // the key readable even in a tight baseline crop.
    for(const y of [.34,.66]){
      const d=y<.5?-1:1;
      for(const x of [.074,.106,.138,.17]){
        courtLine(c,mirror(x),y,mirror(x),y+.024*d,floorInk,x===.074?3:1);
      }
    }
    for(let j=0;j<10;j++){
      const a=Math.PI*(.5+j/10);
      arc(.2,.063,.119,a,a+.055*Math.PI);
    }
    arc(.05,.042,.08,-Math.PI/2,Math.PI/2);
    arc(.05,.251,.44,-Math.PI/2,Math.PI/2);
    for(const y of [.06,.94]) courtLine(c,mirror(0),y,mirror(.05),y);
  }
  if(floor){
    const [cx,cy]=project(.5,.5);
    ellipse(c,cx,cy,47,16,"#223454");
    crown(c,cx,cy-10,3,"#ffcf75");
    for(const pos of [.16,.84]){
      const [x,y]=project(pos,.5);
      crown(c,x,y-8,2,"#ffda91");
    }
  }
  courtLine(c,.5,0,.5,1);
  courtArc(c,.5,.5,.062,.12,0,Math.PI*2);
  for(let i=0;i<4;i++) line(c,...edges[i],...edges[(i+1)%4],floorInk,2);
  c.restore();
  box(c, 0, 215, arenaWidth, 2, "#254247");
  return backdrop;
}
function basket(c, right, pull=0, horn=false, depth=1) {
  const d = right ? 1 : -1;
  const [x,y]=project(right ? .953 : .047,.5,depth);
  const rim=y-32;
  line(c,x+d*38,y+4,x+d*36,rim-13,"#293f47",4);
  line(c,x+d*36,rim-13,x+d*9,rim-7,"#657782",3);
  box(c,x+d*36-4,y-15,9,20,"#284e52");
  const bx=x+d*7;
  const panel=[[bx-4,rim-17],[bx+4,rim-23],[bx+4,rim-6],[bx-4,rim]];
  poly(c,panel,"#bed4d2");
  for(let i=0;i<4;i++) line(c,...panel[i],...panel[(i+1)%4],"#eff2db");
  if(horn)for(let i=0;i<4;i++)line(c,...panel[i],...panel[(i+1)%4],"#ff472e",2);
  const lip=x+Math.round(d*pull*2),bottom=rim+6+Math.round(pull*4);
  for(const edge of [-1,1]){
    line(c,x+edge*4,rim+1,lip+edge*2,bottom,"#fff4d4");
    line(c,x+edge*3,rim+1,lip-edge,bottom,"#efe9c9");
  }
  box(c,lip-2,bottom,5,1,"#eee2bc");
  ellipse(c,x,rim,5,2,"#9d482e",true);
  box(c,x-4,rim-1,9,1,"#ff9752");
}

const demoPlayers = [
  [.59,.48],[.70,.17],[.66,.81],[.80,.31],[.84,.72],
  [.64,.47],[.75,.23],[.72,.75],[.84,.40],[.89,.66],
].map(([x,y], i) => ({x,y,id:i,side:i<5?0:1,role:i===0?"shooter":"teammate"}));
const demoFrame = {players:demoPlayers,ball:{x:.605,y:.49,z:.068},phase:"set"};

// The home bench is fixed on the far sideline even after the teams change ends.
const benchCenters = [.37,.63];
const huddleSpots = [[-.044,.025],[-.024,.098],[0,.132],[.024,.098],[.044,.025]];
const unit = n => Math.max(0,Math.min(1,n));
const smooth = n => {const t=unit(n); return t*t*(3-2*t);};
function benchSeats(c,center,color){
  const [x,y]=project(center,-.042);
  for(let i=-2;i<=2;i++){
    const left=x+i*15-5;
    box(c,left,y-7,12,5,color);box(c,left,y-1,12,3,"#263a43");
    box(c,left+1,y+2,2,3,"#96a4a2");box(c,left+9,y+2,2,3,"#96a4a2");
  }
}
function sidelineCoach(c,x,y,facing,arm,walking=0){
  c.save();
  c.translate(Math.round(x),Math.round(y));
  c.scale(facing,1);
  const step=walking%2;
  ellipse(c,0,0,7,2,"#6d7267");
  box(c,-4,-11,4,10-step,"#263848");box(c,1,-11,4,9+step,"#263848");
  box(c,-5,-2-step,5,2,"#182931");box(c,1,-2+step,6,2,"#182931");
  box(c,-5,-21,11,12,"#34495a");box(c,-2,-21,4,5,"#f6e3bd");
  box(c,0,-20,1,7,"#bf6c45");box(c,-3,-28,7,7,"#bf8e69");
  box(c,-4,-29,8,3,"#514a45");box(c,3,-25,2,2,"#cf9d72");
  // A bright clipboard in one hand, and a distinct pointing arm in the other.
  line(c,-5,-19,-8,-13,"#34495a",3);
  box(c,-10,-16,7,9,"#735940");box(c,-9,-15,5,6,"#f6e9c0");
  box(c,-8,-17,3,2,"#a4b6b0");
  line(c,4,-19,8,-15,"#34495a",3);
  line(c,8,-15,10+arm*3,-13-arm*8,"#c99870",2);
  box(c,10+arm*3,-13-arm*8,3,1,"#e9b98c");
  c.restore();
}
function drawTimeout(c,width,match,frame,endsFlipped,progress,reduced,colors,floor){
  const t=reduced?1:unit(progress), walking=t<.9;
  const players=[0,1].flatMap(side=>{
    const actors=frame.players.filter(p=>p.side===side);
    const ids=match?.active?.[side];
    if(!ids?.length)return actors;
    return ids.map((id,i)=>actors.find(p=>p.id===id) ?? {...(actors[i]??demoPlayers[side*5+i]),id});
  });
  const slots=[0,0];
  const movingPlayers=players.map(player=>{
    const side=player.side, i=slots[side]++;
    const move=smooth((t-i*.035)/.77);
    const fromX=endsFlipped?1-player.x:player.x;
    const [dx,dy]=huddleSpots[i];
    const targetX=benchCenters[side]+dx;
    return {side,id:player.id,
      x:fromX+(targetX-fromX)*move, y:player.y+(dy-player.y)*move,
      moving:move>0 && move<1, facing:(move<.95?targetX-fromX:-dx)>=0?1:-1};
  });
  const homePlayers=movingPlayers.filter(p=>p.side===0);
  const homeX=homePlayers.length ? homePlayers.reduce((sum,p)=>sum+project(p.x,p.y)[0],0)/homePlayers.length : project(benchCenters[0],0)[0];
  const zoom=1.2+smooth(t)*1.65, shot=width/zoom;
  const offset=Math.max(0,Math.min(arenaWidth-shot,homeX-shot/2));
  // Ease into the bench close-up without moving the team between courts.
  const top=Math.min(30,viewHeight-viewHeight/zoom);
  c.drawImage(background(floor),offset,top,shot,viewHeight/zoom,0,0,width,viewHeight);
  c.save();c.scale(zoom,zoom);c.translate(-offset,-top);
  benchCenters.forEach((center,side)=>{
    benchSeats(c,center,side?"#914744":"#236a61");
    const [x,y]=project(center,-.008);
    sidelineCoach(c,x,y,side?-1:1,t>.5?1:0);
  });
  movingPlayers.sort((a,b)=>a.y-b.y);
  for(const p of movingPlayers){
    const [x,y]=project(p.x,p.y);
    const seed=match?.sides?.[p.side]?.find(v=>v.id===p.id)?.identityId??p.id;
    ellipse(c,x+1,y,6,2,"#967c62");
    const walkingNow=walking && p.moving;
    sprite(c,x,y,seed,colors[p.side],0,.96+p.y*.23,"idle",p.facing,2020,"",0,
      {role:"bench",running:walkingNow ? .72 : 0,cycle:(t*5+hash(seed)%7/7)%1});
  }
  c.restore();
}

// The crowd and LED ribbon react only once the ball reaches the net.
// Never show future free-throw points during a field goal or previous attempt.
export function arenaReaction(event, progress){
  if(!event)return null;
  if(event.type==='steal'||event.type==='block'){
    if(progress<(event.type==='steal'?.85:.90))return null;
    return {side:1-event.side,points:0,big:true};
  }
  if(!(event.points>0))return null;
  const shots=event.court?.freeThrows??[];
  const field=event.points-shots.filter(Boolean).length;
  let points=field && progress>=shotArrivalPhase(event)?field:0;
  shots.forEach((made,i)=>{if(made && progress>=shotArrivalPhase(event,i+1))points++;});
  if(!points)return null;
  const margin=event.score?event.score[event.side]-event.score[1-event.side]-event.points:null;
  const rally=margin!=null && margin<0 && margin+points>=0;
  return {side:event.side,points,big:rally || points>=3 || event.shotType==='dunk' ||
    !!event.court?.instruction || event.quarter>=4 && event.clock<=60};
}

const ribbonDigits=['','010110010010111','111001111100111','111001111001111','101101111001001'];
function lightRibbon(c,offset,width,reaction,colors){
  const ink=colors[reaction.side],gold=ink==='#f1e5bd'?'#102d3a':reaction.big?'#ffe46a':'#fffae2';
  for(let x=Math.floor(offset/46)*46;x<offset+width;x+=46){
    box(c,x+1,67,44,11,ink);
    for(const dir of [-1,1]){
      const edge=x+22+dir*14;
      line(c,edge+dir*3,69,edge,72,gold,2);
      line(c,edge,72,edge+dir*3,75,gold,2);
    }
    if(!reaction.points){
      line(c,x+17,72,x+20,75,gold,2);
      line(c,x+20,75,x+27,68,gold,2);
      continue;
    }
    box(c,x+15,72,6,2,gold);box(c,x+17,70,2,6,gold);
    const digit=ribbonDigits[reaction.points]??'';
    for(let i=0;i<digit.length;i++)if(digit[i]==='1')box(c,x+23+i%3*2,68+Math.floor(i/3)*2,2,2,gold);
  }
}

export function arena(canvas, match = null, progress = 1, options = {}) {
  const live = canvas.dataset?.arena === "match" || !!options.sideline || !!options.replay;
  const colors=options.colors??["#177769","#af4241"];
  const overview=live && options.lensMode==='wide' && canvas.parentElement?.querySelector('.courtOverview');
  const wide=live && options.lensMode==='wide' && !overview && !options.sideline;
  const naturalWidth = wide?arenaWidth:live && canvas.clientHeight ? Math.max(1, Math.min(
    Math.round(arenaWidth * broadcastZoom), Math.round(viewHeight * canvas.clientWidth / canvas.clientHeight)
  )) : viewWidth;

  // Use a steeper view on tall phones. Only extend the parquet, keeping
  // people, ball and rim square and the stands at their original height.
  const width = canvas.dataset?.arena==="match" && canvas.clientWidth && !wide
    ? Math.max(options.lensMode==="zoom"?254:282,naturalWidth) : naturalWidth;
  const height = Math.round(viewHeight*width/naturalWidth);
  const depth = (height-80)/(viewHeight-80);
  const floorPoint = (x,y)=>project(x,y,depth);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const c = canvas.getContext("2d");
  c.imageSmoothingEnabled = false;
  const event = match?.last;
  const reduced = options.reducedMotion ?? globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // Use a steady wider lens on a narrow phone. Preserve the player's
  // apparent height even when the sideline and the elbow are far apart.
  const baseLens=live?Math.min(broadcastZoom,Math.max(1,width/292)):broadcastZoom;
  const lens=wide?1:options.lensMode==='zoom'?baseLens*1.17:baseLens;
  const requestedZoom=lens+(!wide && options.replay && !reduced ? .16*smooth((progress-.36)/.42) : 0);
  const previous = match?.events?.at(-2);
  // A few still poses keep the ball and the clock in sync with reduced motion.
  const pose = reduced ? reducedCourtProgress(event,progress) : progress;
  const frame = event ? courtFrame(event, pose,
    previous?.quarter === event.quarter ? previous : undefined,match?.sides) : demoFrame;
  // Keep the roll in frame even on the narrowest replay. Ease the lens
  // before the screen arrives, rather than chasing every hand change.
  const playTime=event?.court?.andOne?pose/.60:pose;
  const partner=live && !wide && frame.players.find(p=>p.screenPartner);
  const pairWeight=partner?smooth((playTime-.19)/.14)*(1-smooth((playTime-(event.shotType?.72:.84))/.15)):0;
  const zoom=requestedZoom-pairWeight*Math.max(0,requestedZoom-width/238);
  const shotWidth=width/zoom,shotHeight=height/zoom;
  const side = event?.side === 1 ? 1 : 0;
  const switchedEnds = (event?.quarter ?? match?.quarter) >= 3;
  if(options.sideline?.kind==="timeout"){
    drawTimeout(c,width,match,frame,switchedEnds,options.sideline.progress,reduced,colors,options.floor);
    return;
  }
  const worldX = x => switchedEnds ? 1 - x : x;
  if(overview){
    // The secondary view shares the exact same frame, including side changes.
    const g=overview.getContext("2d");
    g.imageSmoothingEnabled=false;
    g.drawImage(background(options.floor),0,76,arenaWidth,144,0,0,472,96);
    for(const p of frame.players){
      const [x,y]=project(worldX(p.x),p.y);
      const cy=Math.round((y-76)*2/3);
      ellipse(g,x/2,cy,7,7,"#112637");
      ellipse(g,x/2,cy,6,6,colors[p.side]);
      if(p.side===0)ellipse(g,x/2,cy,5,5,"#fff8ca",true);
    }
    const [x,y]=project(worldX(frame.ball.x),frame.ball.y);
    ellipse(g,x/2,(y-76)*2/3-6,6,6,"#472616");
    ellipse(g,x/2,(y-76)*2/3-6,4,4,"#ffdd55");
  }
  const ballPoint = floorPoint(worldX(frame.ball.x),frame.ball.y);
  // Offset a carried ball toward the open dribbling hand in screen space.
  ballPoint[0] += (frame.handOffset ?? 0)*(switchedEnds ? -1 : 1)*9;
  let attackingHalf = side ? .24 : .76;
  if (previous && previous.quarter === event?.quarter && previous.side !== side) {
    // Hold the basket through the inbound, then pan with the outlet up the floor.
    const advance = side ? 1-frame.ball.x : frame.ball.x;
    const blend = Math.max(0, Math.min(1, (advance-.12)/.43));
    const eased = blend*blend*(3-2*blend);
    attackingHalf = (1-attackingHalf)*(1-eased) + attackingHalf*eased;
  }
  const halfCenter = floorPoint(worldX(attackingHalf), .5)[0];
  const focus = Math.max(ballPoint[0]-112, Math.min(ballPoint[0]+112, halfCenter*.65 + ballPoint[0]*.35));
  // Frame the rim and ball together in the frontcourt. Ease off during an
  // outlet, when both can no longer fit on a portrait screen.
  const rimX=floorPoint(worldX(side ? .047 : .953),.5)[0];
  const distance=Math.abs(rimX-ballPoint[0]);
  const left=Math.max(rimX-shotWidth+22,Math.min(rimX-22,focus-shotWidth/2));
  const weight=smooth((shotWidth-distance-28)/54);
  const target=Math.max(0,Math.min(arenaWidth-shotWidth,(focus-shotWidth/2)*(1-weight)+left*weight));
  const time = options.time ?? performance.now();
  let camera = options.camera ?? cameraStates.get(canvas);
  if (!camera) { camera={}; cameraStates.set(canvas,camera); }
  const elapsed = Math.max(0, time - (camera.time ?? time));
  camera.x = reduced || !Number.isFinite(camera.x) ? target :
    camera.x + (target-camera.x)*(1-Math.exp(-elapsed/165));
  camera.time = time;
  // Let the camera lag behind play without losing the ball during a fast outlet.
  const lead=Math.min(42,shotWidth*.16);
  camera.x = Math.max(ballPoint[0]-shotWidth+lead, Math.min(ballPoint[0]-lead,camera.x));
  // Keep the rim inside the frame once both it and the ball fit. On a
  // long outlet the handler takes priority until the frontcourt is reached.
  if(live && event && distance<=shotWidth-40){
    let low=Math.max(rimX,ballPoint[0])+20-shotWidth;
    let high=Math.min(rimX,ballPoint[0])-20;
    // Keep the shooter in view after release, including the scoring hold.
    const shooter=(frame.phase==="shot" || frame.phase==="finish") && frame.players.find(p=>p.role==="shooter");
    if(shooter){
      const x=floorPoint(worldX(shooter.x),shooter.y)[0];
      const margin=Math.min(18,high+shotWidth-x,x-low);
      if(margin>0){
        low=Math.max(low,x+margin-shotWidth);
        high=Math.min(high,x-margin);
      }
    }
    camera.x=Math.max(low,Math.min(high,camera.x));
  }
  // During a backcourt trap frame the handler and both defenders first.
  // Release the extra space smoothly as the ball reaches the frontcourt.
  if(live && side===0 && event?.court?.rivalStyle==='press' && event.court.defense==='Full Court Press'){
    const t=event.court.andOne?progress/.6:progress;
    const weight=smooth((t-.13)/.12)*(1-smooth((t-.43)/.17));
    const margin=Math.min(shotWidth*.28,68);
    const framed=Math.max(ballPoint[0]-shotWidth+margin,Math.min(ballPoint[0]-margin,camera.x));
    camera.x+=(framed-camera.x)*weight;
  }
  if(pairWeight){
    // No rim lock at the expense of the screener or a popping receiver.
    // Allow an extra shoulder of lead room ahead of the cut.
    const x=floorPoint(worldX(partner.x),partner.y)[0];
    const room=Math.min(34,shotWidth-Math.abs(x-ballPoint[0])-21);
    if(room>0){
      const framed=Math.max(x+room-shotWidth,Math.min(x-room,camera.x));
      camera.x+=(framed-camera.x)*pairWeight;
    }
  }
  // Keep the help side in shot as the set develops. A single frame
  // must show who left a mark and which receiver is now unguarded.
  if(live && !wide && event && options.lensMode!=="zoom" && !reduced){
    const hold=smooth((playTime-.21)/.16)*(1-smooth((playTime-.56)/.13));
    if(hold){
      let min=ballPoint[0],max=min;
      for(const p of frame.players){
        if(p.side!==side && !p.responding)continue;
        const x=floorPoint(worldX(p.x),p.y)[0];
        min=Math.min(min,x);max=Math.max(max,x);
      }
      const room=shotWidth-(max-min);
      if(room>0){
        const pad=Math.min(17,room/2);
        const framed=Math.max(max+pad-shotWidth,Math.min(min-pad,camera.x));
        camera.x+=(framed-camera.x)*hold*smooth(room/20);
      }
    }
  }
  camera.x=Math.max(0,Math.min(arenaWidth-shotWidth,camera.x));
  const offset = Math.round(camera.x);
  const ballHeight = ballPoint[1]-frame.ball.z*200;
  const top = Math.round(Math.max(0,Math.min(height-shotHeight,ballHeight-14,52)));
  const scene=background(options.floor);
  if(depth===1)c.drawImage(scene,offset,top,shotWidth,shotHeight,0,0,width,height);
  else{
    const split=Math.round((80-top)*zoom);
    c.drawImage(scene,offset,top,shotWidth,80-top,0,0,width,split);
    c.drawImage(scene,offset,80,shotWidth,viewHeight-80,0,split,width,(height-80)*zoom);
  }
  c.save();
  c.scale(zoom,zoom);
  c.translate(-offset,-top);
  const reaction=live && arenaReaction(event,progress);
  if(reaction)lightRibbon(c,offset,shotWidth,reaction,colors);
  let pull=0;
  if(reaction?.points && !reduced && options.effects!=="off"){
    const shots=event.court?.freeThrows??[];
    const arrivals=shots.flatMap((made,i)=>made?[shotArrivalPhase(event,i+1)]:[]);
    if(event.type==="make" || event.court?.andOne)arrivals.unshift(shotArrivalPhase(event));
    const last=arrivals.findLast(t=>t<=progress);
    if(last!=null)pull=Math.sin(Math.PI*unit((progress-last)/.10));
  }
  for (const fan of spectators) {
    if (fan.x + 6 < offset || fan.x > offset + shotWidth) continue;
    const wave = (time / 1000 + fan.x * .014 + fan.y * .07) % 2.6;
    const cheer=!reduced && reaction?.big && wave<2;
    const lift = cheer?3:!reduced && wave < .55 ? 1 : 0;
    if(cheer){
      box(c,fan.x-1,fan.y-5,1,5,fan.face);
      box(c,fan.x+6,fan.y-5,1,5,fan.face);
    }
    fanSprite(c,fan.x,fan.y-lift,fan.shirt,fan.face);
  }
  if(options.sideline?.kind==="instruction" && options.sideline.progress<1){
    const t=unit(options.sideline.progress);
    const reveal=reduced?1:Math.min(smooth(t/.2),smooth((1-t)/.22));
    const [ ,y]=floorPoint(0,.015);
    // Cut to the visible coach's box within this half-court broadcast frame.
    const edge=offset+shotWidth*.19;
    c.save();c.globalAlpha=reveal;
    sidelineCoach(c,edge,y-5+5*reveal,1,reduced?1:smooth((t-.08)/.22),reduced?0:Math.floor(t*12));
    c.restore();
  }
  // Trail the guard and cutter only during a called set or a replay. Store
  // court coordinates so the camera pan cannot draw a fake route.
  const called=event?.court?.instruction || event?.court?.playCall || event?.court?.schemeChange;
  const showRoutes=live && !reduced && options.routes!=="off" &&
    (options.routes==="all" || (options.replay && options.routes==null) || called) &&
    playTime>.22 && playTime<.71 && (event?.type!=="free" || event.court?.andOne);
  if(showRoutes){
    if(camera.routeEvent!==event || progress<camera.routePhase){
      camera.routeEvent=event;camera.route=[];camera.routePhase=0;
    }
    if(progress-camera.routePhase>.013){
      // Amber is always the attack, teal the actual defensive response.
      // Both defenders leave tracks during exchanges and traps.
      const helper=frame.players.find(p=>p.side!==side && p.responding);
      const paths=frame.players.filter(p=>p.side===side?
        p.role==="shooter" || p.role==="passer" || p===partner || p.pose==="screen":
        p.responding || (!helper && p.role==="defender" && (called || partner)));
      camera.route.push({progress,paths});
      camera.routePhase=progress;
    }
    while(camera.route[0]?.progress<progress-.19)camera.route.shift();
    for(let i=1;i<camera.route.length;i++){
      const step=camera.route[i];
      for(const p of step.paths){
        const previous=camera.route[i-1].paths.find(q=>q.id===p.id && q.side===p.side);
        if(!previous)continue;
        const a=floorPoint(worldX(previous.x),previous.y),b=floorPoint(worldX(p.x),p.y);
        const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
        if(length<.45 || length>40)continue;
        c.globalAlpha=.88*(i/camera.route.length);
        line(c,a[0]-1,a[1]-1,b[0]-1,b[1]-1,"#243c42",3);
        c.globalAlpha=Math.sqrt(c.globalAlpha);
        line(c,...a,...b,p.side!==side?"#91fff4":"#ffdf68",1);
      }
    }
    c.globalAlpha=1;
  }else camera.routeEvent=null;
  const carrier=p=>frame.holder?.id===p.id && frame.holder.side===p.side;
  // Accumulate travelled distance rather than cycling feet on a timer.
  // The same camera is kept across possessions, but never across a seek.
  const walking=!reduced && !!event;
  const lastStep=walking && camera.step?.event===event && pose>=camera.step.pose && pose-camera.step.pose<.12 ?
    camera.step : null;
  const step={event,pose,feet:new Map()};
  camera.step=walking?step:null;
  let attached=null,releaseOffset=null;
  const grip=frame.grip;
  const free=event?.type==="free" && (!event.court?.andOne || pose>.60);
  const facingOf=p=>(p.side===0?1:-1)*(switchedEnds?-1:1);
  const sizeOf=(p,stature)=>1.17*(.84+p.y*.27)*stature*Math.sqrt(broadcastZoom/baseLens);
  // Promote the rebounder only as the ball arrives, never reveal the
  // outcome during the box-out. Keep the jumping player's feet on the floor plane.
  const outlet=previous?.quarter===event?.quarter && previous?.rebounderId &&
    previous.type!=="block" && pose<.09 ? previous : null;
  const secured=frame.players.find(p=>p.boardWinner && p.boardWeight>=.99);
  const items=frame.players.map(p=>{
    // On a congested finish keep the ball-side pair in front of off-ball
    // bodies. The depth bias is smaller than the gap to a separate row.
    const emphasis=p.shooting && p.release>.1 ? .23 :
      p.pose==="block" || p.pose==="steal" ? .18 :
      carrier(p) ? .17 : (p.boardWeight??0)*.15;
    return {depth:p.y+emphasis,p};
  });
  for(const right of [false,true]) items.push({depth:.5,right});
  items.sort((a,b)=>a.depth-b.depth);
  for (const item of items) {
    if (!item.p) { basket(c,item.right,item.right===((side===0)!==switchedEnds)?pull:0,event?.clock===0 && progress>=1,depth); continue; }
    const p=item.p,[x,y]=floorPoint(worldX(p.x),p.y);
    const athlete=match?.sides?.[p.side]?.find(v=>v.id===p.id);
    const stature=Math.max(.94,Math.min(1.09,1+((athlete?.height||198)-198)*.0038));
    const size=sizeOf(p,stature);
    const seed=athlete?.identityId ?? p.id;
    const finish=p.move==="wind" || p.move==="hammer" ? "dunk" : "shoot";
    const celebrate=!reduced && options.effects!=="off" && reaction?.big && reaction.points && reaction.side===p.side &&
      p.role!=="shooter" && frame.phase==="finish" && !carrier(p);
    const motion=celebrate?"celebrate":p.pose==="rebound" ? "rebound" : p.shooting ? finish :
      p.role==="passer" && frame.phase==="pass" ? "pass" :
      event?.type!=="block" && p.role==="rebounder" && frame.phase==="rebound" ? "rebound" :
      p.pose ?? (p.side!==side ? "defend" : "idle");
    const lift=reduced?0:p.lift??0;
    ellipse(c,x+2,y,7-Math.min(2,Math.round(lift/5)),2,"#ac845f");
    if (carrier(p) || p===secured) {
      ellipse(c,x,y+1,10,3,"#443128",true);
      ellipse(c,x,y+1,9,3,"#ffdf6d",true);
    } else if(p.pose==="contest" || p.pose==="boxOut" || (showRoutes && p.responding)){
      line(c,x-7,y+2,x+7,y+2,"#204156",3);
      line(c,x-6,y+2,x+6,y+2,"#b2fff2",1);
    } else if(p.pose==="screen"){
      line(c,x-8,y+1,x-5,y+3,"#28443e",4);
      line(c,x+5,y+3,x+8,y+1,"#28443e",4);
      line(c,x-8,y+1,x-5,y+3,showRoutes?"#ffdf68":"#d4eddf",2);
      line(c,x+5,y+3,x+8,y+1,showRoutes?"#ffdf68":"#d4eddf",2);
    }
    const move=p.move;
    const id=p.side+":"+p.id;
    const prior=lastStep?.feet.get(id);
    const distance=prior?Math.hypot((p.x-prior.x)*800,(p.y-prior.y)*365):0;
    const stride={creator:44,shooter:49,slasher:48,power:54,pivot:56}[p.gait]??50;
    const delta=prior?pose-lastStep.pose:0;
    const speed=delta>0?smooth(distance/delta/500):prior?.running??0;
    const running=prior?prior.running+(speed-prior.running)*(1-Math.exp(-delta*78)):0;
    // Cap cadence on compressed outlets so feet stay readable at 30 fps.
    const seconds=Math.min(.1,elapsed/1000);
    const cycle=((prior?.cycle??(hash(seed)%100)*.01)+Math.min(distance/stride,seconds*3.25))%1;
    step.feet.set(id,{x:p.x,y:p.y,cycle,running});
    const held=carrier(p);
    const body={...p,t:pose,running,cycle,carrier:held,free:free && p.role==="shooter",
      hand:held?(frame.handOffset??1)*(p.side===0?1:-1):1,
      dribble:unit((frame.ball.z-.025)/.05)};
    // Blend the two-handed catch into the outlet, even when the next
    // play is a putback by the same player. Never advance the ball twice.
    const leaving=outlet && p.side===outlet.reboundSide && p.id===outlet.rebounderId;
    if(leaving){
      body.outlet=true;
      body.secure=1-smooth(pose/.09);
      body.land=body.secure*.8;
    }
    const facing=facingOf(p);
    const anchor=sprite(c,x,y-lift,seed,colors[p.side],0,size,motion,facing,athlete?.year,move,p.release,body);
    if(held && !leaving && anchor && ['advance','set'].includes(frame.phase))attached=anchor;
    if(p.boardWinner && p.boardWeight && anchor){
      // Finish exactly at the recorded possession boundary for the outlet.
      const handoff=smooth(((p.secure??0)-.74)/.26);
      attached=[anchor[0],anchor[1],p.boardWeight*(1-handoff)];
    }
    if(grip && p.id===grip.id && p.side===grip.side && anchor){
      if(!grip.airborne){
        if(!attached || grip.weight===1)attached=[anchor[0],anchor[1],grip.weight];
      }else{
        // Do not pull the airborne ball back to a descending wrist. Freeze
        // the exact release delta, then ease it out before the rim or block.
        if(camera.launch?.event!==event || camera.launch.at!==grip.at){
          camera.launch={event,at:grip.at,frame:courtFrame(event,grip.at,
            previous?.quarter===event.quarter?previous:undefined,match.sides)};
        }
        const launch=camera.launch.frame;
        const q=launch.players.find(v=>v.side===p.side && v.id===p.id);
        if(q){
          const [sx,sy]=floorPoint(worldX(q.x),q.y);
          const [ax,ay]=athleteBall(sx,sy-(reduced?0:q.lift),seed,sizeOf(q,stature),"shoot",facing,
            {...q,t:grip.at,free,running:0,cycle:0,hand:1,dribble:1});
          const [fx,fy]=floorPoint(worldX(launch.ball.x),launch.ball.y);
          releaseOffset=[(ax-fx-launch.handOffset*(switchedEnds?-9:9))*grip.weight,
            (ay-fy+launch.ball.z*200)*grip.weight];
        }
      }
    }
  }
  let [bx,by]=ballPoint;
  by-=frame.ball.z*200;
  if(releaseOffset){
    bx+=releaseOffset[0];by+=releaseOffset[1];
  }else if(attached){
    const [ax,ay,mix=1]=attached;
    bx+=(ax-bx)*mix;by+=(ay-by)*mix;
  }
  // Label the ball carrier, then the finisher. Feet stay clear of the arc.
  if(!wide && !overview && event && options.playerName && options.names!=='none'){
    const placed=[];
    const stop=event.type==="block" && pose>=.81 && pose<1 && event.defenderId;
    const principal=secured??frame.holder??(stop?{id:stop,side:1-side}:{id:event.playerId,side});
    // Keep names away from the ball, rim and foreground faces. The main
    // label may switch above the player in a crowd, then stay on that side.
    const obstacles=[[bx,by,7,7],[rimX,floorPoint(.5,.5)[1]-32,12,10]];
    for(const q of frame.players){
      const [x,y]=floorPoint(worldX(q.x),q.y);
      const scale=sizeOf(q,1);
      obstacles.push([x,y-(reduced?0:q.lift??0)-19*scale,9*scale,16*scale]);
    }
    const key=p=>p.id===principal.id&&p.side===principal.side;
    const ordered=options.names==='all'?[...frame.players].sort((a,b)=>Number(key(b))-Number(key(a))):frame.players.filter(key);
    const font=Math.max(8,Math.min(13,Math.round(12*width/canvas.clientWidth/zoom)));
    c.save();c.font='bold '+font+'px Galmuri, sans-serif';c.textAlign='center';c.textBaseline='middle';
    for(const p of ordered){
      const player=match.sides?.[p.side]?.find(q=>q.id===p.id);
      if(!player?.name)continue;
      const [px,py]=floorPoint(worldX(p.x),p.y);
      if(px<offset||px>offset+shotWidth)continue;
      const word=options.playerName(player.name);
      const w=Math.min(shotWidth*.33,Math.ceil(c.measureText(word).width)+7),hh=font+4;
      const confine=x=>Math.round(Math.max(offset+w/2,Math.min(offset+shotWidth-w/2,x)));
      let x=confine(px);
      const below=Math.round(py+5);
      const above=Math.round(py-(reduced?0:p.lift??0)-sizeOf(p,1)*39-hh-4);
      const clear=y=>y>=top+1 && y+hh<top+shotHeight &&
        !obstacles.some(([ox,oy,r,h])=>Math.abs(ox-x)<r+w/2 && Math.abs(oy-y-hh/2)<h+hh/2) &&
        !placed.some(a=>Math.abs(a.x-x)<(a.w+w)/2 && Math.abs(a.y-y)<hh);
      const preferTop=key(p)&&camera.nameAbove===p.id&&camera.nameEvent===event;
      let y=(preferTop?[above,below]:[below,above]).find(clear);
      if(y==null){
        if(!key(p))continue;
        // A label in the grandstand looks like a different player. Shift
        // locally within the nameplate width, or let the ring carry the read.
        const gap=Math.max(0,w/2-4);
        for(const sign of [px<offset+shotWidth/2?1:-1,px<offset+shotWidth/2?-1:1]){
          x=confine(px+sign*gap);
          y=(preferTop?[above,below]:[below,above]).find(clear);
          if(y!=null)break;
        }
        if(y==null)continue;
      }
      if(key(p)){
        camera.nameEvent=event;
        camera.nameAbove=y===above?p.id:null;
      }
      placed.push({x,y,w});
      if(y===above){
        const tip=Math.round(Math.max(x-w/2+3,Math.min(x+w/2-3,px)));
        poly(c,[[tip-3,y+hh-1],[tip+3,y+hh-1],[tip,y+hh+2]],key(p)?'#ffe39d':'#0b2432');
      }
      box(c,x-w/2,y,w,hh,'#0b2432ec');
      c.fillStyle=key(p)?'#ffe39d':'#e3f8f5';
      c.fillText(word,x,y+hh/2,w-4);
    }
    c.restore();
  }
  const owner=frame.holder && frame.players.find(p=>p.id===frame.holder.id && p.side===frame.holder.side);
  if(owner && !(owner.shooting && owner.release>.12)){
    const [x,feet]=floorPoint(worldX(owner.x),owner.y);
    const y=feet-(reduced?0:owner.lift??0)-36*1.17*(.84+owner.y*.27)*Math.sqrt(broadcastZoom/baseLens);
    poly(c,[[x-4,y-4],[x+4,y-4],[x,y+2]],"#413125");
    poly(c,[[x-2,y-3],[x+2,y-3],[x,y]],"#ffe77d");
  }
  // Only leave a trace behind an airborne ball. Samples use court coordinates
  // so the trace follows the camera during a long pass.
  if(live && options.effects!=="off" && !reduced && ["pass","inboundPass","shot","freeThrow"].includes(frame.phase)){
    const trace = camera.flight;
    const sameFlight = trace && trace.event===event && trace.phase===frame.phase &&
      progress>=trace.progress && time-trace.time<160 && Math.hypot(bx-trace.x,by-trace.y)<34;
    if(sameFlight && Math.hypot(bx-trace.x,by-trace.y)>2){
      line(c,trace.x,trace.y,bx,by,"#d69561",2);
      line(c,(bx+trace.x)/2,(by+trace.y)/2,bx,by,"#ffe8ab",2);
    }
    camera.flight={event,phase:frame.phase,progress,time,x:bx,y:by};
  }else camera.flight=null;
  // Rim pulse starts at the recorded make, including the correct and-one
  // subphase. Keep the ball and the net visible through the center.
  if(options.effects!=="off" && reaction?.big && pull>0 && frame.impact!=="dunk"){
    const rimY=floorPoint(worldX(side?.047:.953),.5)[1]-32;
    for(const d of [-1,1]){
      for(const dy of [-1,0,1]){
        const start=10+pull*4,end=start+3+5*pull;
        line(c,rimX+d*start,rimY+dy*start*.72,rimX+d*end,rimY+dy*end*.72,"#49292a",4);
        line(c,rimX+d*start,rimY+dy*start*.72,rimX+d*end,rimY+dy*end*.72,dy?"#ffd357":"#fffad0",2);
      }
    }
  }
  if(options.effects!=="off" && frame.impact && (frame.impact!=="block" || pose<.854)){
    const color=frame.impact==="block" || frame.impact==="steal" ? "#bafff8" : "#ffed9a";
    const dunk=frame.impact==="dunk",board=frame.impact==="board";
    // Short lateral sparks keep the hand and the net legible.
    const reach=dunk ? 15 : 10;
    const gap=dunk ? 10 : 6, spread=dunk || board ? .36 : .78;
    for(const dx of [-1,1]){
      for(const dy of [-1,1]){
        if(board && (dy>0 || (secured?.secure??0)>.45))continue;
        line(c,bx+dx*gap,by+dy*gap*spread,bx+dx*reach,by+dy*reach*spread,"#412e2a",2);
        line(c,bx+dx*gap,by+dy*gap*spread,bx+dx*reach,by+dy*reach*spread,color,1);
      }
    }
  }
  // Keep the dribble and outlet legible against jerseys in traffic.
  if(live && (owner || frame.phase==="pass"))ellipse(c,bx,by,5,5,"#fff1b8");
  ellipse(c,bx,by,4,4,"#532e26");
  ellipse(c,bx,by-1,3,2,"#ff9a46");
  // Spin around the visible centre, independent of frame rate or pause.
  const spinning=!reduced && live && (frame.phase==="shot" || frame.phase==="pass" || owner?.crossover>0);
  const angle=spinning ? .64+((side===0)!==switchedEnds?-1:1)*pose*32 : .64;
  const dx=Math.cos(angle)*2.5,dy=Math.sin(angle)*2.5;
  line(c,bx-dx,by-.5-dy,bx+dx,by-.5+dy,"#a54e2d");
  box(c,bx-2,by-2,2,1,"#ffce75");
  c.restore();
}
export function portrait(canvas, seed, jersey, year) {
  canvas.width = 42;
  canvas.height = 38;
  const c = canvas.getContext("2d");
  sprite(c, 20, 38, seed, jersey, 0, 1.2,"idle",1,year);
}
export function badge(canvas, kind) {
  canvas.width = 32;
  canvas.height = 32;
  const c = canvas.getContext("2d"),
    outline = "#253b30";
  if (kind === "career") {
    box(c, 5, 5, 22, 25, outline);
    box(c, 7, 7, 18, 21, "#c88f58");
    box(c, 8, 8, 16, 19, "#f0d9a8");
    box(c, 11, 3, 10, 5, outline);
    box(c, 13, 4, 6, 2, "#adc1aa");
    for (const [x, y] of [
      [10, 12],
      [18, 19],
    ]) {
      line(c, x, y, x + 3, y + 3, "#945e38");
      line(c, x + 3, y, x, y + 3, "#945e38");
    }
    box(c, 17, 11, 4, 4, "#39826a");
    box(c, 18, 12, 2, 2, "#f0d9a8");
    line(c, 10, 24, 14, 21, outline);
    line(c, 14, 21, 14, 17, outline);
  } else {
    box(c, 3, 7, 26, 3, outline);
    box(c, 3, 10, 3, 6, outline);
    box(c, 26, 10, 3, 6, outline);
    box(c, 5, 15, 6, 3, outline);
    box(c, 21, 15, 6, 3, outline);
    box(c, 8, 5, 16, 12, outline);
    box(c, 10, 6, 12, 11, "#e6a449");
    box(c, 11, 7, 3, 9, "#ffe5a0");
    box(c, 10, 17, 12, 3, outline);
    box(c, 12, 17, 8, 3, "#b67c38");
    box(c, 14, 20, 4, 5, outline);
    box(c, 10, 25, 12, 3, outline);
    box(c, 8, 28, 16, 2, outline);
  }
}
// A molded thumb turn with a raised diagonal ridge on an ivory disk.
function drawDial(c) {
  ellipse(c, 12, 12, 11, 11, "#203b40");
  ellipse(c, 12, 12, 9, 9, "#bd9656");
  ellipse(c, 12, 12, 8, 8, "#ebe0bd");
  for (let row = 0; row < 14; row++) {
    const x = 14 - Math.floor(row * 0.6);
    box(c, x, 5 + row, 5, 1, "#927d60");
    box(c, x, 4 + row, 4, 1, "#cfbe99");
    box(c, x, 4 + row, 2, 1, "#fff5d4");
  }
}

export function capsuleDial(canvas) {
  canvas.width = canvas.height = 25;
  drawDial(canvas.getContext("2d"));
}

export function capsuleMachine(canvas, open = false, animatedLever = false) {
  canvas.width = 64;
  canvas.height = 78;
  const c = canvas.getContext("2d");
  const ink = "#253c3b";
  ellipse(c, 32, 25, 24, 23, ink);
  ellipse(c, 32, 25, 23, 22, "#bb622f");
  for (let y = -20; y <= 20; y += 2) {
    const edge = Math.round(22 * Math.sqrt(1 - (y / 22) ** 2));
    for (const side of [-1, 1]) {
      box(c, 32 + side * edge, 25 + y, 1, 1, "#f6ad59");
    }
  }
  ellipse(c, 32, 25, 19, 21, ink);
  ellipse(c, 32, 25, 18, 20, "#91b5a8");
  for (const [x,y,color] of [
    [17,24,"#c58359"], [26,20,"#6888a5"], [36,21,"#b86968"],
    [46,24,"#d39a54"], [20,32,"#588a79"], [31,29,"#ba8955"],
    [42,32,"#7189a2"], [27,39,"#a76e78"], [36,38,"#dfaa59"],
  ]) {
    ellipse(c,x,y,5,5,ink);
    ellipse(c,x,y,4,4,color);
    box(c,x-2,y-3,3,3,"#efd0a0");
    box(c,x-4,y+1,9,1,"#e6d8ae");
  }
  box(c, 16, 17, 2, 7, "#e6eed7");
  box(c, 22, 2, 21, 3, ink);
  box(c, 26, 1, 13, 2, "#e6ab6b");
  box(c, 17, 45, 31, 30, ink);
  box(c, 19, 47, 27, 26, "#ca500f");
  box(c, 20, 49, 2, 23, "#f4873a");
  box(c, 43, 49, 3, 23, "#92390f");
  box(c, 19, 47, 27, 2, "#c7bca8");
  box(c, 19, 73, 27, 1, "#c7bca8");
  box(c, 20, 52, 5, 2, ink);
  if (!animatedLever) {
    c.save();
    c.translate(24, 48);
    c.scale(0.68, 0.68);
    drawDial(c);
    c.restore();
  }
  box(c, 24, 64, 17, 8, "#918975");
  box(c, 26, 65, 13, 6, ink);
  if (open) {
    ellipse(c, 32, 69, 4, 3, "#e6a35c");
    box(c, 29, 69, 7, 1, "#eee4bd");
  }
  box(c, 24, 71, 17, 2, "#c28457");
}
