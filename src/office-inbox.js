// Remember only the previous tip-off's labels. No choice, reward or RNG enters this cache.
const key="bd-last-office";
export function requests(state,issue,meeting){
  const rows=[];
  if(state.event)rows.push(["event",state.event.kind]);
  if(issue&&!issue.response)rows.push(["issue",issue.kind,issue.identityId]);
  if(meeting&&!meeting.response)rows.push(["meeting",meeting.kind,meeting.identityId]);
  return rows.map(row=>row.join("/"));
}
export function rememberOffice(state,rows,storage=globalThis){
  try{storage.localStorage.setItem(key,JSON.stringify({team:state.team,season:state.season,game:state.history.length,rows}));}catch{}
}
export function newRequests(state,rows,storage=globalThis){
  if(state.history.length===0)return rows;
  try{
    const last=JSON.parse(storage.localStorage.getItem(key));
    if(last?.team===state.team && last.season===state.season && last.game===state.history.length-1)
      return rows.filter(row=>!last.rows.includes(row));
  }catch{}
  return rows;
}
