// One mark per completed action, including ordinary play. A second shot
// is a new observation, never a defensive stop credited on a missed shot.
export function matchupForm(events,side,scheme,t){
  const out=new Map();
  if(!scheme)return out;
  for(let i=events.length-1;i>=0;i--){
    const e=events[i],c=e.court;
    if(e.side!==side || !c || (side?c.offense:c.defense)!==scheme)continue;
    const key=side?c.defense:c.offense;
    if(!key)continue;
    const recent=out.get(key)??[];
    if(recent.length===3)continue;
    const board=e.reboundSide??c.teamBoardSide;
    const lost=['steal','offFoul','turnover','clock'].includes(e.type);
    let mark;
    if(e.points>0)mark=side?t(e.points+'실점','−'+e.points):t(e.points+'점','+'+e.points);
    else if(lost)mark=side?t('실책 유도','TO won'):t('실책','TO');
    else if(e.type==='foul')mark=side?t('반칙','Foul'):t('반칙 유도','Draw');
    else if(board===side)mark=t('재공격','ORB');
    else if(board===1-side)mark=side?t('저지','Stop'):t('실패','Miss');
    else if(e.type==='block')mark=side?t('블록','Block'):t('막힘','Blk');
    else mark=t('무득점','0');
    recent.unshift(mark);
    out.set(key,recent);
  }
  return out;
}
