// Display-only translations. Saves, RNG, historical records and internal IDs stay canonical.
import {teams} from '../data/balance.js';
import {clubNames} from '../data/original-names.js';
import {clubAliases} from '../data/club-aliases.js';
import originalAliases from '../data/original-aliases.json' with {type:'json'};
import historicalAliases from '../data/historical-aliases.json' with {type:'json'};
import previousAliases from '../data/previous-player-aliases.json' with {type:'json'};
import stars from '../data/star-aliases.json' with {type:'json'};
import historicalReadings from '../data/player-readings-ko.json' with {type:'json'};
import { attrNames, cities, modeName, phaseName, screens, tacticLabels, versionName } from './ko.js';

const dictionaries = { ko: new Map(), en: new Map() };
function term(key, ko, en) {
  for (const [language, label] of [['ko', ko], ['en', en]]) {
    const dictionary = dictionaries[language];
    dictionary.set(key, label);
    if (!dictionary.has(ko)) dictionary.set(ko, label);
    if (!dictionary.has(en)) dictionary.set(en, label);
  }
}
function group(korean, english) {
  for (const [key, ko] of Object.entries(korean)) term(key, ko, english[key]);
}
for(const [code,{ko,en,oldKo,oldEn}] of Object.entries(clubAliases)){
  for(const spelling of [code,oldKo,oldEn])term(spelling,ko,en);
}
group(modeName,{career:'Career Mode',legendary:'Legendary Season'});
group(phaseName,{regular:'Regular season',playoffs:'Playoffs',offseason:'Offseason',tower:'Legendary Tower',ended:'Finished'});
group(screens,{home:'Coach’s office',match:'Match',roster:'Roster',gacha:'Recruitment',tactics:'Tactics',training:'Training',club:'Club',records:'Records',achievements:'Achievements'});
group(versionName,{ROOKIE:'Rookie',STANDARD:'Standard',PRIME:'Prime',VETERAN:'Veteran'});
group(attrNames,{
  insideScoring:'Inside scoring',midrange:'Midrange',threePoint:'Three-point shooting',freeThrow:'Free throw',
  driving:'Driving',postScoring:'Post scoring',passing:'Passing',ballHandling:'Ball handling',
  offBallMovement:'Off-ball movement',perimeterDefense:'Perimeter defense',interiorDefense:'Interior defense',
  steal:'Steal',block:'Block',offensiveRebound:'Offensive rebound',defensiveRebound:'Defensive rebound',
  speed:'Speed',strength:'Strength',vertical:'Vertical leap',stamina:'Stamina',basketballIQ:'Basketball IQ',
  workEthic:'Work ethic',durability:'Durability',recovery:'Recovery',immunity:'Immunity',potential:'Potential'
});
for (const [id, ko] of Object.entries(tacticLabels)) term(id, ko, id);

