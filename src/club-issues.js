import { addClubFollowups } from "./club-story.js";
import { available } from "./health.js";
import { clamp } from "./rules.js";
import { addLockerRoomIssue } from "./locker-room-issues.js";

const words = (ko, en) => ({ko, en});
const option = (id, ko, en, koEffect, enEffect, effects, review) => ({
  id, label: words(ko,en), detail: words(koEffect,enEffect), effects, review,
});
const sensiblePlayer = p => !p.temporary && !p.emergency && available(p);


// Only the decision is saved. Looking at a desk offer never advances the game RNG.
function candidates(s) {
  const history=s.history, previous=history.at(-1), last=s.lastMatch;
  if (!previous || previous.season!==s.season || !last?.box?.[0]) return [];
  const games=s.games, box=last.box[0], roster=s.roster.filter(sensiblePlayer);
  const active=roster.filter(p=>box[p.id]?.seconds>0);
  const offers=[];
  const add=(kind,title,detail,choices,p,evidence={})=>{
    offers.push({id:[s.season,history.length,kind,p?.identityId??"club"].join("/"),
      kind,title,detail,choices,...(p?{playerId:p.id,name:p.name,identityId:p.identityId}:{}),evidence});
  };

  if ((previous.quarter??last.quarter)>4) {
    const regular=[...active].sort((a,b)=>box[b.id].seconds-box[a.id].seconds)[0];
    if (regular) add("overtimeMedia",words("연장 직후 추가 출연 요청","An extra broadcast after overtime"),
      words("연장전을 마친 뒤 방송사가 최다 출전 선수의 다음 날 촬영을 요청했습니다.",
        "After overtime, a broadcaster wants a next-day shoot with the player who logged the most minutes."),[
        option("tape","코치의 영상 해설","Send the coaching tape","선수 피로 −2 · 코치가 해설 녹음","Player fatigue −2 · a coach records the breakdown",{fatigue:-2},"minutes"),
        option("short","짧은 현장 인터뷰","A short player interview","선수 피로 +1 · 팬 지지 +1","Player fatigue +1 · fan support +1",{fatigue:1,fans:1},"minutes"),
      ],regular);
  }

  // Reporters can ask about a mistake, but no quote or private incident is attributed to a real person.
  const young=active.filter(p=>p.age<=25 && box[p.id].tov>=3)
    .sort((a,b)=>box[b.id].tov-box[a.id].tov)[0];
  if (!previous.won && young) {
    const turnovers=box[young.id].tov;
    add("pressTurnovers",words("패전 뒤 마이크 앞에 설 사람","Who takes the postgame questions?"),
      words(`지난 패배에서 턴오버 ${turnovers}개를 기록한 젊은 선수에게 지역 방송이 후속 인터뷰를 요청했습니다.`,
        `After a loss and ${turnovers} turnovers, a local station wants a follow-up with a young player.`),[
        option("coach","감독이 답한다","Coach takes the interview","선수 부담 −3 · 팀 운영을 감독이 설명","Player stress −3 · coach explains the system",{stress:-3},"press"),
        option("together","둘이 함께 답한다","Share the microphone","선수 사기 +2 · 인터뷰 부담 +1","Player morale +2 · stress +1",{morale:2,stress:1},"press"),
      ],young,{turnovers});
  }

  const gap=p=>100-(s.records?.[p.identityId]?.pts??0)%100;
  const near=active.filter(p=>(s.records?.[p.identityId]?.pts??0)>=90 && gap(p)<=8)
    .sort((a,b)=>gap(a)-gap(b))[0];
  if (near) {
    const needed=gap(near), target=s.records[near.identityId].pts+needed;
    add("milestone",words("개인 기록까지 한 경기","One game from a milestone"),
      words(`구단 통산 ${target}득점까지 ${needed}점. 중계진이 다음 경기의 공격 계획을 묻습니다.`,
        `A player is ${needed} points from ${target} for the club. The broadcast crew asks about the game plan.`),[
        option("looks","슛 기회를 약속한다","Promise shot opportunities","다음 경기 야투 시도 6회 약속 · 이행 시 사기 +2, 미달 시 −1","Promise 6 field-goal attempts · morale +2 if kept, −1 if missed",{},"shots"),
        option("rotation","평소 역할을 유지한다","Keep the usual role","슛 배분 약속 없이 다음 경기 기록을 확인","Keep shot distribution open and review the points after the game",{},"points"),
      ],near,{needed,target});
  }

  const fouled=active.filter(p=>box[p.id].pf>=6).sort((a,b)=>box[b.id].seconds-box[a.id].seconds)[0];
  if (fouled) {
    add("foulFilm",words("6반칙 퇴장 영상","Six fouls on film"),
      words("휘슬 여섯 번에 로테이션이 끊겼습니다. 다음 경기 전, 선수와 복기할 시간이 있습니다.",
        "A foul-out disrupted the rotation. There is time for a review with the player before tipoff."),[
        option("film","개인 영상 미팅","Individual film session","선수 피로 +1 · 전술 숙련 +1, 다음 경기 반칙 확인","Player fatigue +1 · team familiarity +1, then review next-game fouls",{fatigue:1,familiarity:1},"fouls"),
        option("fresh","짧게 듣고 휴식","Listen and give space","선수 부담 −2 · 다음 경기 반칙 확인","Player stress −2, then review next-game fouls",{stress:-2},"fouls"),
      ],fouled);
  }

  const boards=side=>Object.values(side??{}).reduce((total,line)=>total+(line.oreb??0),0);
  const ownBoards=boards(box), opponentBoards=boards(last.box[1]);
  const starters=last.starters?.[0];
  const big=roster.filter(p=>["PF","C"].includes(p.pos) && starters && !starters.includes(p.id) && box[p.id])
    .sort((a,b)=>(box[b.id].reb??0)-(box[a.id].reb??0))[0];
  if (big && opponentBoards>=8 && opponentBoards>=ownBoards+3) {
    add("secondChances",words("상대에게 넘긴 두 번째 공격","Too many second chances"),
      words(`상대 공격리바운드 ${opponentBoards}개, 우리 ${ownBoards}개. 벤치 빅맨에게 자리를 내줄까요?`,
        `They grabbed ${opponentBoards} offensive rebounds to your ${ownBoards}. Make room for a reserve big?`),[
        option("shift","빅맨에게 한 구간 맡긴다","Give the reserve big a shift","다음 경기 12분 약속 · 이행 시 사기 +2, 미달 시 −1","Promise 12 minutes · morale +2 if kept, −1 if missed",{},"reserveMinutes"),
        option("film","기존 조합으로 박스아웃 복기","Review box-outs with this unit","출전 약속 없이 전술 숙련 +1 · 팀 훈련으로 선수단 피로 +1","No minutes promise · team familiarity +1, squad fatigue +1",{familiarity:1,squadFatigue:1},"opponentBoards"),
      ],big,{ownBoards,opponentBoards});
  }

  addLockerRoomIssue(s,active,add);

  // These are fictional club requests in defined parts of a season, not reports of actual events.
  if (!s.home && games>=4 && active.length) {
    add("familyTravel",words("가족과 함께할 원정 전날","Family time before a road trip"),
      words("원정 운영팀이 선수단의 가족 시간을 확보할 두 일정을 준비했습니다. 두 안 모두 전원이 경기에 합류합니다.",
        "The travel office has two options for making family time available before the trip. Everyone can still make tipoff."),[
        option("travel","별도 합류편 마련","Arrange separate travel","원정비 0.02 M · 선수단 부담 −1","Travel desk costs 0.02 M · squad stress −1",{money:-0.02,squadStress:-1},"travel"),
        option("local","출발 전 일정 비우기","Clear the pre-trip day","팀 이동 유지 · 선수단 피로 −1, 전술 숙련 −1","Travel together · squad fatigue −1, team familiarity −1",{squadFatigue:-1,familiarity:-1},"travel"),
      ]);
  }

  const volunteers=active.filter(p=>p.fatigue<60);
  const rep=volunteers.sort((a,b)=>(b.morale??65)-(a.morale??65))[0];
  if (s.home && games>=3 && rep) {
    add("civicForum",words("홈경기장 지역 공개 포럼","A community forum at the arena"),
      words("지역 단체가 경기장에 주민 안내 부스를 엽니다. 구단에 현장 지원 방식을 골라 달라고 했습니다.",
        "Community organizers are opening a civic information booth at the arena. They ask how the club can help."),[
        option("represent","선수단 대표와 함께","Send a player representative","선수 피로 +2 · 팬 지지 +2","Player fatigue +2 · fan support +2",{fatigue:2,fans:2},"minutes"),
        option("staff","안내 인력 배치","Staff the information desk","운영비 0.01 M · 팬 지지 +1, 선수 일정 유지","Operations cost 0.01 M · fan support +1, player schedule intact",{money:-0.01,fans:1},"community"),
      ],rep);
  }

  if (s.home && games>=1) {
    add("arenaAccess",words("첫 관람을 준비하는 가족들","Families planning their first game"),
      words("소음에 민감한 관중을 위해 기존 관람 지원을 넓혀 달라는 요청이 왔습니다.",
        "Fans with sensory sensitivities ask for more help planning their first visit."),[
        option("guides","현장 동행 인력 배치","Add on-site guides","운영비 0.03 M · 팬 지지 +2","Operations cost 0.03 M · fan support +2",{money:-0.03,fans:2},"community"),
        option("preview","관람 동선 사전 공개","Publish a pre-visit guide","운영비 0.005 M · 팬 지지 +1","Operations cost 0.005 M · fan support +1",{money:-0.005,fans:1},"community"),
      ]);
  }
  addClubFollowups(s,add);
  return offers;
}

