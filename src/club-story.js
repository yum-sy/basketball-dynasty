import {available} from "./health.js";

const text=(ko,en)=>({ko,en});

function choice(id,ko,en,koDetail,enDetail,effects,review="community") {
  return {id,label:text(ko,en),detail:text(koDetail,enDetail),effects,review};
}

// A promise describes opportunity. Six attempts never imply a made basket, and a
// completed bench shift never implies that the team won or collected more boards.
function minutesDebrief(receipt,offer) {
  if (receipt.choiceId!=="shift" || !["kept","missed"].includes(receipt.outcome)) return;
  if (receipt.outcome==="missed") {
    offer("minutesDebrief",text("벤치 빅맨과 다시 앉을 시간","The missed bench shift"),
      text("약속한 12분을 채우지 못했습니다. 어디서 출전 계획이 달라졌는지 선수와 영상을 보며 짚을까요?",
        "The reserve big did not get the promised 12 minutes. Do you bring the substitution tape to the meeting?"),[
        choice("listen","먼저 이유를 듣는다","Let the player speak first","선수 부담 −2 · 추가 영상 일정 없음","Player stress −2 · no extra film session",{stress:-2},"minutes"),
        choice("rewind","로테이션 영상을 함께 복기","Review the rotation together","팀 전술 숙련 +1 · 선수 피로 +1","Team familiarity +1 · player fatigue +1",{familiarity:1,fatigue:1},"minutes"),
      ]);
  } else {
    offer("minutesDebrief",text("그 12분을 벤치가 함께 본다면","What can the bench learn from that shift?"),
      text("로테이션에서 약속한 12분을 지켰습니다. 다음 벤치 미팅의 설명을 누구에게 맡길까요?",
        "The reserve got the promised 12 minutes. Who should walk the bench unit through that shift?"),[
        choice("player","뛴 선수가 설명한다","Let the big lead the review","선수 사기 +2 · 준비로 피로 +1","Player morale +2 · fatigue +1 from preparing",{morale:2,fatigue:1},"minutes"),
        choice("staff","코치가 영상을 정리한다","Have the assistant break it down","운영비 0.01 M · 팀 전술 숙련 +1","Operations cost 0.01 M · team familiarity +1",{money:-.01,familiarity:1},"minutes"),
      ]);
  }
}

function shotDebrief(receipt,offer) {
  if (receipt.choiceId!=="looks" || !["kept","missed"].includes(receipt.outcome)) return;
  if (receipt.outcome==="kept") {
    offer("shotDebrief",text("여섯 번의 슛, 다음 영상 미팅","Six looks on film"),
      text("약속한 슛 기회가 실제로 나왔습니다. 개인 슛 준비와 패스를 만든 동료들의 움직임 중 무엇을 복기할까요?",
        "The promised attempts came. Review the shooter's preparation or the teammates who helped create the looks?"),[
        choice("shot","선수 개인과 복기","Work with the shooter","선수 사기 +2 · 영상 준비로 피로 +1","Player morale +2 · fatigue +1 from film prep",{morale:2,fatigue:1},"minutes"),
        choice("passes","팀 공격 장면으로 복기","Study the passes as a unit","팀 전술 숙련 +1 · 선수단 피로 +1","Team familiarity +1 · squad fatigue +1",{familiarity:1,squadFatigue:1},"teamMargin"),
      ]);
  } else {
    offer("shotDebrief",text("약속보다 적었던 슛 기회","Fewer looks than promised"),
      text("슛 여섯 번을 약속했지만 기회가 모자랐습니다. 다음 작전 회의에서 누가 먼저 그 이유를 짚을까요?",
        "The player got fewer than the six attempts you promised. Who gets the first word at the next review?"),[
        choice("own","감독이 선수와 따로 이야기","Meet privately and own the call","선수 부담 −2 · 단체 시간 유지","Player stress −2 · group schedule unchanged",{stress:-2},"minutes"),
        choice("trace","패스 경로를 팀과 되짚기","Trace the passing lanes together","팀 전술 숙련 +2 · 선수단 피로 +1","Team familiarity +2 · squad fatigue +1",{familiarity:2,squadFatigue:1},"teamMargin"),
      ]);
  }
}

function mediaBoundary(receipt,offer) {
  if (receipt.outcome!=="completed" || !["coach","together"].includes(receipt.choiceId)) return;
  const coach=receipt.choiceId==="coach";
  offer("mediaBoundary",coach?text("감독이 받았던 질문","The question the coach answered"):
    text("공동 인터뷰 그다음","After the shared interview"),
    coach?text("지난 패배 때 감독이 마이크를 맡았습니다. 방송사는 선수도 참여할 수 있는 짧은 후속 코너를 제안했습니다.",
      "You handled the questions after the loss. The station has offered an optional follow-up with the player."):
    text("선수와 감독이 함께 인터뷰한 뒤 방송사가 경기 영상을 놓고 다시 만나자고 했습니다. 출연은 선택입니다.",
      "After your joint interview, the station asks for another appearance to break down the film. Participation is optional."),[
      coach?choice("check","선수와 비공개로 의향 확인","Discuss the invitation in private","선수 부담 −2 · 구단은 출연을 약속하지 않음","Player stress −2 · no appearance booked",{stress:-2},"minutes"):
        choice("edit","선수가 고른 장면을 사전 녹화","Offer a player-led taped segment","선수 사기 +1 · 준비로 피로 +1, 선수에게 편집권","Player morale +1 · fatigue +1, player gets final edit",{morale:1,fatigue:1},"minutes"),
      choice("assist","코치가 대신 장면을 해설","Have an assistant explain the play","운영비 0.01 M · 팬 지지 +1, 선수 일정 유지","Operations cost 0.01 M · fan support +1, player's schedule intact",{money:-.01,fans:1},"community"),
    ]);
}

