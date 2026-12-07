// Use the same five counting stats as the box score. The career ledger covers
// appearances for the user's club in this save, including earlier seasons.
const intervals = {pts:1000, reb:500, ast:500, stl:100, blk:100};
const stats = Object.keys(intervals);

export function playerHighlights(state, match, event) {
  const changes = new Map();
  function credit(side, id, field, amount) {
    if (!id || !amount) return;
    const key = side + "/" + id;
    if (!changes.has(key)) changes.set(key,{side,id,gains:{}});
    changes.get(key).gains[field] = amount;
  }
  credit(event.side,event.playerId,"pts",event.points);
  credit(event.side,event.assistId,"ast",1);
  credit(event.reboundSide,event.rebounderId,"reb",1);
  if (event.type === "steal" || event.type === "block")
    credit(1-event.side,event.defenderId,event.type === "steal" ? "stl" : "blk",1);

  const highlights = [];
  for (const {side,id,gains} of changes.values()) {
    const line = match.box[side][id];
    const player = match.sides[side].find(p=>p.id===id);
    const who = {side,playerId:id,name:player.name};
    const now = stats.filter(stat=>line[stat]>=10).length;
    const before = stats.filter(stat=>line[stat]-(gains[stat]??0)>=10).length;
    if (now >= 3 && before < 3) highlights.push({...who,kind:"tripleDouble"});
    else if (now >= 2 && before < 2) highlights.push({...who,kind:"doubleDouble"});
    if (side !== 0 || player.temporary) continue;
    const totals = state.records?.[player.identityId];
    for (const [stat,gain] of Object.entries(gains)) {
      const total = (totals?.[stat]??0) + line[stat];
      const value = Math.floor(total / intervals[stat]) * intervals[stat];
      if (value > 0 && total-gain < value)
        highlights.push({...who,kind:"careerMilestone",stat,value});
    }
  }
  return highlights;
}