const domainTerms = [
  ['scorer','득점원','Scorer'],['shooter','3점 슈터','Three-point shooter'],['slasher','슬래셔','Slasher'],
  ['playmaker','플레이메이커','Playmaker'],['post','포스트 스코어러','Post scorer'],['defender','수비 전문가','Defensive specialist'],
  ['rim','림 프로텍터','Rim protector'],['rebounder','리바운더','Rebounder'],['twoWay','투웨이','Two-way player'],
  ['stretch','스트레치 빅맨','Stretch big'],['sixth','식스맨형','Sixth man'],['allRound','올라운더','All-around player'],
  ['allStar','올스타','All-Star'],['allNBA','올 리그 팀','All-League team'],['scoringLeader','득점왕','Scoring champion'],
  ['reboundLeader','리바운드왕','Rebounding leader'],['assistLeader','어시스트왕','Assists leader'],['stealLeader','스틸왕','Steals leader'],
  ['blockLeader','블록왕','Blocks leader'],['rookie','신인왕','Rookie of the Year'],['sixthAward','식스맨상','Sixth Man of the Year'],
  ['improved','기량발전상','Most Improved Player'],['allDefense','올 디펜시브','All-Defensive team'],
  ['dpoy','올해의 수비수','Defensive Player of the Year'],['finalsMVP','파이널 MVP','Finals MVP'],
  ['mvp','정규시즌 MVP','Regular-season MVP'],['hof','명예의 전당','Hall of Fame'],
  ['highUsage','높은 공격 점유율','High usage'],['mentor','멘토','Mentor'],['clutch','클러치','Clutch'],
  ['franchiseStar','프랜차이즈 스타','Franchise star'],['young','23세 이하','Age 23 or younger'],
  ['tall','205cm 이상','205 cm or taller'],['attr-threePoint','3점 80+','Three-point shooting 80+'],
  ['attr-passing','패스 80+','Passing 80+'],['attr-block','블록 80+','Block 80+'],['filter.potential','잠재력 85+','Potential 85+'],
  ['BOX_SCORE','경기 박스 스코어','Recorded box score'],['BOX_SCORE_AND_PROJECTION','박스 스코어 + AI 시즌 추정','Box score and AI season projection'],
  ['SERIES_PROJECTION','AI 시리즈 추정','AI series projection'],['GAME_DESIGN','게임 설계값','Game design'],
  ['OBSERVED','관측 기록','Observed'],['DERIVED','산출값','Derived'],['ESTIMATED','추정값','Estimated'],['GENERATED','생성값','Generated'],
  ['UNKNOWN','미확인','Unknown'],['retired','은퇴','Retired'],['clear','타워 클리어','Tower cleared'],
  ['towerLoss','타워 패배','Tower defeat'],['bankruptcy','파산','Bankruptcy'],
  ['make','야투 성공','Field goal made'],['miss','수비 리바운드','Defensive rebound'],['offReb','공격 리바운드','Offensive rebound'],
  ['teamBoard','아웃 오브 바운즈 · 팀 리바운드','Out of bounds · team rebound'],
  ['turnover','공격권 상실','Turnover'],['offFoul','공격자 파울','Offensive foul'],['foul','수비 파울','Defensive foul'],
  ['free','자유투','Free throw'],['clock','공격 제한 시간 위반','Shot-clock violation'],
  ['dunk','덩크','Dunk'],['layup','레이업','Layup'],['inside','골밑 슛','Inside shot'],
  ['minor','경미한 부상','Minor injury'],['moderate','중간 부상','Moderate injury'],['severe','중상','Severe injury'],
  ['illness','질병','Illness'],['recurring','재발 부상','Recurring injury'],
  ['fatigue','피로','Fatigue'],['condition','컨디션','Condition'],['morale','사기','Morale'],
  ['chemistry','팀 호흡','Team chemistry'],['stress','스트레스','Stress'],['sharpness','경기 감각','Match sharpness'],
  ['residualDurability','잔여 내구도','Remaining durability'],['growth','성장','Development'],
  ['heal','치료','Treatment'],['recover','회복','Recovery'],['scout','상대 분석','Opponent scouting'],
  ['head','감독 코칭','Head coach'],['coach.offense','공격 코치','Offensive coach'],['coach.defense','수비 코치','Defensive coach'],
  ['prospect','유망주 육성','Prospect development'],['veteran','베테랑 관리','Veteran management'],
  ['coach.morale','사기 관리','Morale management'],['crisis','재정 위기 대응','Financial recovery'],
  ['stadium','경기장','Arena'],['trainingFacility','훈련 시설','Training facility'],['medical','의료 시설','Medical facility'],
  ['contender','우승 도전','Title contender'],['competitive','경쟁력 유지','Competitive'],
  ['rebuilding','리빌딩','Rebuilding'],['youth','유망주 중심','Youth development'],
  ['core','핵심','Core player'],['role.normal','일반 역할','Standard role'],['support','보조','Supporting player'],
  ['scoring','득점','Scoring'],['shooting','슈팅','Shooting'],['playmaking','플레이메이킹','Playmaking'],
  ['defense','수비','Defense'],['physical','신체','Physical'],['rebounding','리바운드','Rebounding'],
  ['training.general','종합 훈련','General training'],['familiarity','전술 숙련','Tactical familiarity'],
  ['low','낮게','Low'],['normal','보통','Normal'],['high','높게','High'],
  ['slow','느리게','Slow'],['balanced','균형','Balanced'],['fast','빠르게','Fast'],
  ['paintFirst','골밑 중심','Attack the paint'],['outsideFirst','외곽 중심','Perimeter focus'],['teamFocus','팀 중심','Team offense'],
  ['coins','코인','Coins'],['money','운영 자금','Operating funds'],['fans','팬 지지','Fan support'],
  ['fanbase','팬 규모 지수','Fanbase index'],['prestige','구단 명성','Club prestige'],
  ['tickets','입장권','Ticket revenue'],['merchandise','굿즈','Merchandise'],['broadcast','중계권','Broadcast rights'],
  ['sponsor','후원','Sponsorship'],['performance','성적 보상','Performance bonus'],['salary','연봉','Salary'],
  ['tax','사치세','Luxury tax'],['cap','샐러리캡','Salary cap'],['payroll','총 연봉','Payroll'],
  ['draft','드래프트','Draft'],['draftClass','신인 클래스','Draft class'],['contract','계약','Contract'],
  ['renew','재계약','Contract renewal'],['release','방출','Release'],['emergency','긴급 영입','Emergency signing'],
  ['machine.general','일반 머신','Standard machine'],['enhanced','확률 강화 머신','Boosted machine'],
  ['franchise','구단 머신','Franchise machine'],['special','스페셜 머신','Special machine'],['opponent','상대 구단 영입','Opponent recruitment'],
  ['Easy','쉬움','Easy'],['Normal','보통','Normal'],['Hard','어려움','Hard'],['Dynamic','동적','Dynamic'],['Legendary','레전더리','Legendary'],
  ['usage','공격 점유율','Usage'],['screen','스크린','Screen frequency'],['offBall','오프볼 움직임','Off-ball movement'],
  ['defensiveAggression','수비 적극성','Defensive aggression'],['reboundingAggression','리바운드 적극성','Rebounding aggression'],
  ['transition','속공 선호','Transition preference'],
  ['Floor General','코트의 지휘자','Floor General'],['Franchise Anchor','구단의 중심','Franchise Anchor'],
  ['Closer','승부사','Closer'],['Two Way','공수 겸장','Two Way'],['Anchor','수비의 중심','Anchor'],['Paint Guardian','골밑 수호자','Paint Guardian'],
  ['Last Shot','라스트 샷','Last Shot'],['Diesel','디젤','Diesel'],['Showtime','쇼타임','Showtime'],
  ['Worm','웜','Worm'],['Dream Shake','드림 셰이크','Dream Shake'],['Mamba','맘바','Mamba'],
  ['Fundamental','펀더멘털','Fundamental'],['Intensity','인텐시티','Intensity'],['Answer','앤서','Answer']
];
for (const entry of domainTerms) term(...entry);

