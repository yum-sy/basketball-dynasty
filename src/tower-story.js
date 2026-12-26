import {legendarySeasons} from './legend-rosters.js';

// Season-start years. Keep the entire dateline short enough for the live ticker.
const lines={
  LAL1971:['33연승을 달린 속공','The break that won 33 straight'],
  BOS1985:['홈 40승 1패','40–1 on home court'],
  LAL1986:['쇼타임, 보스턴을 꺾다','Showtime dethrones Boston'],
  CHI1991:['첫 3연패의 두 번째 우승','The first three-peat, title two'],
  CHI1995:['72승, 두 번째 왕조의 시작','72 wins start a new three-peat'],
  CHI1996:['69승으로 지킨 왕좌','69 wins and a title defense'],
  LAL2000:['플레이오프 15승 1패','15–1 in the playoffs'],
  MIA2012:['27연승을 부른 압박','The press behind 27 straight wins'],
  SAS2013:['파이널 재대결, 설욕의 우승','A Finals rematch won by the Spurs'],
  GSW2015:['73승, 놓친 왕좌','73 wins. No ring.'],
  GSW2016:['플레이오프 16승 1패','16–1 in the playoffs'],
  HOU2017:['파이널까지 단 1승이 모자랐다','One win short of the Finals'],
  BOS2023:['코트를 넓혀 따낸 18번째 우승','Five out. An 18th banner.'],
  PHI1966:['68승으로 보스턴 왕조를 막다','68 wins and the end of a dynasty'],
  BOS1972:['68승에도 놓친 파이널','68 wins, yet no Finals berth'],
  UTA1996:['64승, 시카고와의 첫 결전','64 wins. First Finals vs Chicago'],
  LAL1999:['67승, 3연패의 서막','67 wins launch a three-peat'],
  PHX2004:['62승을 질주한 속공','62 wins on the run'],
  DAL2006:['67승, 1회전에서 멈추다','67 wins. A first-round exit.'],
  CLE2008:['66승에도 닿지 못한 파이널','66 wins, yet no Finals berth'],
  OKC2011:['젊은 삼총사의 첫 파이널','A young trio reaches the Finals'],
  SAS2015:['67승에도 놓친 파이널','67 wins, yet no Finals berth'],
  PHX2021:['64승, 구단 기록을 새로 쓰다','A franchise-record 64 wins'],
  MIA2022:['8번 시드에서 파이널까지','From eighth seed to the Finals'],
  OKC2024:['68승, 오클라호마시티 첫 우승','68 wins. First title in OKC']
};
export function towerStory(s,t,includeRecord=true){
  if(s.phase!=='tower')return '';
  const line=lines[s.opponent+s.opponentYear];
  if(line)return t(...line);
  if(!includeRecord)return '';
  const r=legendarySeasons.find(row=>row.team===s.opponent&&row.year===s.opponentYear);
  if(!r)return '';
  const result=r.champion?t('우승','Champions'):r.conferenceChampion?t('준우승','Finalists'):t('플레이오프 진출','Playoff run');
  return r.wins+'–'+r.losses+' · '+result;
}
export function towerTwist(s,t){
  if(s.phase!=='tower')return '';
  if(s.towerDraw?.kind==='ambush')return t('강적 난입','Titan ambush');
  if(s.towerDraw?.kind==='opening')return t('유리한 대진','Favorable draw');
  return '';
}
