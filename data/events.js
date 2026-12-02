// Changes use millions of game dollars, fan points and team-wide player effects.
export const events=[
  {kind:'sponsor',title:'지역 기업의 후원 제안',description:'유니폼 광고 계약을 체결하면 운영 자금이 4 M 늘고 팬 지지가 1 내려갑니다.',acceptLabel:'후원 계약',money:4,fans:-1},
  {kind:'camp',title:'오픈 훈련 캠프',description:'2 M을 들여 선수단 전체의 기량을 조금씩 키웁니다.',acceptLabel:'캠프 개최',money:-2,growth:.35},
  {kind:'fans',title:'팬 초청 공개 연습',description:'입장료를 면제합니다. 운영비 1 M으로 팬 지지 5를 얻고 선수단 피로가 2 늘어납니다.',acceptLabel:'팬 초청',money:-1,fans:5,fatigue:2},
  {kind:'recovery',title:'원정 회복 프로그램',description:'1.5 M을 투자해 선수단 피로를 12 낮춥니다.',acceptLabel:'회복 일정 편성',money:-1.5,fatigue:-12,when:s=>s.roster.some(p=>p.fatigue>20)},
  {kind:'clinic',title:'재활 전문팀 파견',description:'2 M을 지불하면 부상 선수들의 잔여 회복 기간이 2경기 줄어듭니다.',acceptLabel:'재활팀 투입',money:-2,injury:-2,when:s=>s.roster.some(p=>p.injury>0)},
  {kind:'mentor',title:'베테랑 멘토링',description:'선수단의 사기를 5 높입니다. 추가 미팅으로 피로가 2 늘어납니다.',acceptLabel:'멘토링 진행',morale:5,fatigue:2,when:s=>s.roster.some(p=>p.age>=32)&&s.roster.some(p=>p.age<=24)},
  {kind:'youth',title:'유망주 추가 훈련',description:'1 M을 투자합니다. 23세 이하 선수들의 성장치와 피로가 함께 늘어납니다.',acceptLabel:'훈련 편성',money:-1,growth:.8,fatigue:4,young:true,when:s=>s.roster.some(p=>p.age<=23)},
  {kind:'foundation',title:'지역 재단 매칭 투자',description:'구단이 3 M을 부담하면 재단이 훈련 시설을 한 단계 개선합니다.',acceptLabel:'공동 투자',money:-3,building:'training',when:s=>s.buildings.training<10},
  {kind:'ticket',title:'홈 경기 좌석 할인',description:'1 M의 수익을 팬에게 돌려주고 팬 지지 6을 얻습니다.',acceptLabel:'할인 승인',money:-1,fans:6,when:s=>s.home},
  {kind:'tour',title:'구단 역사 전시회',description:'2 M을 투자해 팬 지지 4와 영입 코인 2개를 얻습니다.',acceptLabel:'전시회 개최',money:-2,fans:4,coins:2,when:s=>s.season>2020},
  {kind:'bridge',title:'단기 운영 후원',description:'긴급 후원으로 8 M을 확보합니다. 주요 후원사 변경으로 팬 지지가 4 내려갑니다.',acceptLabel:'긴급 후원 수락',money:8,fans:-4,when:s=>s.money<25},
  {kind:'rest',title:'휴식일을 원하는 선수단',description:'훈련 하루를 비워 피로를 7 낮추고 사기를 3 높입니다. 유료 행사 취소 비용은 1 M입니다.',acceptLabel:'휴식 보장',money:-1,fatigue:-7,morale:3}
];