const messages = {
  '선수를 선택하세요.':'Select a player.',
  '성장 여유가 있는 선수를 선택하세요.':'Choose a player with room to develop.',
  '커리어 전용 기능입니다.':'This feature is available in Career Mode.',
  '게임 모드 또는 구단을 확인하세요.':'Select a valid game mode and franchise.',
  '선수단이 가득 찼습니다.':'The roster is full.',
  '포지션을 확인하세요.':'Select a valid position.',
  '출전 가능한 선수가 5명 이상 필요합니다.':'Five available players are required for tip-off.',
  '경기를 시작하려면 선수가 5명 이상 필요합니다.':'Sign at least five players before starting a game.',
  '이전 경기 또는 영입 결과를 먼저 처리하세요.':'Finish the current match or resolve the pending recruitment first.',
  '시즌 전환이 필요합니다.':'Advance to the next season first.',
  '가챠 종류를 확인하세요.':'Select a valid recruitment machine.',
  '현재 활성화된 스페셜 머신이 없습니다.':'There is no active special machine.',
  '남은 영입 결과를 처리하세요.':'Resolve the remaining recruitment results.',
  '1회 또는 10회를 선택하세요.':'Choose one draw or ten draws.',
  '코인이 부족합니다.':'Not enough coins.',
  '코인 예산을 확인하세요.':'Check the coin budget.',
  '유효한 선수가 부족합니다.':'There are too few eligible players.',
  '영입 결과를 선택하세요.':'Select a recruitment result.',
  '이미 같은 선수가 있습니다.':'This player is already on your roster.',
  '계약 기간은 1~4시즌입니다.':'Contracts must run for one to four seasons.',
  '계약을 보장할 운영 자금이 부족합니다.':'The club has insufficient funds to guarantee this contract.',
  '강화할 수 없습니다.':'This player cannot be upgraded.',
  '교체 가능한 선수가 없습니다.':'No substitute available.',
  '교체할 기존 선수가 없습니다.':'There is no signed player to replace.',
  '레전더리 시즌에서만 교환할 수 있습니다.':'Player exchanges are available in Legendary Season.',
  '선택을 확인하세요.':'Choose a valid option.',
  '지금 선택할 수 있는 팀 철학을 확인하세요.':'Choose an available team identity.',
  '대결 상대를 변경할 수 없습니다.':'This matchup is locked.',
  '도전 가능한 경기가 아닙니다.':'This game has no style challenge.',
  '후보를 확인하세요.':'Check the available candidates.',
  '스탬프가 부족합니다.':'Not enough stamps.',
  '강화 경로를 확인하세요.':'Choose a valid evolution path.',
  '상대 분석 조건을 확인하세요.':'Check the scouting requirements.',
  '교환할 보상이 부족합니다.':'Not enough alternative rewards.',
  '타워 진입 전 보상을 확인하세요.':'Resolve your reward before entering the tower.',
  '보상 교환 조건을 확인하세요.':'Check the reward reroll requirements.',
  '선택할 보상이 없습니다.':'There is no pending reward.',
  '타워 보상을 선택하세요.':'Choose a tower reward.',
  '패배 보상은 상대 구단 영입권입니다.':'A loss grants a recruitment draw from your opponent.',
  '성장 유형을 확인하세요.':'Select a valid development category.',
  '보상 종류를 확인하세요.':'Select a valid reward.',
  '시즌 종료 후 진행할 수 있습니다.':'Finish the current season first.',
  '도전 종료 후 계승할 수 있습니다.':'Finish the challenge to carry a player into the next run.',
  '이 도전은 종료되었습니다.':'This challenge has ended.',
  '경기 종료 후 이용하세요.':'This option becomes available after the match.',
  '진행 수를 확인하세요.':'Choose a valid number of possessions.',
  '경기 중에 사용할 수 있습니다.':'Available during a game.',
  '남은 타임아웃이 없습니다.':'No timeouts remaining.',
  '코치 또는 전문 분야를 확인하세요.':'Select a valid coach and specialty.',
  '이미 배정된 전문 분야입니다.':'This specialty is already assigned.',
  '운영 자금이 부족합니다.':'Not enough operating funds.',
  '전술을 확인하세요.':'Select a valid tactic.',
  '출장 시간은 0~48분입니다.':'Playing time must be between 0 and 48 minutes.',
  '선수 역할을 확인하세요.':'Select a valid player role.',
  '경기 중 수비 매치업을 설정할 수 있습니다.':'Defensive matchups can be set during a match.',
  '상대 선수를 확인하세요.':'Select a valid opposing player.',
  '라인업을 확인하세요.':'Check your lineup.',
  '훈련 설정을 확인하세요.':'Check the training settings.',
  '다음 경기 후 훈련할 수 있습니다.':'Training becomes available after the next match.',
  '업그레이드할 수 없습니다.':'This upgrade is unavailable.',
  '만료 예정 계약만 1~4시즌 연장할 수 있습니다.':'Only expiring contracts can be extended, for one to four seasons.',
  '재계약은 오프시즌에 가능합니다.':'Contracts can be renewed in the offseason.',
  '지원하지 않는 감독 명령입니다.':'Unknown coaching command.',
  '알 수 없는 영입 방식입니다.':'Unknown recruitment method.',
  '필터 구성을 확인하세요.':'Check the selected filters.',
  '이 영입 방식에서는 구매 필터를 사용할 수 없습니다.':'Paid filters are unavailable for this recruitment method.',
  '1회 또는 10회만 가능합니다.':'Choose one draw or ten draws.',
  '상대 구단 영입은 1회만 가능합니다.':'Opponent recruitment allows one draw.',
  '스페셜 테마 선수 풀이 필요합니다.':'A special theme player pool is required.',
  '유효한 선수 정체성이 최소 두 명 필요합니다.':'The pool needs at least two distinct eligible players.',
  '잘못된 확률표입니다.':'The probability table is invalid.',
  '이 단계에 필요한 역사적 플레이오프 결과가 없습니다.':'Historical playoff results are missing for this floor.',
  '타워 단계가 유효하지 않습니다.':'Invalid tower floor.',
  '부상 중인 선수를 선택하세요.':'Choose an injured player.',
  '경미한 부상에서만 출전을 선택할 수 있습니다.':'Only a minor injury allows a player to opt into playing.',
  '세이브 형식을 확인해 주세요.':'Check the save file format.',
  '선수단 또는 시즌 기록이 손상되었습니다.':'The roster or season record is corrupted.',
  'Basketball Dynasty 세이브 파일을 선택해 주세요.':'Select a Basketball Dynasty save file.',
  '데이터 프로필이 다른 세이브입니다.':'This save uses a different data profile.',
  '지원하지 않는 세이브 버전입니다.':'Unsupported save version.',
  '세이브 무결성 검사에 실패했습니다.':'The save file failed its integrity check.',
  '저장하지 못했습니다. 저장 공간을 확인하고 세이브를 내보내 주세요.':'Save failed. Check available storage and export your save.',
  '다른 창에서 세이브가 변경되었습니다. 새로고침해 주세요.':'The save changed in another window. Reload to continue.',
  '이벤트 선택을 확인하세요.':'Choose a valid event response.',
  '이벤트를 확인할 수 없습니다.':'This event is unavailable.',
  '대상 선수가 변경되었습니다. 다른 선택으로 제안을 종료하세요.':'The selected player has changed. Choose the other response to close the offer.',
  '첫 승리':'First win','리그 우승':'League championship','타워 정복':'Tower conquered',
  '90일 재정 회복':'90-day financial recovery','도시의 홈 코트':'Hometown court',
  '시설 종합 투자':'Across-the-board facility investment','전문 코치진':'Specialist coaching staff',
  '샐러리캡 안에서 우승':'Champions under the cap','구단이 배출한 명예의 전당':'Homegrown Hall of Famer',
  '트리플 더블':'Triple-double','연장 승부':'Overtime win','세대 교체':'Youth movement',
  '게임 커리어':'In-game career','게임 시작':'Start game','경기 시작을 기다립니다.':'Waiting for tipoff.',
  '연장':'Overtime','공격권':'Possession','공격 제한':'Shot clock','팀 파울':'Team fouls','타임아웃':'Timeout',
  '아웃 오브 바운즈':'Out of bounds','턴오버':'Turnovers','파울':'Fouls','상대 득점원':'Opposing scorer','공격자':'Attacker','수비수':'Defender','리바운드 획득':'Rebound secured','팀 리바운드':'Team rebound','슛 블록':'Blocked shot',
  '주전':'Starter','벤치':'Bench','선발':'Starting lineup','승':'Win','패':'Loss',
  '승리':'Win','패배':'Loss','총 연봉':'Payroll','연간 사치세':'Annual luxury tax',
  '경미':'Minor','중등도':'Moderate','심각':'Severe','재발':'Recurring injury',
  '건강':'Health','경미 부상':'Minor injury','중간 수준 부상':'Moderate injury','심각한 부상':'Severe injury',
  '모의 건강 기록':'Simulated health record','경기 감각':'Match sharpness','재활':'Rehabilitation',
  '팀 훈련':'Team training','개인 훈련':'Individual training','코칭스태프':'Coaching staff',
  '미배정':'Unassigned','24세 이하 훈련 효과 +15%':'Training effectiveness +15% for players aged 24 or younger',
  '30세 이상 훈련 효과 +15%':'Training effectiveness +15% for players aged 30 or older',
  '경기당 사기 +1':'Morale +1 per match','적자 운영 시 경기당 수입 +0.6 M':'Revenue +0.6 M per match while in deficit',
  '선수 통산 기록':'Player career totals','팀 기록':'Team records','대표 시즌':'Featured season','구단 역사':'Club history',
  '신인상':'Rookie of the Year','식스맨':'Sixth man','도움':'Assists','득점':'Points',
  '리바운드':'Rebounds','어시스트':'Assists','헌액':'Inducted','자금':'Funds','드래프트 순위':'Draft pick',
  '회복 전념':'Focus on recovery','위험을 감수하고 출전':'Play through the injury','부상':'Injured','정상':'Healthy',
  '장기 부상':'Long-term injury','출전 허용':'Cleared to play','회복 중':'Recovering','지원':'Support',
  '신인':'Rookie','지명 순번':'Draft pick','가챠 코인':'Recruitment coins','구단 시설':'Club facilities',
  '선수 효율 지수 (PER)':'Player efficiency rating (PER)','트루 슈팅 (TS%)':'True shooting (TS%)','사용률 (USG%)':'Usage rate (USG%)',
  '평균 슛 거리':'Average shot distance','골밑 0–3 ft 시도 비중':'Shot share from 0–3 ft','코트 위 100포제션당 득실차':'On-court point differential per 100 possessions',
  '선수 능력치':'Player attributes','경기 박스 스코어':'Recorded box score','팬 만족도':'Fan satisfaction',
  '스타 선수':'Star players','생성 선수':'Generated player','역사 선수':'Historical player'
};
for (const [ko,en] of Object.entries(messages)) {
  dictionaries.en.set(ko,en);
  if (!dictionaries.ko.has(en)) dictionaries.ko.set(en,ko);
}

