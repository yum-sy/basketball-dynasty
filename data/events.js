// Changes use millions of game dollars, fan points and team-wide player effects.
const originalEvents = [
  {
    kind: "sponsor",
    title: "지역 기업의 후원 제안",
    description:
      "유니폼 광고 계약을 체결하면 운영 자금이 4 M 늘고 팬 지지가 1 내려갑니다.",
    acceptLabel: "후원 계약",
    money: 4,
    fans: -1,
  },
  {
    kind: "camp",
    title: "오픈 훈련 캠프",
    description: "2 M을 들여 선수단 전체의 기량을 조금씩 키웁니다.",
    acceptLabel: "캠프 개최",
    money: -2,
    growth: 0.35,
  },
  {
    kind: "fans",
    title: "팬 초청 공개 연습",
    description:
      "입장료를 면제합니다. 운영비 1 M으로 팬 지지 5를 얻고 선수단 피로가 2 늘어납니다.",
    acceptLabel: "팬 초청",
    money: -1,
    fans: 5,
    fatigue: 2,
  },
  {
    kind: "recovery",
    title: "원정 회복 프로그램",
    description: "1.5 M을 투자해 선수단 피로를 12 낮춥니다.",
    acceptLabel: "회복 일정 편성",
    money: -1.5,
    fatigue: -12,
    when: (s) => s.roster.some((p) => p.fatigue > 20),
  },
  {
    kind: "clinic",
    title: "재활 전문팀 파견",
    description:
      "2 M을 지불하면 부상 선수들의 잔여 회복 기간이 2경기 줄어듭니다.",
    acceptLabel: "재활팀 투입",
    money: -2,
    injury: -2,
    when: (s) => s.roster.some((p) => p.injury > 0),
  },
  {
    kind: "mentor",
    title: "베테랑 멘토링",
    description:
      "선수단의 사기를 5 높입니다. 추가 미팅으로 피로가 2 늘어납니다.",
    acceptLabel: "멘토링 진행",
    morale: 5,
    fatigue: 2,
    when: (s) =>
      s.roster.some((p) => p.age >= 32) && s.roster.some((p) => p.age <= 24),
  },
  {
    kind: "youth",
    title: "유망주 추가 훈련",
    description:
      "1 M을 투자합니다. 23세 이하 선수들의 성장치와 피로가 함께 늘어납니다.",
    acceptLabel: "훈련 편성",
    money: -1,
    growth: 0.8,
    fatigue: 4,
    young: true,
    when: (s) => s.roster.some((p) => p.age <= 23),
  },
  {
    kind: "foundation",
    title: "지역 재단 매칭 투자",
    description: "구단이 3 M을 부담하면 재단이 훈련 시설을 한 단계 개선합니다.",
    acceptLabel: "공동 투자",
    money: -3,
    building: "training",
    when: (s) => s.buildings.training < 10,
  },
  {
    kind: "ticket",
    title: "홈 경기 좌석 할인",
    description: "1 M의 수익을 팬에게 돌려주고 팬 지지 6을 얻습니다.",
    acceptLabel: "할인 승인",
    money: -1,
    fans: 6,
    when: (s) => s.home,
  },
  {
    kind: "tour",
    title: "구단 역사 전시회",
    description: "2 M을 투자해 팬 지지 4와 영입 코인 2개를 얻습니다.",
    acceptLabel: "전시회 개최",
    money: -2,
    fans: 4,
    coins: 2,
    when: (s) => s.season > 2020,
  },
  {
    kind: "bridge",
    title: "단기 운영 후원",
    description:
      "긴급 후원으로 8 M을 확보합니다. 주요 후원사 변경으로 팬 지지가 4 내려갑니다.",
    acceptLabel: "긴급 후원 수락",
    money: 8,
    fans: -4,
    when: (s) => s.money < 25,
  },
  {
    kind: "rest",
    title: "휴식일을 원하는 선수단",
    description:
      "훈련 하루를 비워 피로를 7 낮추고 사기를 3 높입니다. 유료 행사 취소 비용은 1 M입니다.",
    acceptLabel: "휴식 보장",
    money: -1,
    fatigue: -7,
    morale: 3,
  },
];