function accessibleArrival(receipt,offer,s) {
  if (!s.home || receipt.outcome!=="completed" || !["guides","preview"].includes(receipt.choiceId)) return;
  if (receipt.choiceId==="guides") {
    offer("accessibleArrival",text("안내 직원의 다음 배치","Where the arena guides go next"),
      text("첫 관람을 돕던 직원들이 입구에서 좌석까지의 인수인계를 연습하자고 합니다. 다음 홈경기 전에 무엇을 준비할까요?",
        "The guides who helped first-time visitors want to rehearse the handoff from entrance to seat. What should be ready by the next home game?"),[
        choice("walk","동선 따라 직원 리허설","Rehearse the route with ushers","운영비 0.02 M · 팬 지지 +2","Operations cost 0.02 M · fan support +2",{money:-.02,fans:2}),
        choice("card","입구별 안내 카드 배포","Print entrance-specific route cards","운영비 0.005 M · 팬 지지 +1","Operations cost 0.005 M · fan support +1",{money:-.005,fans:1}),
      ]);
  } else {
    offer("accessibleArrival",text("관람 안내를 보고 온 질문","Questions after the pre-visit guide"),
      text("사전 안내를 본 가족들이 소리가 커질 때 자리를 잠시 비울 수 있는 경로를 묻습니다. 답을 어디에 마련할까요?",
        "Families who read the guide ask how to step away when the arena gets loud. Where should they be able to find the answer?"),[
        choice("map","조용한 공간까지 동선 표시","Mark routes to quieter areas","운영비 0.01 M · 팬 지지 +1","Operations cost 0.01 M · fan support +1",{money:-.01,fans:1}),
        choice("desk","입장 시간 전담 데스크","Staff a desk during arrivals","운영비 0.03 M · 팬 지지 +2","Operations cost 0.03 M · fan support +2",{money:-.03,fans:2}),
      ]);
  }
}

function travelRoutine(receipt,offer,s) {
  if (s.home || receipt.outcome!=="completed" || !["travel","local"].includes(receipt.choiceId)) return;
  if (receipt.choiceId==="travel") {
    offer("travelRoutine",text("따로 합류한 선수들의 브리핑","One scouting report, two arrivals"),
      text("별도 합류편을 마련했던 원정 뒤, 운영팀은 이동 시간이 달라도 상대 분석을 같은 내용으로 전달할 방법을 묻습니다.",
        "After arranging separate travel, the staff wants everyone to get the same scouting report across different arrival times."),[
        choice("clips","이동 전 짧은 영상 배포","Send clips before departure","운영비 0.01 M · 팀 전술 숙련 +1","Operations cost 0.01 M · team familiarity +1",{money:-.01,familiarity:1},"travel"),
        choice("reconvene","도착 뒤 함께 브리핑","Meet together after arrival","팀 전술 숙련 +2 · 선수단 피로 +1","Team familiarity +2 · squad fatigue +1",{familiarity:2,squadFatigue:1},"travel"),
      ]);
  } else {
    offer("travelRoutine",text("비워 둔 원정 전날을 이어갈까?","Keep the pre-trip day clear?"),
      text("지난 원정에는 출발 전날 일정을 비웠습니다. 다음 원정 분석을 언제 소화할지 코치들이 결정을 기다립니다.",
        "You cleared the pre-trip day last time. The coaches need to know when to cover the next opponent."),[
        choice("cards","예약 발송한 요약본으로 대체","Schedule a short scouting note","운영비 0.01 M · 선수단 부담 −1","Operations cost 0.01 M · squad stress −1",{money:-.01,squadStress:-1},"travel"),
        choice("walk","출발 당일 워크스루","Walk through on travel day","팀 전술 숙련 +1 · 선수단 피로 +1","Team familiarity +1 · squad fatigue +1",{familiarity:1,squadFatigue:1},"travel"),
      ]);
  }
}

const branches=new Map([
  ["secondChances",{run:minutesDebrief,player:true}],
  ["milestone",{run:shotDebrief,player:true}],
  ["pressTurnovers",{run:mediaBoundary,player:true}],
  ["arenaAccess",{run:accessibleArrival}],
  ["familyTravel",{run:travelRoutine}],
]);

export function addClubFollowups(s,add) {
  const reports=s.clubIssues?.history??[];
  for (const r of [...reports].reverse()) {
    const branch=branches.get(r.kind), age=s.history.length-r.game;
    if (!branch || r.season!==s.season || !Number.isInteger(r.game) || age<1 || age>8) continue;
    const player=branch.player && r.identityId && s.roster.find(p=>p.identityId===r.identityId);
    if (branch.player && (!player || player.temporary || player.emergency || !available(player))) continue;
    branch.run(r,(kind,title,detail,choices)=>{
      if (s.clubIssues.seen?.[kind]!==s.season)
        add(kind,title,detail,choices,player||undefined,{parentKind:r.kind,parentGame:r.game});
    },s);
  }
}