// Generated rookies and authored franchise names also appear in old save logs.
const koreanSurnames = {
  강:'Kang',고:'Ko',권:'Kwon',김:'Kim',도:'Do',문:'Moon',박:'Park',서:'Seo',신:'Shin',안:'Ahn',
  오:'Oh',유:'Yoo',이:'Lee',임:'Lim',전:'Jeon',정:'Jeong',조:'Cho',차:'Cha',최:'Choi',한:'Han'
};
const koreanGivenNames = {
  도현:'Do-hyeon',민수:'Min-su',준:'Jun',지후:'Ji-hu',건우:'Geon-u',시온:'Si-on',민재:'Min-jae',서진:'Seo-jin',
  현우:'Hyeon-u',정민:'Jeong-min',재윤:'Jae-yun',선호:'Seon-ho',유찬:'Yu-chan',동혁:'Dong-hyeok',하진:'Ha-jin',준혁:'Jun-hyeok'
};
const firstNames = {
  Eli:'일라이',Jonah:'조나',Theo:'테오',Jules:'줄스',Finn:'핀',Ari:'아리',Mateo:'마테오',Owen:'오언',Leon:'레온',Kai:'카이',
  Elias:'일라이어스',Jalen:'제일런',Milo:'마일로',Noah:'노아',Ilya:'일리야',Hugo:'휴고',Omar:'오마르',Remy:'레미',Simon:'사이먼',Luca:'루카'
};
const surnames = {
  Mercer:'머서',Vale:'베일',Linden:'린든',Park:'박',Reyes:'레예스',Ward:'워드',Costa:'코스타',Silva:'실바',Hale:'헤일',Lang:'랭',
  Moore:'무어',Webb:'웹',Brooks:'브룩스',Novak:'노박',Ellis:'엘리스',Flynn:'플린',Stone:'스톤',Hayes:'헤이스',Kim:'김',Wells:'웰스',
  Cruz:'크루스',Ford:'포드',Young:'영',Marin:'마린',Cole:'콜',Pierce:'피어스',Quinn:'퀸',Baker:'베이커',Clark:'클라크',Moss:'모스'
};

