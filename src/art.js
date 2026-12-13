import { courtFrame, reducedCourtProgress } from "./choreography.js";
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
function jerseyNumber(c, number) {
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
            "#fff1c8",
          );
    });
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
) {
  const a = appearance(seed),
    skin = a.skin,
    dark = "#25332e",
    hair = a.hairColor;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(
    facing * scale * (0.9 + a.build * 0.04),
    scale * (0.91 + a.height * 0.03) * (motion === "defend" ? 0.94 : 1),
  );
  const wide = a.build % 3,
    high = a.height % 2,
    step = pose % 2;
  box(c, -5, -3, 11, 3, "#936849");
  box(c, -4, -9, 3, 8 - step, skin);
  box(c, 2, -9, 3, 7 + step, skin);
  if (a.leg > 2) box(c, -4, -8, 3, 2 + (a.leg % 3), gearColors[a.leg % 5]);
  box(c, -5, -2 - step, 4, 2, gearColors[a.shoe % 5]);
  box(c, 2, -3 + step, 4 + (a.shoe % 2), 2, gearColors[a.shoe % 5]);
  box(c, -4, -12, 9, 5, dark);
  box(c, -4, -8, 3, 1, "#f1dfb0");
  box(c, 2, -8, 3, 1, "#f1dfb0");
  box(c, -4, -19 - high, 8 + wide, 9 + high, jersey);
  box(c, -3, -20 - high, 6, 2, skin);
  if (["shoot", "block", "rebound", "celebrate", "dunk"].includes(motion)) {
    line(c, -4, -18 - high, -7, -21 - high, skin, 2);
    line(c, -7, -21 - high, -6, -25 - high, skin, 2);
    line(c, 4 + wide, -18 - high, 7, -23 - high, skin, 2);
    line(c, 7, -23 - high, motion === "dunk" ? 10 : 7, -28 - high, skin, 2);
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
  jerseyNumber(c, a.number);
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
  c.restore();
}
const arenaWidth = 944;
const viewWidth = 480;
const viewHeight = 220;
// Keep game controls in place while filling the existing canvas with a closer shot.
const broadcastZoom = 1.2;

const shotHeight = viewHeight / broadcastZoom;
const cameraStates = new WeakMap();
const standColors = ["#40576b", "#995d5a", "#b38156", "#688792", "#5b716b", "#a6a2a0", "#686780", "#804f5c"];
const floorInk = "#fff1c9";
let backdrop;
const spectators = [];

function project(x, y) {
  return [arenaWidth / 2 + (x - .5) * (726 + y * 124), 80 + y * 132];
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
function background() {
  if (backdrop) return backdrop;
  backdrop = document.createElement("canvas");
  backdrop.width = arenaWidth;
  backdrop.height = viewHeight;
  const c = backdrop.getContext("2d"), rand = rng(112);
  stands(c, rand);
  box(c, 0, 79, arenaWidth, 147, "#355e5b");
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
    poly(c, lane.map(([x,y])=>project(mirror(x),y)), "#bb7659");
    for (let i=0;i<3;i++) courtLine(c,mirror(lane[i][0]),lane[i][1],mirror(lane[i+1][0]),lane[i+1][1]);
    const arc=(cx,rx,ry,from,to)=>courtArc(c,mirror(cx),.5,side ? -rx : rx,ry,from,to);
    arc(.2,.063,.119,-Math.PI/2,Math.PI/2);
    arc(.05,.042,.08,-Math.PI/2,Math.PI/2);
    arc(.05,.251,.44,-Math.PI/2,Math.PI/2);
    for(const y of [.06,.94]) courtLine(c,mirror(0),y,mirror(.05),y);
  }
  courtLine(c,.5,0,.5,1);
  courtArc(c,.5,.5,.062,.12,0,Math.PI*2);
  for(let i=0;i<4;i++) line(c,...edges[i],...edges[(i+1)%4],floorInk,2);
  c.restore();
  box(c, 0, 215, arenaWidth, 2, "#254247");
  return backdrop;
}
function basket(c, right) {
  const d = right ? 1 : -1;
  const [x,y]=project(right ? .953 : .047,.5);
  const rim=y-32;
  line(c,x+d*38,y+4,x+d*36,rim-13,"#293f47",4);
  line(c,x+d*36,rim-13,x+d*9,rim-7,"#657782",3);
  box(c,x+d*36-4,y-15,9,20,"#284e52");
  const bx=x+d*7;
  const panel=[[bx-4,rim-17],[bx+4,rim-23],[bx+4,rim-6],[bx-4,rim]];
  poly(c,panel,"#bed4d2");
  for(let i=0;i<4;i++) line(c,...panel[i],...panel[(i+1)%4],"#eff2db");
  line(c,x-4,rim+1,x-2,rim+6,"#fff4d4");
  line(c,x+4,rim+1,x+2,rim+6,"#fff4d4");
  box(c,x-2,rim+6,5,1,"#eee2bc");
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
function drawTimeout(c,width,match,frame,endsFlipped,progress,reduced){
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
  c.drawImage(background(),offset,top,shot,viewHeight/zoom,0,0,width,viewHeight);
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
    sprite(c,x,y,seed,p.side?"#af4241":"#177769",walking && p.moving?Math.floor(t*16)%3:0,.96+p.y*.23,"idle",p.facing);
  }
  c.restore();
}

export function arena(canvas, match = null, progress = 1, options = {}) {
  const live = canvas.dataset?.arena === "match" || !!options.sideline;
  const width = live && canvas.clientHeight ? Math.max(1, Math.min(
    Math.round(arenaWidth * broadcastZoom), Math.round(viewHeight * canvas.clientWidth / canvas.clientHeight)
  )) : viewWidth;
  const shotWidth = width / broadcastZoom;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== viewHeight) canvas.height = viewHeight;
  const c = canvas.getContext("2d");
  c.imageSmoothingEnabled = false;
  const event = match?.last;
  const reduced = options.reducedMotion ?? globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const previous = match?.events?.at(-2);
  // A few still poses keep the ball and the clock in sync with reduced motion.
  const pose = reduced ? reducedCourtProgress(event,progress) : progress;
  const frame = event ? courtFrame(event, pose,
    previous?.quarter === event.quarter ? previous : undefined) : demoFrame;
  const side = event?.side === 1 ? 1 : 0;
  const switchedEnds = (event?.quarter ?? match?.quarter) >= 3;
  if(options.sideline?.kind==="timeout"){
    drawTimeout(c,width,match,frame,switchedEnds,options.sideline.progress,reduced);
    return;
  }
  const worldX = x => switchedEnds ? 1 - x : x;
  const ballPoint = project(worldX(frame.ball.x),frame.ball.y);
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
  const halfCenter = project(worldX(attackingHalf), .5)[0];
  const focus = Math.max(ballPoint[0]-112, Math.min(ballPoint[0]+112, halfCenter*.65 + ballPoint[0]*.35));
  const target = Math.max(0, Math.min(arenaWidth-shotWidth, focus - shotWidth/2));
  const time = options.time ?? performance.now();
  let camera = options.camera ?? cameraStates.get(canvas);
  if (!camera) { camera={}; cameraStates.set(canvas,camera); }
  const elapsed = Math.max(0, time - (camera.time ?? time));
  camera.x = reduced || !Number.isFinite(camera.x) ? target :
    camera.x + (target-camera.x)*(1-Math.exp(-elapsed/165));
  camera.time = time;
  // Let the camera lag behind play without losing the ball during a fast outlet.
  camera.x = Math.max(ballPoint[0]-shotWidth+20, Math.min(ballPoint[0]-20,camera.x));
  const offset = Math.round(camera.x);
  const ballHeight = ballPoint[1]-frame.ball.z*200;
  const top = Math.round(Math.max(0,Math.min(viewHeight-shotHeight,ballHeight-10)));
  c.drawImage(background(),offset,top,shotWidth,shotHeight,0,0,width,viewHeight);
  c.save();
  c.scale(broadcastZoom,broadcastZoom);
  c.translate(-offset,-top);
  for (const fan of spectators) {
    if (fan.x + 6 < offset || fan.x > offset + shotWidth) continue;
    const wave = (time / 1000 + fan.x * .014 + fan.y * .07) % 2.6;
    const lift = !reduced && wave < .55 ? 1 : 0;
    fanSprite(c,fan.x,fan.y-lift,fan.shirt,fan.face);
  }
  if(options.sideline?.kind==="instruction" && options.sideline.progress<1){
    const t=unit(options.sideline.progress);
    const reveal=reduced?1:Math.min(smooth(t/.2),smooth((1-t)/.22));
    const [ ,y]=project(0,.015);
    // Cut to the visible coach's box within this half-court broadcast frame.
    const edge=offset+shotWidth*.19;
    c.save();c.globalAlpha=reveal;
    sidelineCoach(c,edge,y-5+5*reveal,1,reduced?1:smooth((t-.08)/.22),reduced?0:Math.floor(t*12));
    c.restore();
  }
  const items = frame.players.map(p=>({depth:p.y,p}));
  for(const right of [false,true]) items.push({depth:.5,right});
  items.sort((a,b)=>a.depth-b.depth);
  for (const item of items) {
    if (!item.p) { basket(c,item.right); continue; }
    const p=item.p,[x,y]=project(worldX(p.x),p.y),size=1.17*(.84 + p.y*.27);
    const seed=match?.sides?.[p.side]?.find(v=>v.id===p.id)?.identityId ?? p.id;
    const action=p.role==="shooter" && ["shot","freeThrow"].includes(frame.phase);
    const motion=action ? event?.shotType==="dunk" ? "dunk" : "shoot" :
      p.role==="passer" && frame.phase==="pass" ? "pass" :
      p.role==="rebounder" && frame.phase==="rebound" ? "rebound" :
      p.pose ?? (p.side!==side ? "defend" : "idle");
    ellipse(c,x+2,y,7,2,"#ac845f");
    if (frame.holder?.id===p.id && frame.holder.side===p.side) {
      ellipse(c,x,y+1,8,2,"#ffe3a2",true);
    } else if(p.pose==="screen"){
      line(c,x-8,y+1,x-5,y+3,"#28443e",4);
      line(c,x+5,y+3,x+8,y+1,"#28443e",4);
      line(c,x-8,y+1,x-5,y+3,"#d4eddf",2);
      line(c,x+5,y+3,x+8,y+1,"#d4eddf",2);
    }
    const lift=action && !reduced && frame.phase==="shot" ? Math.sin(progress*Math.PI)*5 : 0;
    sprite(c,x,y-lift,seed,p.side===0?"#177769":"#af4241",
      !reduced && event && motion!=="screen" ? Math.floor(progress*(motion==="sprint"?21:8))%3 : 0,size,motion,(p.side===0?1:-1)*(switchedEnds?-1:1));
  }
  const owner=frame.holder && frame.players.find(p=>p.id===frame.holder.id && p.side===frame.holder.side);
  if(owner){
    const [x,feet]=project(worldX(owner.x),owner.y);
    const y=feet-34*1.17*(.84+owner.y*.27);
    poly(c,[[x-4,y-4],[x+4,y-4],[x,y+2]],"#413125");
    poly(c,[[x-2,y-3],[x+2,y-3],[x,y]],"#ffe77d");
  }
  const [bx,ground]=ballPoint, by=ground-frame.ball.z*200;
  // Only leave a trace behind an airborne ball. Samples use court coordinates
  // so the trace follows the camera during a long pass.
  if(live && !reduced && ["pass","inboundPass","shot","freeThrow"].includes(frame.phase)){
    const trace = camera.flight;
    const sameFlight = trace && trace.event===event && trace.phase===frame.phase &&
      progress>=trace.progress && time-trace.time<160 && Math.hypot(bx-trace.x,by-trace.y)<34;
    if(sameFlight && Math.hypot(bx-trace.x,by-trace.y)>2){
      line(c,trace.x,trace.y,bx,by,"#d69561",2);
      line(c,(bx+trace.x)/2,(by+trace.y)/2,bx,by,"#ffe8ab",2);
    }
    camera.flight={event,phase:frame.phase,progress,time,x:bx,y:by};
  }else camera.flight=null;
  ellipse(c,bx,by,4,4,"#532e26");
  ellipse(c,bx,by-1,3,2,"#ff9a46");
  line(c,bx-2,by-2,bx+2,by+1,"#a54e2d");
  box(c,bx-2,by-2,2,1,"#ffce75");
  c.restore();
}
export function portrait(canvas, seed, jersey) {
  canvas.width = 42;
  canvas.height = 38;
  const c = canvas.getContext("2d");
  sprite(c, 20, 38, seed, jersey, 0, 1.2);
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