function floorClock(seconds) {
  return Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");
}

function publicOffer(offer) {
  return {...offer,choices:offer.choices.map(({id,label,detail})=>({id,label,detail}))};
}

function recentAppearances(book) {
  // Receipts in earlier saves record decisions, but not skipped opportunities.
  return book?.appearances??(book?.history??[]).filter(r=>r.kind && Number.isInteger(r.game))
    .map(r=>({game:r.game-1,season:r.season,kind:r.kind,identityId:r.identityId}));
}

function select(s) {
  if (s.mode!=="career" || s.phase!=="regular" || s.match || s.pending?.length || s.reward) return null;
  // Two optional desk windows in eight rounds. Passing costs nothing and doesn't move the offer.
  const phase=[...(s.team??"")].reduce((n,c)=>n+c.charCodeAt(0),s.season-2020)%8;
  const day=s.games+phase, block=Math.floor(day/8);
  // Shift later windows with the fixture list. The desk stays quiet between stories.
  const fixture=s.calendar?.[block*8]?.find(pair=>pair.includes(s.team));
  const opponent=fixture?.find(team=>team!==s.team);
  const offset=block && opponent ? [...opponent].reduce((n,c)=>n+c.charCodeAt(0),block+s.season) : 0;
  const early=2-offset%2, late=5+Math.floor(offset/2)%2;
  if (day%8!==early && day%8!==late) return null;
  const book=s.clubIssues;
  const pending=s.relationships?.decision;
  const offers=candidates(s).filter(o=>book?.seen?.[o.kind]!==s.season &&
    !(pending?.season===s.season && pending.game===s.history.length && pending.response==="trust" &&
      o.identityId && o.identityId===pending.identityId && o.choices.some(c=>["shots","reserveMinutes"].includes(c.review))));
  const appearances=recentAppearances(book);
  const previous=appearances.at(-1);
  const eligible=offers.filter(o=>{
    if (!o.choices.every(c=>!(c.effects.money<0) || s.money>=-c.effects.money)) return false;
    // A skipped story also gets time off. The clock spans season changes and playoff games.
    if (appearances.some(a=>a.kind===o.kind && (a.season===s.season || s.history.length-a.game<36))) return false;
    const sequel=o.evidence.parentGame!=null;
    if (sequel && previous?.parentGame!=null && s.history.length-previous.game<=8) return false;
    if (!sequel && o.identityId && previous?.identityId===o.identityId && s.history.length-previous.game<=8) return false;
    return true;
  });
  // Let an outstanding thread continue inside its short window. For new stories give
  // equal evidence a turn across seasons before returning to a familiar situation.
  const lastAppearance=o=>appearances.findLast(a=>a.kind===o.kind)?.game??-Infinity;
  return eligible.sort((a,b)=>Number(b.evidence.parentGame!=null)-Number(a.evidence.parentGame!=null) ||
    lastAppearance(a)-lastAppearance(b))[0]??null;
}