// All narratives describe the simulated career. A drill targets a specific player
// and a specific game attribute, based on that player's box score or condition.
const positionDrills = {
  PG: [
    ["outlet", "속공 첫 패스", "passing", "assists"],
    ["press", "압박 탈출 드리블", "ballHandling", "turnovers"],
    ["screenRead", "스크린 읽기", "basketballIQ", "close"],
    ["catch", "킥아웃 캐치 슛", "threePoint", "outsideMiss"],
    ["pullup", "풀업 점퍼", "midrange", "misses"],
    ["finish", "작은 가드의 마무리", "insideScoring", "paintMiss"],
    ["point", "볼 핸들러 압박", "perimeterDefense", "fouls"],
    ["trap", "트랩 이후 복귀", "speed", "road"],
    ["lane", "패스 길 차단", "steal", "steals"],
    ["lateFree", "경기 마무리 자유투", "freeThrow", "lineMiss"],
  ],
  SG: [
    ["curl", "컬 스크린 슈팅", "midrange", "misses"],
    ["slide", "드리프트 코너 3점", "threePoint", "outsideMiss"],
    ["cut", "백도어 컷 타이밍", "offBallMovement", "quiet"],
    ["drive", "클로즈아웃 돌파", "driving", "paintMiss"],
    ["handoff", "핸드오프 볼 보호", "ballHandling", "turnovers"],
    ["swing", "한 번 더 패스", "passing", "assists"],
    ["deny", "슈터 디나이", "perimeterDefense", "fouls"],
    ["burst", "스크린 사이 가속", "speed", "road"],
    ["strip", "드리블 포켓 스틸", "steal", "steals"],
    ["stripe", "연속 자유투 루틴", "freeThrow", "lineMiss"],
  ],
  SF: [
    ["angle", "윙 돌파 각도", "driving", "paintMiss"],
    ["trail", "트레일러의 외곽슛", "threePoint", "outsideMiss"],
    ["entry", "윙 엔트리 패스", "passing", "turnovers"],
    ["switch", "미스매치 수비", "interiorDefense", "fouls"],
    ["wingBoard", "긴 리바운드 선점", "defensiveRebound", "boards"],
    ["help", "약한 쪽 도움수비", "basketballIQ", "close"],
    ["recover", "윙 클로즈아웃", "perimeterDefense", "road"],
    ["flash", "하이포스트 플래시", "offBallMovement", "quiet"],
    ["seal", "스몰 라인업 포스트업", "postScoring", "misses"],
    ["chase", "추격 블록 타이밍", "block", "blocks"],
  ],
  PF: [
    ["pop", "픽 앤 팝 발 정렬", "threePoint", "outsideMiss"],
    ["roll", "숏롤 마무리", "insideScoring", "paintMiss"],
    ["highLow", "하이로 패스", "passing", "assists"],
    ["pin", "오프볼 핀다운", "strength", "quiet"],
    ["box", "박스아웃 접촉", "defensiveRebound", "boards"],
    ["crash", "공격 리바운드 추격", "offensiveRebound", "offBoards"],
    ["drop", "드롭 수비 간격", "interiorDefense", "fouls"],
    ["switchBack", "스위치 후 복귀", "speed", "road"],
    ["bank", "뱅크 슛 각도", "midrange", "misses"],
    ["second", "두 번째 점프", "vertical", "blocks"],
  ],
  C: [
    ["hook", "양손 훅 슛", "postScoring", "paintMiss"],
    ["dive", "림 다이브 속도", "driving", "quiet"],
    ["elbow", "엘보 허브 패싱", "passing", "assists"],
    ["gather", "골밑 캐치 후 볼 보호", "ballHandling", "turnovers"],
    ["anchor", "림 앞 수직 수비", "block", "fouls"],
    ["clean", "수비 리바운드 확보", "defensiveRebound", "boards"],
    ["tip", "팁인 위치 선정", "offensiveRebound", "offBoards"],
    ["postWall", "포스트 수비 하체", "strength", "misses"],
    ["sprint", "리바운드 후 트랜지션", "stamina", "road"],
    ["hack", "센터 자유투 집중", "freeThrow", "lineMiss"],
  ],
};
const roleNames = {
  PG: "포인트가드",
  SG: "슈팅가드",
  SF: "스몰포워드",
  PF: "파워포워드",
  C: "센터",
};
const box = (s, p) => s.lastMatch?.box?.[0]?.[p.id] ?? {};
const history = (s) => s.history ?? [];
const last = (s) => history(s).at(-1);
const margin = (s) =>
  Math.abs((last(s)?.score[0] ?? 0) - (last(s)?.score[1] ?? 0));
const streak = (s, n, won) =>
  history(s).length >= n &&
  history(s)
    .slice(-n)
    .every((r) => r.won === won);
