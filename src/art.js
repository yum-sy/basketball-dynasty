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
function hoop(c, x, y, scale) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  poly(
    c,
    [
      [0, 0],
      [4, 0],
      [6, 60],
      [3, 60],
    ],
    "#33463c",
  );
  box(c, -1, 0, 3, 60, "#81958a");
  box(c, -20, -16, 40, 25, "#3f514b");
  box(c, -18, -14, 36, 21, "#cdd6c0");
  box(c, -16, -12, 32, 17, "#a8c1b5");
  box(c, -6, -4, 12, 9, "#e7ead1");
  box(c, -4, -2, 8, 5, "#9bb1a5");
  line(c, -7, 6, -4, 15, "#eed7ad");
  line(c, 7, 6, 4, 15, "#eed7ad");
  line(c, -3, 7, 1, 14, "#f8e5bb");
  line(c, 3, 7, -1, 14, "#eed7ad");
  box(c, -8, 5, 17, 2, "#bb532e");
  box(c, -7, 7, 15, 1, "#823f2b");
  c.restore();
}
let backdrop;
function background() {
  if (backdrop) return backdrop;
  backdrop = document.createElement("canvas");
  backdrop.width = 480;
  backdrop.height = 220;
  const c = backdrop.getContext("2d");
  const rand = rng(107);
  const bands = [
    "#456e75",
    "#5c8287",
    "#779997",
    "#94aca1",
    "#b6b79d",
    "#d2bea0",
    "#edc598",
  ];
  bands.forEach((col, i) => box(c, 0, i * 14, 480, 15, col));
  ellipse(c, 392, 42, 22, 22, "#edc69a");
  ellipse(c, 392, 42, 17, 17, "#ffdab0");
  for (let i = 0; i < 14; i++) {
    const x = rand() * 480,
      y = rand() * 57;
    box(c, x, y, 10 + rand() * 32, 2, "#b9bcab");
    box(c, x + 3, y - 2, 4 + rand() * 17, 2, "#9eaca3");
  }
  for (const [base, col, max] of [
    [99, "#859992", 54],
    [112, "#697e77", 64],
    [127, "#435e58", 55],
  ]) {
    for (let x = -8; x < 485;) {
      const w = 8 + Math.floor(rand() * 20),
        h = 5 + Math.floor(rand() * max);
      box(c, x, base - h, w, h, col);
      if (rand() > 0.58) {
        box(c, x + 2, base - h - 3, w - 4, 4, col);
        line(c, x + w / 2, base - h - 9, x + w / 2, base - h, col);
      }
      for (let wy = base - h + 5; wy < base - 1; wy += 6)
        for (let wx = x + 3; wx < x + w - 2; wx += 5)
          if (rand() > 0.73) box(c, wx, wy, 2, 2, "#b9ab80");
      x += w + Math.floor(rand() * 4);
    }
  }
  box(c, 0, 117, 480, 14, "#3f5b50");
  for (let x = -30; x < 510; x += 8) {
    line(c, x, 101, x + 19, 126, "#759084");
    line(c, x + 19, 101, x, 126, "#759084");
  }
  for (let x = 0; x < 480; x += 54) box(c, x, 98, 2, 30, "#364e45");
  box(c, 0, 101, 480, 2, "#3b5149");
  box(c, 0, 126, 480, 3, "#344a41");
  box(c, 0, 129, 480, 91, "#cc8c63");
  for (let i = 0; i < 690; i++)
    box(
      c,
      rand() * 480,
      130 + rand() * 90,
      1 + rand() * 3,
      1,
      rand() > 0.48 ? "#d89b70" : "#bf815d",
    );
  poly(
    c,
    [
      [51, 133],
      [428, 133],
      [505, 211],
      [-27, 211],
    ],
    "#d69b6e",
  );
  for (let y = 135; y < 212; y += 7) line(c, -15, y, 494, y, "#d4996e");
  const white = "#f7daad";
  line(c, 51, 133, 428, 133, white, 2);
  line(c, 51, 133, -27, 211, white, 2);
  line(c, 428, 133, 505, 211, white, 2);
  line(c, -27, 211, 505, 211, white, 2);
  line(c, 239, 133, 239, 211, white, 2);
  ellipse(c, 239, 166, 29, 12, white, true);
  poly(
    c,
    [
      [24, 156],
      [96, 156],
      [82, 177],
      [2, 177],
    ],
    "#b47254",
  );
  poly(
    c,
    [
      [455, 156],
      [383, 156],
      [397, 177],
      [479, 177],
    ],
    "#b47254",
  );
  line(c, 24, 156, 96, 156, white);
  line(c, 96, 156, 82, 177, white);
  line(c, 82, 177, 2, 177, white);
  line(c, 455, 156, 383, 156, white);
  line(c, 383, 156, 397, 177, white);
  line(c, 397, 177, 479, 177, white);
  ellipse(c, 90, 166, 14, 10, white, true);
  ellipse(c, 390, 166, 14, 10, white, true);
  for (const side of [0, 1])
    for (let i = 0; i < 100; i++) {
      const t = -1.27 + (i * 2.54) / 99;
      const x = 15 + 125 * Math.cos(t),
        y = 169 + 38 * Math.sin(t);
      box(c, side ? 479 - x : x, y, 2, 1, white);
    }
  return backdrop;
}
export function arena(canvas, match = null, progress = 1) {
  if (canvas.width !== 480) canvas.width = 480;
  if (canvas.height !== 220) canvas.height = 220;
  const c = canvas.getContext("2d");
  c.imageSmoothingEnabled = false;
  c.drawImage(background(), 0, 0);
  const event = match?.last || {},
    index = match
      ? hash([match.quarter, match.clock, match.score, event.text].join("|"))
      : 83;
  const pos = [
    [110, 152],
    [172, 165],
    [99, 189],
    [206, 142],
    [240, 188],
    [310, 152],
    [365, 178],
    [266, 164],
    [326, 194],
    [385, 146],
  ];
  const moving = rng(index),
    side = event.side ?? match?.ball;
  const locate = (id, which) => {
    const slot = id ? match?.active?.[which]?.indexOf(id) : -1;
    return slot >= 0 ? which * 5 + slot : -1;
  };
  const action = locate(event.playerId, side),
    passer = locate(event.assistId, side),
    defender = locate(event.defenderId, 1 - side),
    board = locate(event.rebounderId, event.reboundSide);
  const right = side === 0,
    rimX = right ? 461 : 17,
    dir = right ? 1 : -1;
  const shot = ["make", "miss", "free", "block", "offReb"].includes(event.type);
  const passEnd = passer >= 0 ? 0.24 : 0,
    releaseEnd = board >= 0 ? 0.68 : 0.85;
  const shootTime = Math.max(
    0,
    Math.min(1, (progress - passEnd) / (releaseEnd - passEnd)),
  );
  const returnTime = Math.max(0, (progress - releaseEnd) / (1 - releaseEnd));
  const spacing = [
    [285, 172],
    [335, 146],
    [354, 194],
    [393, 153],
    [412, 180],
  ];
  const athletes = pos.map(([startX, startY], i) => {
    const attack = side === Math.floor(i / 5);
    let x = startX,
      y = startY;
    if (match) {
      [x, y] = spacing[i % 5];
      if (!attack) {
        x += 11;
        y += 5;
      }
      if (side === 1) x = 480 - x;
      if (i === action) {
        const releaseSpot = {
          threePoint: 318,
          midrange: 375,
          post: 420,
          inside: 428,
          layup: 433,
          dunk: 444,
        }[event.shotType];
        const distance = event.type === "free" ? 389 : releaseSpot;
        if (distance) x = right ? distance : 480 - distance;
        if (["dunk", "layup"].includes(event.shotType))
          x += dir * Math.sin(shootTime * Math.PI) * 7;
      }
      if (i === board && returnTime > 0) x += (rimX - x) * 0.24 * returnTime;
    }
    return {
      x: x + Math.floor(moving() * 15 - 7),
      y: y + Math.floor(moving() * 5 - 2),
      i,
    };
  });
  athletes
    .sort((a, b) => a.y - b.y)
    .forEach(({ x, y, i }) => {
      ellipse(c, x + 3, y, 9, 2, "#ac795c");
      const teamIndex = Math.floor(i / 5),
        id = match?.active?.[teamIndex]?.[i % 5];
      const identity = match?.sides?.[teamIndex]?.find(
        (p) => p.id === id,
      )?.identityId;
      let motion = teamIndex === side ? "idle" : "defend",
        lift = 0;
      if (i === action && shot && progress >= passEnd) {
        motion = event.shotType === "dunk" ? "dunk" : "shoot";
        if (event.type !== "free")
          lift = Math.sin(Math.PI * shootTime) * (motion === "dunk" ? 12 : 5);
        if (event.points > 0 && progress > 0.9) motion = "celebrate";
      } else if (i === passer && progress < passEnd) motion = "pass";
      if (i === board && returnTime > 0) {
        motion = "rebound";
        lift = Math.sin(Math.PI * returnTime) * 6;
      }
      if (i === defender && event.type === "block") {
        motion = "block";
        lift = Math.sin(Math.PI * shootTime) * 7;
      }
      if (i === defender && event.type === "steal") motion = "steal";
      sprite(
        c,
        x,
        y - lift,
        identity ?? 22 + i,
        i < 5 ? "#297967" : "#be5544",
        (i + Math.floor(progress * 4)) % 3,
        1,
        match ? motion : "idle",
        match ? (teamIndex === side ? dir : -dir) : 1,
      );
    });
  const at = (index) => athletes.find((a) => a.i === index);
  const carrier =
    at(action) ??
    at(match ? (match.ball === 0 ? 0 : 5) : index % 10) ??
    athletes[0];
  const hand = (athlete) => ({ x: athlete.x + dir * 6, y: athlete.y - 17 });
  const holder = hand(carrier),
    assistant = at(passer),
    rebounder = at(board),
    guard = at(defender);
  const rim = { x: rimX, y: 119 };
  const arc = (from, to, t, height) => ({
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * height,
  });
  let ball = holder;
  if (assistant && progress < passEnd)
    ball = arc(hand(assistant), holder, progress / passEnd, 5);
  else if (match && shot) {
    const destination =
      event.type === "block" && guard ? { x: guard.x, y: guard.y - 26 } : rim;
    if (progress <= releaseEnd)
      ball = arc(
        holder,
        destination,
        shootTime,
        event.shotType === "dunk" ? 8 : 34,
      );
    else if (rebounder) ball = arc(destination, hand(rebounder), returnTime, 9);
    else
      ball = {
        x: destination.x,
        y: destination.y + (event.points > 0 ? 7 : 1) * returnTime,
      };
  } else if (match && event.type === "steal" && guard)
    ball = arc(holder, hand(guard), progress, 3);
  else if (match)
    ball = { x: holder.x, y: holder.y + Math.sin(Math.PI * progress) * 13 };
  const bx = ball.x,
    by = ball.y;
  hoop(c, 17, 115, 0.85);
  hoop(c, 461, 115, 0.85);
  ellipse(c, bx, by, 3, 3, "#793c2e");
  box(c, bx - 1, by - 2, 3, 3, "#f3944f");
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
export function capsuleMachine(canvas, open = false) {
  canvas.width = 64;
  canvas.height = 78;
  const c = canvas.getContext("2d");
  box(c, 12, 4, 39, 4, "#d48652");
  box(c, 8, 8, 47, 3, "#f1ad73");
  box(c, 10, 11, 43, 30, "#8daea1");
  box(c, 13, 13, 37, 28, "#b6cfc0");
  for (const [x, y, color] of [
    [18, 32, "#527b66"],
    [27, 34, "#e5ab60"],
    [36, 31, "#a65967"],
    [46, 34, "#a98a5b"],
    [22, 24, "#6993a0"],
    [32, 24, "#e6a451"],
    [41, 22, "#7182a3"],
  ]) {
    ellipse(c, x, y, 5, 5, color);
    box(c, x - 4, y, 9, 2, "#efdeb8");
    box(c, x - 3, y - 3, 2, 1, "#fff2d9");
  }
  box(c, 14, 15, 2, 9, "#ecedcc");
  box(c, 18, 13, 8, 1, "#ecedcc");
  box(c, 8, 41, 47, 3, "#eb975d");
  box(c, 10, 44, 43, 26, "#bd6544");
  box(c, 13, 45, 37, 23, "#dc8053");
  box(c, 14, 48, 11, 7, "#38473b");
  box(c, 16, 50, 7, 1, "#f5c28c");
  ellipse(c, 40, 52, 7, 7, "#964d3a");
  ellipse(c, 40, 51, 5, 5, "#c0c4af");
  box(c, 36, 51, 9, 2, "#66786b");
  box(c, 17, 60, 15, 8, "#824737");
  box(c, 19, 62, 11, 6, "#354538");
  box(c, 8, 70, 47, 3, "#eb975d");
  box(c, 11, 73, 6, 2, "#975c42");
  box(c, 47, 73, 6, 2, "#975c42");
  if (open) {
    ellipse(c, 25, 66, 4, 4, "#f1b961");
    box(c, 22, 65, 7, 2, "#ebe9c8");
  }
}