const generatedNames = {ko:new Map(),en:new Map()};
function registerName(ko,en) {
  generatedNames.ko.set(en,ko);
  generatedNames.en.set(ko,en);
}
for (const [family,romanFamily] of Object.entries(koreanSurnames)) {
  for (const [given,romanGiven] of Object.entries(koreanGivenNames)) registerName(family+given,romanFamily+' '+romanGiven);
}
// Old saves and event logs contain the former generated names. Bind those
// spellings to the same permanent slot as the newly authored public name.
const legacyGiven=Object.entries(firstNames),legacyFamily=Object.entries(surnames);
const searchNames=new Map();
const searchSpelling=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').normalize('NFC').replaceAll('’',"'").replaceAll('ł','l').replaceAll('Ł','L').replaceAll('ø','o').replaceAll('đ','d').toLowerCase();
// Save fields use the original English key. Older Korean logs occasionally
// have namesakes. Keep the first match for display, index both for search.
function displayPair([en,ko],...former){
  const all=new Set([en,ko,...former]);
  const labels=searchSpelling([...all].join(' '));
  for(const spelling of all){
    if(spelling===former[0] || !generatedNames.en.has(spelling))generatedNames.en.set(spelling,en);
    if(spelling===former[0] || !generatedNames.ko.has(spelling))generatedNames.ko.set(spelling,ko);
    const old=searchNames.get(spelling);
    searchNames.set(spelling,old?old+' '+labels:labels);
  }
}
for (const [teamIndex,team] of teams.entries()){
  for(const [slot,{en,ko}] of clubNames[team].entries()){
    const index=teamIndex*15+slot;
    const [given,koGiven]=legacyGiven[index%legacyGiven.length];
    const [family,koFamily]=legacyFamily[Math.floor(index/legacyGiven.length)];
    displayPair(originalAliases[en]??[en,ko],en,ko,given+' '+family,koGiven+' '+koFamily,...previousAliases[en]??[]);
  }
}
for(const [canonical,reading] of Object.entries(historicalReadings)){
  displayPair(stars[canonical]??historicalAliases[canonical],canonical,reading,canonical.replaceAll('ё','e'),...previousAliases[canonical]??[]);
}

