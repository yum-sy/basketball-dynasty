// Attach one concise, verifiable moment to the game already in the ledger.
// Replaying a save or selling the player cannot change that moment.
export function matchMemory(s,m,won){
  if(m.forfeitSide!=null)return null;
  const players=m.sides[0].filter(p=>!p.temporary && m.box[0][p.id].seconds>0);
  const memory=(p,kind,data={})=>({identityId:p.identityId,name:p.name,kind,...data});
  if(won){
    // The first basket in the final unbroken lead is the decisive play.
    for(let i=m.events.length-1;i>=0;i--){
      const event=m.events[i];
      const [us,them]=event.score;
      if(us<=them)break;
      if(event.side!==0 || us-event.points>them)continue;
      const player=players.find(p=>p.id===event.playerId);
      if(player && event.quarter>=4 && event.clock<=24){
        return memory(player,'winner',{clock:event.clock,points:event.points,quarter:event.quarter,
          bench:!!m.starters && !m.starters[0].includes(player.id)});
      }
      break;
    }
  }
  for(const event of m.events){
    const milestone=event.highlights?.find(h=>h.side===0 && h.kind==='careerMilestone');
    const player=milestone && players.find(p=>p.id===milestone.playerId);
    if(player)return memory(player,'career',{value:milestone.value,stat:milestone.stat});
  }
  const prior=s.lastMatch;
  if(prior && s.history.at(-1)?.season===s.season){
    for(const player of players){
      const last=prior.sides[0].find(p=>p.id===player.id);
      if(last?.injury>0 && !prior.box[0][player.id].seconds && !player.injury){
        return memory(player,'return',{value:m.box[0][player.id].pts});
      }
    }
  }
  const ranked=players.sort((a,b)=>m.box[0][b.id].pts-m.box[0][a.id].pts);
  for(const p of ranked){
    const row=m.box[0][p.id];
    const line=['pts','reb','ast','stl','blk'].filter(k=>row[k]>=10).map(k=>[k,row[k]]);
    if(line.length>=3)return memory(p,'triple',{line});
  }
  for(const p of ranked){
    const row=m.box[0][p.id];
    const prev=s.records[p.identityId];
    if(won && p.team===m.opponent && row.pts>=25 && !p.emergency)
      return memory(p,'reunion',{value:row.pts});
    if(row.pts>=30 && row.pts>(prev?.high??0))return memory(p,'high',{value:row.pts});
    if(won && row.pts>=20 && m.starters && !m.starters[0].includes(p.id))
      return memory(p,'bench',{value:row.pts});
  }
  return null;
}

export function signatureGame(history){
  const events=history.filter(g=>g.memory);
  return events.findLast(g=>g.memory.kind==='winner')??events.at(-1);
}

export function nextChallenge(s){
  if(s.mode==='legendary'){
    const past=s.seasons.filter(run=>run.result);
    const clears=past.filter(run=>run.result==='clear').length+Number(s.reason==='clear');
    if(clears)return {kind:'repeat',value:clears+1};
    const best=Math.max(s.floor??0,...past.map(run=>run.floor??0));
    return best>=15?{kind:'clear'}:{kind:'floor',value:best+1};
  }
  if(s.phase==='ended')return {kind:'budget'};
  if(s.champion===s.team)return {kind:'defend'};
  if(!s.history.some(game=>game.season===s.season && game.phase==='playoffs'))return {kind:'playoffs'};
  return {kind:'title'};
}
