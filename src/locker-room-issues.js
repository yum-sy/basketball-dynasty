// A heavy loss can leave one preparation slot for either a player meeting or a coaches' review.
export function addLockerRoomIssue(state,active,add){
  const previous=state.history.at(-1);
  if(previous?.won!==false || previous.forfeitSide!=null || !previous.score?.every(Number.isFinite) || previous.score.length!==2)return;
  const deficit=previous.score[1]-previous.score[0];
  if(deficit<18)return;
  const veteran=active.filter(p=>p.age>=28).sort((a,b)=>b.age-a.age)[0];
  if(!veteran)return;
  add("lockerRoomMeeting",
    {ko:"대패 다음 날, 라커룸 문을 닫을까?",en:"After the rout, who leads the room?"},
    {ko:`어제 ${previous.score.join("–")} 패배. 베테랑이 코치 없이 선수끼리 먼저 이야기할 시간을 요청했습니다. 다음 경기 전에 함께 쓸 수 있는 시간은 한 번뿐입니다.`,
      en:`Yesterday ended in a ${previous.score.join("–")} loss. A veteran asks for time with the players before the coaches come in. There is one team session before tipoff.`},
    [
      {id:"players",label:{ko:"선수들에게 시간을 준다",en:"Give the players the room"},
        detail:{ko:"베테랑 사기 +2 · 단체 영상 복기 생략",en:"Veteran morale +2 · skip the group film session"},
        effects:{morale:2},review:"teamMargin"},
      {id:"film",label:{ko:"감독이 영상을 짚는다",en:"Lead the film review"},
        detail:{ko:"팀 전술 숙련 +2 · 베테랑 부담 +1",en:"Team familiarity +2 · veteran stress +1"},
        effects:{familiarity:2,stress:1},review:"teamMargin"},
    ],veteran,{deficit});
}