export function getClubIssue(s) {
  const decision=s.clubIssues?.decision;
  if (s.mode!=="career" || s.phase!=="regular" || s.match || s.pending?.length || s.reward) return null;
  if (decision?.season===s.season && decision.game===s.history.length) return decision.offer;
  const offer=select(s);
  return offer ? publicOffer(offer) : null;
}

// Called at tipoff so browsing the desk stays read-only and reloading cannot reroll it.
export function rememberClubIssueAtTipoff(s) {
  const offer=getClubIssue(s);
  if (!offer) return;
  const book=s.clubIssues??={};
  const entry={game:s.history.length,season:s.season,kind:offer.kind,identityId:offer.identityId,
    parentGame:offer.evidence?.parentGame};
  book.appearances=[...recentAppearances(book),entry].slice(-32);
}

export function respondToClubIssue(s,{id,choice}) {
  const book=s.clubIssues;
  if (book?.decision?.season===s.season && book.decision.game===s.history.length)
    throw Error("이미 처리한 구단 안건입니다.");
  const offer=select(s), selected=offer?.choices.find(c=>c.id===choice);
  if (!offer || offer.id!==id || !selected || (selected.effects.money<0 && s.money< -selected.effects.money))
    throw Error("선택을 확인하세요.");
  const p=offer.identityId && s.roster.find(p=>p.identityId===offer.identityId);
  const effects=selected.effects;
  if (effects.money) {
    s.money+=effects.money;
    s.finance??={};
    s.finance.operations=(s.finance.operations??0)+effects.money;
  }
  if (effects.fans) s.fans=clamp((s.fans??35)+effects.fans,0,100);
  if (effects.familiarity) s.familiarity=clamp((s.familiarity??0)+effects.familiarity,0,100);
  for (const player of s.roster.filter(p=>!p.temporary && !p.emergency)) {
    if (effects.squadStress) player.stress=clamp((player.stress??20)+effects.squadStress,0,100);
    if (effects.squadFatigue) player.fatigue=clamp((player.fatigue??0)+effects.squadFatigue,0,100);
  }
  for (const [key,base] of [["stress",20],["morale",65],["fatigue",0]]) {
    if (p && effects[key]) p[key]=clamp((p[key]??base)+effects[key],0,100);
  }
  const log=s.clubIssues??={};
  (log.seen??={})[offer.kind]=s.season;
  log.decision={game:s.history.length,season:s.season,review:selected.review,
    offer:{...publicOffer(offer),response:choice}};
}

