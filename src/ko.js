import {clubAliases} from '../data/club-aliases.js';
// Korean display terms. Engine IDs stay stable across translations.
export const modeName = { career: "커리어 모드", legendary: "레전더리 시즌" };
export const phaseName = {
  regular: "정규 시즌",
  playoffs: "플레이오프",
  offseason: "오프시즌",
  tower: "레전더리 타워",
  ended: "종료",
};
export const versionName = {
  ROOKIE: "루키",
  STANDARD: "일반",
  PRIME: "전성기",
  VETERAN: "베테랑",
};
export const screens = {
  home: "감독실",
  match: "경기",
  roster: "선수단",
  gacha: "영입",
  tactics: "전술",
  training: "훈련",
  club: "구단",
  records: "기록",
  achievements: "업적",
};
export const cities = Object.fromEntries(Object.entries(clubAliases).map(([code, club]) => [code, club.ko]));
export const attrNames = {
  insideScoring: "골밑 득점",
  midrange: "중거리",
  threePoint: "3점",
  freeThrow: "자유투",
  driving: "돌파",
  postScoring: "포스트 득점",
  passing: "패스",
  ballHandling: "볼 핸들링",
  offBallMovement: "오프볼",
  perimeterDefense: "외곽 수비",
  interiorDefense: "골밑 수비",
  steal: "스틸",
  block: "블록",
  offensiveRebound: "공격 리바운드",
  defensiveRebound: "수비 리바운드",
  speed: "속도",
  strength: "힘",
  vertical: "점프",
  stamina: "지구력",
  basketballIQ: "농구 IQ",
  workEthic: "훈련 성향",
  durability: "내구도",
  recovery: "회복력",
  immunity: "면역력",
  potential: "잠재력",
};
export const tacticLabels = {
  "Pick and Roll": "픽 앤 롤",
  "Triangle Offense": "트라이앵글",
  "Five Out": "파이브 아웃",
  "Run and Gun": "런 앤 건",
  Isolation: "아이솔레이션",
  "Post Up": "포스트업",
  "Motion Offense": "모션 오펜스",
  "Man to Man": "대인 수비",
  "2-3 Zone": "2–3 지역 방어",
  "3-2 Zone": "3–2 지역 방어",
  "Switch Defense": "스위치 수비",
  "Full Court Press": "풀코트 압박",
  "Double Team": "더블 팀",
  "Drop Coverage": "드롭 수비",
};