export function playerNameMatches(name,query){
  const needle=searchSpelling(query.trim());
  if(!needle)return true;
  const labels=searchNames.get(name);
  if(labels)return labels.includes(needle);
  return [name,generatedNames.en.get(name),generatedNames.ko.get(name)].some(label=>label?.toLowerCase().includes(needle));
}

const statWords = {'득점':'points','리바운드':'rebounds','어시스트':'assists','스틸':'steals','블록':'blocks','도움':'assists'};
function countPhrase(text) {
  let m=/^게임 ([\d.,]+)일차$/.exec(text);
  if(m)return 'Day '+m[1];
  m=/^약 ([\d.,]+)경기$/.exec(text);
  if(m)return 'about '+m[1]+' '+(Number(m[1])===1?'game':'games');
  m=/^피로 ([\d.,]+)$/.exec(text);
  if(m)return 'Fatigue '+m[1];
  m=/^부상 ([\d.,]+)경기$/.exec(text);
  if(m)return 'Out for '+m[1]+' '+(Number(m[1])===1?'game':'games');
  m=/^(PG|SG|SF|PF|C) 출전 비중$/.exec(text);
  if(m)return 'Share of minutes at '+m[1];
  m=/^한 경기 (\d+)(득점|리바운드|어시스트|스틸|블록)$/.exec(text);
  if(m)return m[1]+' '+statWords[m[2]]+' in one game';
  m=/^어시스트 (\d+)개$/.exec(text);
  if(m)return m[1]+' assists in one game';
  m=/^한 경기 3점슛 (\d+)개$/.exec(text);
  if(m)return m[1]+' made threes in one game';
  m=/^시즌 (\d+)승$/.exec(text);
  if(m)return m[1]+' wins in a season';
  m=/^(.+) (\d+)승$/.exec(text);
  if(m&&Object.hasOwn(tacticLabels,m[1]))return m[2]+' wins with '+m[1];
  m=/^([\d.,]+)(득점|리바운드|어시스트|스틸|블록|도움)$/.exec(text);
  if(m)return m[1]+' '+statWords[m[2]];
  m=/^(\d+)(승|패|위|경기|일|세|년|명|코인|초)$/.exec(text);
  if(m){
    const unit={승:['win','wins'],패:['loss','losses'],경기:['game','games'],일:['day','days'],년:['year','years'],명:['player','players'],코인:['coin','coins'],초:['second','seconds']}[m[2]];
    if(unit)return m[1]+' '+unit[Number(m[1])===1?0:1];
    return (m[2]==='세'?'Age ':'Rank ')+m[1];
  }
  m=/^(\d+)승 (\d+)패$/.exec(text);
  if(m)return m[1]+' W / '+m[2]+' L';
  return null;
}

