const dir = process.argv[2] || "..";
const { createGame, command } = await import(dir + "/src/game.js");
const { openingClass } = await import(dir + "/src/opening-class.js");
const { teams } = await import(dir + "/src/data.js");
for (const mode of ["career", "legendary"]) {
  const d = {},
    o = {},
    acts = {},
    q = [0, 0, 0, 0],
    n = [0, 0, 0, 0];
  let wins = 0,
    games = 0,
    runs = 0,
    last,
    margin = 0;
  for (let i = 0; i < 12; i++) {
    let s = createGame(mode, teams[i * 2], 71400 + i);
    if (mode === "career")
      while (s.roster.length < 12)
        s = openingClass(
          command(s, "draw", {
            machine: "general",
            count: Math.min(10, 12 - s.roster.length),
          }),
        ).next;
    last = null;
    while (s.phase === "regular") {
      s = command(s, "startMatch");
      const { defense, offense } = s.aiTactics;
      d[defense] = (d[defense] || 0) + 1;
      o[offense] = (o[offense] || 0) + 1;
      if (defense === last) runs++;
      last = defense;
      s = command(s, "skip");
      games++;
      let m = s.lastMatch;
      wins += +(m.score[0] > m.score[1]);
      margin += m.score[0] - m.score[1];
      for (const e of m.events)
        if (e.side === 0 && e.court?.defense && e.quarter <= 4) {
          let k = e.court.defense;
          acts[k] = (acts[k] || 0) + 1;
          n[e.quarter - 1]++;
          q[e.quarter - 1] += +(k === "Switch Defense");
        }
      if (s.reward)
        s = command(s, "reward", {
          choice: s.reward.offers.find((k) => !k.endsWith("Draw")),
        });
      if (s.event) s = command(s, "event", { choice: "pass" });
    }
  }
  console.log(
    JSON.stringify({
      mode,
      wins,
      games,
      margin,
      d,
      o,
      acts,
      runs,
      sw: q.map((x, i) => Math.round((x * 1000) / n[i]) / 10),
    }),
  );
}
