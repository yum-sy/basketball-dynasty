import {vintageVariant} from './tower-style.js';
// Describe the basketball visible on court without revealing a hidden rating.
// Exact openings and counter calls remain part of the paid scout report.
const reports={
  stepback:['스텝백과 1대1','Step-back isolation','동료들이 비켜주면 에이스가 돌파와 스텝백을 고릅니다.','The floor clears for a drive or a step-back three.'],
  snake:['스크린 뒤 풀업','Pull-up off a pick','수비가 뒤로 물러서면 스크린을 돌아 중거리에서 멈춥니다.','Drop back and the guard pulls up at the elbow.'],
  early:['얼리 오펜스 3점','Early threes','수비가 자리 잡기 전에 슈터가 외곽으로 빠집니다.','Pick up the shooter early in transition.'],
  zone:['2–3 지역 수비','2–3 zone','골밑을 지키는 수비를 하이포스트 패스로 흔드세요.','Feed the high post to pull defenders out of the paint.'],
  tandem:['투맨 게임','Two-man game','가드가 스크린을 돌면 빅맨이 림으로 달립니다.','Watch the big roll as the guard turns the corner.'],
  relay:['포스트 경유 패스','Post relay','공이 포스트를 거쳐 반대편으로 빠르게 넘어갑니다.','The post feeds the weak side before help can recover.'],
  low:['로포스트 삼각 공격','Low-post triangle','센터가 골밑을 선점합니다. 공이 들어가기 전에 패스 길부터 막으세요.','The center seals deep. Deny the entry before the catch.'],
  elbow:['하이포스트 허브','High-post hub','빅맨이 자유투 라인 옆에서 패스를 배급합니다. 등 뒤로 자르는 선수를 보세요.','The big passes from the elbow. Watch the cutter behind the defense.'],
  trail:['속공과 후속 슈터','Trailing shooters','앞선의 돌파에 이어 후속 슈터가 외곽에 도착합니다.','The first wave drives. Trailing shooters arrive at the arc.'],
  stretch:['빅맨과 공간 창출','Stretch big','빅맨이 바깥으로 빠집니다. 수비가 따라가면 골밑이 열립니다.','The big pops out. Follow him and the paint opens up.'],
  triangle:['삼각 공격','Triangle','윙과 코너가 포스트를 감쌉니다. 더블팀이 붙으면 반대편 컷을 조심하세요.','Watch the wing and corner feed the post. A double leaves a weak-side cut open.'],
  split:['스크린과 재이동','Split cuts','패스한 슈터가 스크린을 돌아 나옵니다. 공이 떠나도 슈터를 놓치지 마세요.','The passer curls off a screen for the return. Stay with the shooter after the pass.'],
  showtime:['속공 전개','Fast break','윙이 공보다 먼저 달립니다. 공을 뺏기는 순간 양쪽 사이드라인을 살피세요.','Wings sprint ahead of the ball. Watch the lanes as possession changes.'],
  post:['포스트 중심','Post hub','빅맨이 골밑에 자리를 잡습니다. 도움 수비 뒤로 파고드는 선수도 살피세요.','The big seals inside. Watch for cutters slipping behind the help.'],
  swing:['연속 패스','Ball reversal','수비가 한쪽에 몰리면 반대편으로 공이 넘어갑니다. 두 번째 패스를 보세요.','When the defense shifts, the ball swings across the floor. Watch the second pass.'],
  drive:['돌파와 킥아웃','Drive and kick','스크린을 타고 림으로 파고듭니다. 골밑을 좁히면 코너가 열립니다.','The handler turns the corner off a pick. Collapse on the drive and the corners open.'],
  spread:['외곽 분산','Five-out spacing','코너까지 넓게 벌립니다. 외곽을 막으러 나가면 돌파 공간이 생깁니다.','Shooters stretch to both corners. Hard closeouts leave room to drive.'],
  press:['볼 압박','Ball pressure','공을 잡자마자 수비가 붙습니다. 압박을 벗어나면 골밑을 노리세요.','Pressure comes early. Beat the first line and attack the paint.']
};
export function rivalReport(id,t,s){
  const [ko,en,readKo,readEn]=reports[s && vintageVariant(s.opponent,s.opponentYear) || id];
  return {title:t(ko,en),read:t(readKo,readEn)};
}