const count = (rows, test) => rows.filter(test).length;
const bench = (s, p) => s.roster.indexOf(p) >= 5;
const recentMinutes = (s, p) => (box(s, p).seconds ?? 0) / 60;
const careerGames = (s, p) => s.records?.[p.identityId]?.games ?? 0;
const onFloor = (s, p) => recentMinutes(s, p) > 0;
const criteria = {
  assists: (s, p) => box(s, p).ast >= 3,
  turnovers: (s, p) => box(s, p).tov >= 2,
  close: (s, p) => onFloor(s, p) && margin(s) <= 6,
  outsideMiss: (s, p) => box(s, p).threeAtt - box(s, p).threeMade >= 2,
  misses: (s, p) => box(s, p).fga - box(s, p).fgm >= 4,
  paintMiss: (s, p) => {
    const r = box(s, p);
    return r.fga - r.threeAtt - r.fgm + r.threeMade >= 2;
  },
  fouls: (s, p) => box(s, p).pf >= 3,
  road: (s, p) => !s.home && recentMinutes(s, p) >= 14,
  steals: (s, p) => box(s, p).stl >= 2,
  lineMiss: (s, p) => box(s, p).fta > box(s, p).ftm,
  quiet: (s, p) => recentMinutes(s, p) >= 12 && box(s, p).fga <= 4,
  boards: (s, p) => box(s, p).reb >= 5,
  blocks: (s, p) => box(s, p).blk >= 1,
  offBoards: (s, p) => box(s, p).oreb >= 1,
};
const clue = {
  assists: "최근 경기에서 도움을 3개 이상 올렸습니다.",
  turnovers: "최근 경기에서 턴오버가 2개 이상 나왔습니다.",
  close: "6점 차 이내의 접전을 경험했습니다.",
  outsideMiss: "최근 경기에서 3점슛을 2개 이상 놓쳤습니다.",
  misses: "최근 경기에서 놓친 야투가 4개 이상입니다.",
  paintMiss: "최근 경기에서 2점슛을 2개 이상 놓쳤습니다.",
  fouls: "최근 경기 개인 파울이 3개 이상입니다.",
  road: "원정 일정에서 14분 이상 소화했습니다.",
  steals: "최근 경기에서 스틸을 2개 이상 기록했습니다.",
  lineMiss: "최근 경기에서 자유투를 놓쳤습니다.",
  quiet: "12분 이상 뛰면서 야투 시도가 4회 이하였습니다.",
  boards: "최근 경기에서 5리바운드 이상을 기록했습니다.",
  blocks: "최근 경기 블록 장면을 살펴볼 수 있습니다.",
  offBoards: "최근 경기에서 공격 리바운드를 따냈습니다.",
};
const drills = Object.entries(positionDrills).flatMap(([pos, rows]) =>
  rows.map(([id, name, skill, trigger]) => {
    const film = ["turnovers", "fouls", "close", "quiet", "assists"].includes(
      trigger,
    );
    return {
      kind: "drill-" + pos + "-" + id,
      family: "skills",
      cooldown: 18,
      title: roleNames[pos] + " · " + name,
      description: clue[trigger],
      acceptLabel: film ? "영상 수업 편성" : "기술 훈련 편성",
      declineLabel: "회복 우선",
      pick: (s) =>
        s.roster
          .filter(
            (p) =>
              p.pos === pos &&
              !p.injury &&
              p.fatigue <= 70 &&
              (p.attributes?.[skill] ?? 100) < 97 &&
              criteria[trigger](s, p),
          )
          .sort((a, b) => a.attributes[skill] - b.attributes[skill])
          .slice(0, 1),
      effects: {
        money: film ? -0.4 : -0.7,
        skill: [skill, film ? 1 : 1.5],
        fatigue: film ? 1 : 4,
      },
      alternative: { fatigue: -2 },
    };
  }),
);
const roles = {
  PG: ["passing", "ballHandling", "basketballIQ"],
  SG: ["threePoint", "offBallMovement", "perimeterDefense"],
  SF: ["driving", "perimeterDefense", "offBallMovement"],
  PF: ["defensiveRebound", "strength", "interiorDefense"],
  C: ["interiorDefense", "postScoring", "defensiveRebound"],
};
const programs = Object.entries(roles).flatMap(
  ([pos, [primary, secondary, mentorSkill]]) => {
    const select = (s, when) =>
      s.roster
        .filter((p) => p.pos === pos && !p.injury && when(s, p))
        .slice(0, 1);
    const pairs = (s) => {
      const senior = select(
        s,
        (_, p) => p.age >= 31 && careerGames(s, p) >= 8,
      )[0];
      const junior = select(s, (_, p) => p.age <= 24 && p.id !== senior?.id)[0];
      return senior && junior ? [junior, senior] : [];
    };
    const cases = [
      [
        "apprentice",
        "신인 맞춤 교습",
        "선수가 23세 이하이고 현재 능력과 잠재력의 차이가 6 이상입니다.",
        "교습 배정",
        "기존 일정 유지",
        (s) => select(s, (_, p) => p.age <= 23 && p.potential - p.ovr >= 6),
        { money: -0.8, skill: [primary, 1.5], fatigue: 2 },
        {},
      ],
      [
        "benchFilm",
        "벤치 유닛 리허설",
        "최근 출전 시간이 12분 이내인 벤치 선수가 두 번째 유닛을 이끌 수 있도록 준비합니다.",
        "리허설 편성",
        "개인 휴식",
        (s) =>
          select(
            s,
            (st, p) =>
              bench(st, p) &&
              recentMinutes(st, p) > 0 &&
              recentMinutes(st, p) <= 12,
          ),
        { skill: [secondary, 1], fatigue: 3, familiarity: 1 },
        { fatigue: -2 },
      ],
      [
        "mentor",
        "포지션 멘토링",
        "같은 포지션에서 뛰는 베테랑과 유망주가 기술을 함께 연습합니다.",
        "멘토 조 편성",
        "각자 회복",
        pairs,
        { money: -1, skill: [mentorSkill, 2], targetMode: "first", fatigue: 2 },
        { fatigue: -1 },
      ],
      [
        "secondWind",
        "베테랑 일정 조정",
        "32세 이상 선수가 최근 24분 이상 소화했습니다. 전담 회복팀을 배정할 수 있습니다.",
        "회복팀 배정",
        "영상 점검",
        (s) =>
          select(
            s,
            (st, p) =>
              p.age >= 32 && recentMinutes(st, p) >= 24 && p.fatigue >= 10,
          ),
        { money: -0.75, fatigue: -10, condition: 3 },
        { familiarity: 1 },
      ],
      [
        "confidence",
        "로테이션 면담",
        "사기가 55 이하인 선수에게 포지션별 역할을 설명하는 개별 미팅을 마련합니다.",
        "역할 미팅",
        "기술 연습",
        (s) => select(s, (_, p) => (p.morale ?? 65) <= 55),
        { morale: 8, familiarity: 1 },
        { skill: [secondary, 1], fatigue: 2 },
      ],
      [
        "workload",
        "집중 관리 주간",
        "피로가 35 이상인 주전의 부담을 줄이기 위해 추가 치료 일정을 배정합니다.",
        "집중 관리",
        "출전 준비 유지",
        (s) => select(s, (st, p) => !bench(st, p) && p.fatigue >= 35),
        { money: -1, fatigue: -12, condition: 2 },
        { skill: [primary, 0.6], fatigue: 1 },
      ],
      [
        "homecoming",
        "친정 구단전 복기",
        "최근 상대가 선수의 원래 구단이었습니다. 경기 영상 분석과 팬 행사 중 선택합니다.",
        "상대 분석",
        "팬 행사",
        (s) =>
          select(
            s,
            (_, p) =>
              p.team === s.opponent && p.team !== s.team && !!p.sourceSeasonId,
          ),
        { skill: [mentorSkill, 1], familiarity: 2 },
        { fans: 2, fatigue: 2 },
      ],
    ];
    return cases.map(
      ([
        id,
        title,
        description,
        acceptLabel,
        declineLabel,
        pick,
        effects,
        alternative,
      ]) => ({
        kind: "role-" + pos + "-" + id,
        family: "development",
        cooldown: id === "homecoming" ? 29 : 16,
        title: roleNames[pos] + " · " + title,
        description,
        acceptLabel,
        declineLabel,
        pick,
        effects,
        alternative,
      }),
    );
  },
);
const payroll = (s) => s.roster.reduce((sum, p) => sum + (p.salary ?? 0), 0);
const clubStar = (s) => s.roster.slice().sort((a, b) => b.ovr - a.ovr)[0];
const lastTeam = (s) => Object.values(s.lastMatch?.box?.[0] ?? {});
const sumStat = (s, key) => lastTeam(s).reduce((n, p) => n + (p[key] ?? 0), 0);
const ranked = (s) =>
  Object.entries(s.table ?? {})
    .sort((a, b) => b[1].w - a[1].w || b[1].diff - a[1].diff)
    .findIndex(([t]) => t === s.team) + 1;