/** Translate one display value; preserve unknown values and non-string inputs as supplied. */
export function translateGame(text,lang='ko') {
  if (typeof text!=='string'||(lang!=='ko'&&lang!=='en'))return text;
  const exact=dictionaries[lang].get(text)??generatedNames[lang].get(text);
  if(exact!==undefined)return exact;
  if(lang==='en'){
    const reserve=/^임시 (PG|SG|SF|PF|C)$/.exec(text);
    if(reserve)return 'Reserve '+reserve[1];
    const counted=countPhrase(text);
    if(counted)return counted;
  } else {
    const reserve=/^Reserve (PG|SG|SF|PF|C)$/.exec(text);
    if(reserve)return '임시 '+reserve[1];
  }
  // Match logs store the player, action and points in one line; retain punctuation and score.
  const scored=/^(.+)( \+\d+)$/.exec(text);
  if(scored)return translateGame(scored[1],lang)+scored[2];
  for(const separator of [' · ', ', ', ' / ']) {
    if(text.includes(separator))return text.split(separator).map(s=>translateGame(s,lang)).join(separator);
  }
  return text;
}

// Captions may already be translated before player and franchise names are substituted.
// Restrict this pass to display names, never to arbitrary Korean prose or identifier fragments.
const embeddedNames = {ko:new Map(generatedNames.ko), en:new Map(generatedNames.en)};
for(const code of Object.keys(cities)){
  const {ko,en,oldKo,oldEn}=clubAliases[code];
  for(const key of [code,ko,en,oldKo,oldEn]){
    embeddedNames.ko.set(key,ko);
    embeddedNames.en.set(key,en);
  }
}
for(const pos of ['PG','SG','SF','PF','C']){
  embeddedNames.en.set('임시 '+pos,'Reserve '+pos);
  embeddedNames.ko.set('Reserve '+pos,'임시 '+pos);
}
// Match the longest full name at word boundaries without compiling a
// multi-megabyte alternation on every mobile startup.
const starters=new Map();
for(const name of new Set([...embeddedNames.ko.keys(),...embeddedNames.en.keys()])){
  const head=name.split(' ')[0];
  if(!starters.has(head))starters.set(head,[]);
  starters.get(head).push(name);
}
for(const group of starters.values())group.sort((a,b)=>b.length-a.length);
const boundary=/[\p{L}\p{N}_-]/u;
const particle=/^(?:은|는|이|가|을|를|의|에게|와|과|로|으로|에서|전|와의|과의)(?![\p{L}\p{N}_-])/u;
export function translateNamesInText(text,lang='ko'){
  if(typeof text!=='string'||!Object.hasOwn(embeddedNames,lang))return text;
  let from=0,out='';
  for(const m of text.matchAll(/[\p{L}\p{M}\p{N}_'.-]+/gu)){
    const i=m.index;
    if(i<from || (i && boundary.test(text[i-1])))continue;
    const first=m[0].replace(/[.']+$/,'');
    const pool=starters.get(m[0])??starters.get(first)??starters.get(first.replace(/(?:은|는|이|가|을|를|의|에게|와|과|으로|로|에서|전|와의|과의)$/u,''));
    if(!pool)continue;
    for(const name of pool){
      if(!text.startsWith(name,i))continue;
      const end=i+name.length;
      if(end<text.length && boundary.test(text[end]) && !particle.test(text.slice(end)))continue;
      out+=text.slice(from,i)+(embeddedNames[lang].get(name)??name);
      from=end;
      break;
    }
  }
  return from?out+text.slice(from):text;
}