export function settleClubIssue(s,m) {
  const decision=s.clubIssues?.decision;
  if (s.mode!=="career" || !decision) return;
  delete s.clubIssues.decision;
  if (decision.season!==s.season) return;
  const {offer,review}=decision;
  const chosen=offer.choices.find(c=>c.id===offer.response);
  const p=offer.identityId && s.roster.find(p=>p.identityId===offer.identityId);
  const live=offer.identityId && m.sides[0].find(p=>p.identityId===offer.identityId);
  const row=live && m.box[0][live.id];
  let outcome="completed",detail=chosen.detail;
  if (review==="teamMargin") {
    detail=words(`${chosen.label.ko} · 다음 경기 ${m.score[0]}–${m.score[1]}`,`${chosen.label.en} · next game ${m.score[0]}–${m.score[1]}`);
  } else if (review==="travel") {
    const played=Object.values(m.box[0]).filter(r=>r.seconds>0).length;
    detail=words(`${chosen.label.ko} · 원정 경기 ${played}명 출전`,`${chosen.label.en} · ${played} player${played===1?"":"s"} appeared on the road`);
  } else if (!["community","opponentBoards"].includes(review) && (!row || !available(live))) {
    outcome="excused";
    detail=words("출전할 수 없어 이번 경기 기록은 평가하지 않았습니다.","Unavailable for this game; no playing commitment was assessed.");
  } else if (review==="shots" || review==="points") {
    const record=row.pts>=offer.evidence.needed;
    const summary=words(record?"구단 통산 기록 도달":"구단 통산 기록 도전 중",record?"Club milestone reached":"Club milestone still ahead");
    detail=words(`야투 시도 ${row.fga}회 · ${row.pts}득점 · ${summary.ko}`,`${row.fga} shot attempts · ${row.pts} points · ${summary.en}`);
    if (review==="shots") {
      const kept=row.fga>=6;
      outcome=kept?"kept":"missed";
      if (p) p.morale=clamp((p.morale??65)+(kept?2:-1),0,100);
      detail=words(`${kept?"슛 기회 약속 이행":"슛 기회 약속 미달"} · ${detail.ko}`,`${kept?"Shot promise kept":"Shot promise missed"} · ${detail.en}`);
    }
  } else if (review==="reserveMinutes" || review==="opponentBoards") {
    const rebounds=Object.values(m.box[1]).reduce((n,r)=>n+(r.oreb??0),0);
    detail=words(`상대 공격리바운드 ${offer.evidence.opponentBoards} → ${rebounds}개`,`Opponent offensive boards: ${offer.evidence.opponentBoards} → ${rebounds}`);
    if (review==="reserveMinutes") {
      const kept=row.seconds>=720;
      outcome=kept?"kept":"missed";
      if (p) p.morale=clamp((p.morale??65)+(kept?2:-1),0,100);
      const clock=floorClock(row.seconds);
      detail=words(`출전 ${clock} / 약속 12분 · ${detail.ko}`,`Played ${clock} / 12:00 promised · ${detail.en}`);
    }
  } else if (review==="press") {
    detail=words(`인터뷰 뒤 첫 경기 · 턴오버 ${row.tov}개 · 어시스트 ${row.ast}개`,`First game after the interview · ${row.tov} turnovers · ${row.ast} assists`);
  } else if (review==="fouls") {
    detail=words(`지난 경기 6반칙 · 이번 경기 ${row.pf}반칙`,`Six fouls last game · ${row.pf} this game`);
  } else if (review==="minutes") {
    const clock=floorClock(row.seconds);
    detail=words(`${chosen.label.ko} · 이번 경기 출전 ${clock}`,`${chosen.label.en} · played ${clock} this game`);
  }
  s.clubIssues.lastResult={game:s.history.length,season:s.season,kind:offer.kind,name:offer.name,identityId:offer.identityId,choiceId:chosen.id,title:offer.title,choiceLabel:chosen.label,detail,outcome};
  s.clubIssues.history=[...(s.clubIssues.history??[]),s.clubIssues.lastResult].slice(-5);
}
