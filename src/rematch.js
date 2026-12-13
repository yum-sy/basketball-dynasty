// Historical editions are different opponents even when the franchise matches.
export function getRematchNote(s) {
  let last=null, streak=0, gamesAgo=0;
  for(let i=s.history.length-1;i>=0;i--){
    const game=s.history[i];
    if(game.season!==s.season)break;
    if(game.opponent!==s.opponent)continue;
    if(s.mode==="legendary" && (!Number.isInteger(game.opponentYear) || game.opponentYear!==s.opponentYear))continue;
    if(!Array.isArray(game.score) || game.score.length!==2)continue;
    if(!last){
      last=game;
      gamesAgo=s.history.length-i;
    }
    if(last.won!==game.won)break;
    streak++;
  }
  return last?{won:last.won,score:[...last.score],...(last.forfeitSide!=null?{forfeitSide:last.forfeitSide}:{}),gamesAgo,streak}:null;
}