const clubRows = [
  // Gate, sponsor, and facility choices use the state of this franchise.
  [
    "gate",
    "홈 개막 주간 좌석 배분",
    "첫 홈경기 주간에 유소년 좌석을 늘리거나 기존 예약을 유지합니다.",
    (s) => s.home && s.games <= 5,
    { money: -1.2, fans: 5 },
    { money: 0.8 },
    "유소년 좌석 확대",
    "일반 예매 유지",
  ],
  [
    "sponsorRun",
    "연승 특별 광고",
    "3연승을 기록한 구단에 한시적인 광고 일정이 들어왔습니다.",
    (s) => streak(s, 3, true),
    { money: 3, fatigue: 3 },
    { morale: 2 },
    "광고 촬영",
    "선수단 휴식",
  ],
  [
    "mediaDay",
    "스타 미디어 데이",
    "선수단 최고 OVR이 80 이상입니다. 스타 선수 한 명에게 미디어 일정을 배정할 수 있습니다.",
    (s) => (clubStar(s)?.ovr ?? 0) >= 80,
    { money: 2, fans: 2, fatigue: 4 },
    { fatigue: -3 },
    "인터뷰 편성",
    "회복 시간 확보",
    (s) => [clubStar(s)],
  ],
  [
    "fanTrust",
    "팬 간담회",
    "팬 지지가 30 미만입니다. 간담회를 열어 다음 시즌 운영 방침을 설명합니다.",
    (s) => s.fans < 30,
    { money: -1, fans: 7 },
    { money: 1, fans: -1 },
    "간담회 개최",
    "유료 중계 편성",
  ],
  [
    "sellout",
    "만석 경기 증편",
    "팬 지지 75 이상인 홈 일정에서 임시 인력과 추가 중계 공간을 배정합니다.",
    (s) => s.home && s.fans >= 75,
    { money: 4, fans: -2 },
    { fans: 2 },
    "중계 공간 확대",
    "팬 좌석 유지",
  ],
  [
    "debt",
    "운영 자금 상환 조정",
    "적자 구단에 광고 권리를 일부 제공하는 조건으로 운영비 지원을 제안합니다.",
    (s) => s.money < 0,
    { money: 9, fans: -5 },
    { morale: 1 },
    "단기 재정 지원",
    "운영 독립 유지",
  ],
  [
    "taxReview",
    "사치세 비용 검토",
    "총 연봉이 소프트캡을 넘었습니다. 부대 행사를 줄여 세금 납부 자금을 확보합니다.",
    (s) => payroll(s) > 150,
    { money: 4, fans: -3 },
    { familiarity: 1 },
    "행사 예산 축소",
    "시즌 계획 유지",
  ],
  [
    "smallBudget",
    "저예산 로스터 사업",
    "선수단이 8명 이상이고 총 연봉이 45 M 미만입니다. 육성 모델을 공개하는 행사입니다.",
    (s) => s.roster.length >= 8 && payroll(s) < 45,
    { coins: 2, fans: 2, fatigue: 3 },
    { fatigue: -2 },
    "육성 사례 공개",
    "비공개 훈련",
  ],
  [
    "stadiumWear",
    "경기장 점검 주간",
    "경기장 시설이 3단계 이상입니다. 홈 동선을 개선하거나 정기 점검만 진행합니다.",
    (s) => s.home && s.buildings.stadium >= 3 && s.buildings.stadium < 10,
    { money: -4, building: "stadium" },
    { fans: 1 },
    "동선 개선",
    "정기 점검",
  ],
  [
    "trainerGrant",
    "훈련 장비 지원금",
    "초기 훈련 시설에 대한 외부 장비 지원이 가능합니다. 구단 부담금이 필요합니다.",
    (s) => s.buildings.training <= 2 && s.games >= 6,
    { money: -2.5, building: "training" },
    { money: 0.5 },
    "장비 설치",
    "단기 대여",
  ],
  [
    "medicalWing",
    "의료실 확장",
    "부상자가 2명 이상인 기간에 의료실 확장 예산을 검토합니다.",
    (s) =>
      count(s.roster, (p) => p.injury > 0) >= 2 && s.buildings.medical < 10,
    { money: -3.5, building: "medical" },
    { injury: -1 },
    "의료실 확장",
    "단기 치료 집중",
    (s) => s.roster.filter((p) => p.injury > 0),
  ],
  [
    "academy",
    "아카데미 공개일",
    "훈련 시설 4단계 이상인 구단이 청소년에게 시설을 하루 개방합니다.",
    (s) => s.buildings.training >= 4,
    { fans: 5, familiarity: -1 },
    { familiarity: 2 },
    "시설 개방",
    "팀 연습 유지",
  ],
  [
    "rehabSponsors",
    "회복 시설 협찬",
    "의료 시설 3단계 이상인 구단에 장비 시연 요청이 들어왔습니다.",
    (s) => s.buildings.medical >= 3,
    { money: 2, fans: 2 },
    { condition: 2 },
    "장비 시연",
    "내부 회복 집중",
  ],
  [
    "travel",
    "원정 전세편",
    "원정 일정이고 피로 25 이상인 선수가 3명 이상입니다.",
    (s) => !s.home && count(s.roster, (p) => p.fatigue >= 25) >= 3,
    { money: -2, fatigue: -8 },
    { money: 0.5, fatigue: 1 },
    "전세편 예약",
    "기존 교통편",
  ],
  [
    "rosterDepth",
    "벤치 유닛 공개 연습",
    "벤치 선수가 5명 이상인 로스터에 두 번째 유닛의 공개 연습을 편성합니다.",
    (s) => s.roster.length >= 10,
    { fans: 2, morale: 4, fatigue: 2 },
    { condition: 2 },
    "벤치 유닛 공개",
    "컨디션 관리",
    (s) => s.roster.slice(5),
  ],
  // Current results make each preparation or recovery opportunity available.
  [
    "heartbreak",
    "한 포제션 패배 복기",
    "3점 차 이내로 패했습니다. 종료 직전 작전을 복기하거나 회복 시간을 제공합니다.",
    (s) => last(s) && !last(s).won && margin(s) <= 3,
    { familiarity: 4, fatigue: 1 },
    { fatigue: -3 },
    "작전 복기",
    "회복 시간",
  ],
  [
    "blowout",
    "대승 후 주전 관리",
    "20점 차 이상 승리한 뒤 주전에게 휴식을 줄 수 있습니다.",
    (s) => last(s)?.won && margin(s) >= 20,
    { fatigue: -7, condition: 2 },
    { fans: 3, fatigue: 1 },
    "주전 휴식",
    "팬 인사",
    (s) => s.roster.slice(0, 5),
  ],
  [
    "overtime",
    "연장전 회복 계획",
    "연장전에서 32분 이상 뛴 선수에게 개별 회복 일정을 제공합니다.",
    (s) => s.lastMatch?.quarter > 4,
    { money: -1, fatigue: -10 },
    { morale: 3 },
    "개별 회복",
    "팀 격려",
    (s) => s.roster.filter((p) => recentMinutes(s, p) >= 32),
  ],
  [
    "skid",
    "연패 전술 회의",
    "3연패 뒤 전술 일정을 재배치합니다. 비공개 회의와 공개 설명회 중 선택합니다.",
    (s) => streak(s, 3, false),
    { familiarity: 5, morale: 2 },
    { fans: 3 },
    "전술 회의",
    "팬 설명회",
  ],
  [
    "defensiveStand",
    "저득점 승리 분석",
    "상대를 90점 이하로 묶은 승리입니다. 수비 조합의 성공 장면을 복습합니다.",
    (s) => last(s)?.won && last(s).score[1] <= 90,
    { familiarity: 3, skill: ["perimeterDefense", 0.45] },
    { fatigue: -2 },
    "수비 영상 분석",
    "회복",
  ],
  [
    "shootout",
    "득점전 체력 배분",
    "양 팀이 모두 120점 이상 올렸습니다. 속공을 계속 연습하거나 템포를 조절합니다.",
    (s) => last(s)?.score.every((x) => x >= 120),
    { skill: ["speed", 0.6], fatigue: 3 },
    { fatigue: -4 },
    "전환 훈련",
    "회복 훈련",
  ],
  [
    "coldNight",
    "야투 부진 재정비",
    "팀 야투 성공률이 39% 미만입니다. 슛 기초를 점검할 수 있습니다.",
    (s) =>
      sumStat(s, "fga") >= 45 && sumStat(s, "fgm") / sumStat(s, "fga") < 0.39,
    { money: -1, skill: ["midrange", 0.65] },
    { morale: 3 },
    "슈팅 점검",
    "선수단 면담",
  ],
  [
    "passingShow",
    "패싱 시범 수업",
    "한 경기 팀 어시스트가 28개 이상입니다. 기량을 공개하거나 내부적으로 다듬습니다.",
    (s) => sumStat(s, "ast") >= 28,
    { fans: 4, coins: 1 },
    { familiarity: 2 },
    "시범 수업",
    "전술 훈련",
  ],
  [
    "glass",
    "리바운드 포지셔닝",
    "팀 공격 리바운드가 12개 이상입니다. 추가 공격 기회를 만든 동작을 공유합니다.",
    (s) => sumStat(s, "oreb") >= 12,
    { skill: ["offensiveRebound", 0.6], fatigue: 2 },
    { condition: 2 },
    "박스아웃 실습",
    "회복",
  ],
  [
    "turnoverLab",
    "패스 실수 영상실",
    "한 경기 팀 턴오버가 17개 이상입니다. 패스 각도를 함께 점검합니다.",
    (s) => sumStat(s, "tov") >= 17,
    { familiarity: 2, skill: ["passing", 0.4] },
    { fatigue: -2 },
    "영상 점검",
    "휴식",
  ],
  [
    "foulSchool",
    "파울 관리 워크숍",
    "선수 2명 이상이 최근 경기에서 파울 5개를 기록했습니다.",
    (s) => count(lastTeam(s), (p) => p.pf >= 5) >= 2,
    { money: -0.75, skill: ["basketballIQ", 1.2] },
    { fatigue: -3 },
    "판정 사례 복습",
    "가벼운 회복",
    (s) => s.roster.filter((p) => box(s, p).pf >= 5),
  ],
  [
    "deepBench",
    "벤치 득점 행사",
    "벤치가 35점 이상을 합작했습니다. 벤치 선수들에게 팬 행사 참여 기회를 제공합니다.",
    (s) =>
      s.roster.slice(5).reduce((n, p) => n + (box(s, p).pts ?? 0), 0) >= 35,
    { fans: 3, morale: 4, fatigue: 2 },
    { growth: 0.2 },
    "벤치 팬 행사",
    "성장 리뷰",
    (s) => s.roster.slice(5),
  ],
  [
    "halftime",
    "시즌 중간 점검",
    "정규 시즌 중반에 운영 보고회를 개최할 수 있습니다.",
    (s) => s.games >= 13 && s.games <= 17,
    { money: -1, familiarity: 3, morale: 3 },
    { money: 1 },
    "보고회 개최",
    "운영비 확보",
  ],
  [
    "chase",
    "플레이오프 추격",
    "시즌 후반 7~16위 구단의 추격전입니다. 집중 훈련을 편성할 수 있습니다.",
    (s) => s.games >= 21 && ranked(s) >= 7 && ranked(s) <= 16,
    { skill: ["stamina", 0.8], fatigue: 2 },
    { fatigue: -4 },
    "추격전 훈련",
    "피로 관리",
  ],
  [
    "topSeed",
    "선두권 팬 행사",
    "시즌 후반 리그 상위 3위 안에 든 구단의 홈 행사를 기획합니다.",
    (s) => s.games >= 20 && ranked(s) > 0 && ranked(s) <= 3,
    { money: 2, fans: 3, fatigue: 3 },
    { fatigue: -3 },
    "홈 행사",
    "휴식",
  ],
  // Franchise history and roster composition drive club-identity events.
  [
    "alumni",
    "프랜차이즈 출신 선발",
    "우리 구단 출신 시즌 버전을 가진 선발 3명이 모였습니다.",
    (s) =>
      count(s.roster.slice(0, 5), (p) => p.team === s.team && !p.emergency) >=
      3,
    { fans: 4, morale: 3 },
    { familiarity: 2 },
    "선발 기념 행사",
    "조합 훈련",
    (s) =>
      s.roster.slice(0, 5).filter((p) => p.team === s.team && !p.emergency),
  ],
  [
    "eras",
    "세 시대의 라커룸",
    "세 개 이상의 시대를 대표하는 시즌 버전이 한 선수단에 모였습니다.",
    (s) =>
      new Set(
        s.roster
          .filter((p) => !p.emergency)
          .map((p) => Math.floor(p.year / 10)),
      ).size >= 3,
    { money: -1, fans: 5, coins: 2 },
    { familiarity: 2 },
    "시대별 전시",
    "팀 전술 미팅",
  ],
  [
    "legends",
    "명예의 전당 초청전",
    "명예의 전당 등재 선수의 게임 내 초청 행사를 기획합니다.",
    (s) => s.roster.some((p) => p.legendary),
    { fans: 5, money: 1, fatigue: 3 },
    { morale: 3 },
    "초청 행사",
    "개인 일정",
    (s) => s.roster.filter((p) => p.legendary),
  ],
  [
    "awardNight",
    "수상 경력 선수의 밤",
    "MVP 경력 선수가 로스터에 합류했습니다. 수상 경력을 다루는 구단 전시를 열 수 있습니다.",
    (s) => s.roster.some((p) => p.awards?.includes("mvp")),
    { money: -1, fans: 6, coins: 2 },
    { morale: 2 },
    "구단 전시",
    "동료 격려",
    (s) => s.roster.filter((p) => p.awards?.includes("mvp")),
  ],
  [
    "starPair",
    "올스타 조합 공개",
    "올스타 경력이 있는 선수가 2명 이상입니다. 두 선수의 합을 조명합니다.",
    (s) => count(s.roster, (p) => p.awards?.includes("allStar")) >= 2,
    { money: 2, morale: 2, fatigue: 2 },
    { familiarity: 3 },
    "합동 인터뷰",
    "조합 리허설",
    (s) => s.roster.filter((p) => p.awards?.includes("allStar")).slice(0, 2),
  ],
  [
    "kids",
    "루키 라인업의 날",
    "루키 버전 3명 이상이 함께 뛰는 구단에 청소년 팬 프로그램을 엽니다.",
    (s) => count(s.roster, (p) => p.version === "ROOKIE" && !p.emergency) >= 3,
    { morale: 4, fans: 3, fatigue: 1 },
    { growth: 0.3 },
    "청소년 프로그램",
    "개별 피드백",
    (s) => s.roster.filter((p) => p.version === "ROOKIE" && !p.emergency),
  ],
  [
    "veterans",
    "베테랑 라운드테이블",
    "베테랑 버전 선수가 3명 이상입니다. 시즌 경험을 팀에 전달할 수 있습니다.",
    (s) => count(s.roster, (p) => p.version === "VETERAN") >= 3,
    { familiarity: 4, morale: 2 },
    { fatigue: -4 },
    "라운드테이블",
    "일정 조정",
    (s) => s.roster.filter((p) => p.version === "VETERAN"),
  ],
  [
    "defenders",
    "수비수 클리닉",
    "수비 수상 경력 선수가 후배들에게 직접 수비 동작을 시범 보입니다.",
    (s) =>
      s.roster.some((p) =>
        p.awards?.some((a) => ["dpoy", "allDefense"].includes(a)),
      ),
    { skill: ["perimeterDefense", 0.75], fatigue: 2 },
    { fans: 3 },
    "수비 실습",
    "영상 공개",
  ],
  [
    "record",
    "구단 통산 기록전",
    "우리 팀에서 통산 1,000점 이상 기록한 현역 선수가 있습니다.",
    (s) => s.roster.some((p) => s.records?.[p.identityId]?.pts >= 1000),
    { fans: 5, morale: 4, money: -1 },
    { morale: 2 },
    "기록 기념전",
    "팀 내 기념",
    (s) => s.roster.filter((p) => s.records?.[p.identityId]?.pts >= 1000),
  ],
  [
    "rematch",
    "지난 시즌 챔피언과 재회",
    "지난 시즌 우승팀과 맞붙었습니다. 원정 응원단이나 상대 분석 지원을 선택합니다.",
    (s) => s.seasons?.at(-1)?.champion === s.opponent && !!s.opponent,
    { money: -1, fans: 4, morale: 3 },
    { familiarity: 3 },
    "응원단 지원",
    "상대 분석",
  ],
  [
    "banner",
    "우승 배너 행사",
    "직전 시즌 우승 구단의 새 시즌 홈 일정입니다.",
    (s) => s.home && s.games < 8 && s.seasons?.at(-1)?.champion === s.team,
    { fans: 7, money: 2 },
    { morale: 4 },
    "배너 행사",
    "선수단 만찬",
  ],
  [
    "rebuild",
    "재건 과정 공개",
    "직전 시즌 20위 이하였던 구단이 젊은 로스터의 새 시즌 계획을 발표합니다.",
    (s) =>
      s.seasons?.at(-1)?.rank >= 20 && count(s.roster, (p) => p.age <= 24) >= 3,
    { fans: 4, coins: 2 },
    { growth: 0.4 },
    "육성 계획 발표",
    "개별 훈련",
    (s) => s.roster.filter((p) => p.age <= 24),
  ],
  [
    "retired",
    "은퇴 선수 특별석",
    "구단 은퇴 기록이 생긴 뒤 홈 경기에서 기념 좌석을 마련합니다.",
    (s) => s.home && s.retired?.length > 0,
    { money: -1.5, fans: 5, morale: 2 },
    { fans: 1 },
    "기념 좌석 설치",
    "경기장 안내",
  ],
];
const clubEvents = clubRows.map(
  ([
    id,
    title,
    description,
    when,
    effects,
    alternative,
    acceptLabel,
    declineLabel,
    pick,
  ]) => ({
    kind: "club-" + id,
    family: "club",
    cooldown: 20,
    title,
    description,
    when,
    pick,
    effects,
    alternative,
    acceptLabel,
    declineLabel,
  }),
);
export const events = [
  ...originalEvents,
  ...drills,
  ...programs,
  ...clubEvents,
];
