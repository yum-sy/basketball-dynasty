import { events } from "../data/events.js";
import { franchiseChallenges } from "../data/franchise-milestones.js";
import { clubCopy, drillCopy, roleCopy, drillClues } from "../data/event-copy-en.js";
import { translateGame } from "./game-locale.js";

// Saves keep canonical Korean text and stable event IDs. Translate when showing the offer or journal.
const roles = {PG: "Point guard", SG: "Shooting guard", SF: "Small forward", PF: "Power forward", C: "Center"};
const words = new Map(Object.entries({
  ...drillClues,
  "구단 이벤트":"Club event", "제안 수락":"Accept offer",
  "스폰서 제안 · 운영 자금 +4 M, 팬 지지 −1":"Sponsorship offer: gain $4M in operating funds and lose 1 fan support.",
  "훈련 캠프 · 2 M을 투자해 선수단을 성장시킵니다.":"Training camp: spend $2M on team development.",
  "영상 수업 편성": "Schedule a film session", "기술 훈련 편성": "Schedule a skills session",
  "회복 우선": "Prioritize recovery", "거절": "Decline", "수락": "Accept", "패스": "Pass",
  "변동 없음": "No change", "대상 선수 변경으로 종료": "Offer closed because the selected players changed",
  "대상 선수가 변경되었습니다. 다른 선택으로 제안을 종료하세요.": "The selected players changed. Choose the other option to close this offer.",
  "이벤트 선택을 확인하세요.": "Select an event response.", "이벤트를 확인할 수 없습니다.": "This event could not be found.",
  "운영 자금이 부족합니다.": "The club has insufficient operating funds.",
  "첫 승리": "First win", "리그 우승": "League champions", "타워 정복": "Tower champions",
  "90일 재정 회복": "Ninety days of financial recovery", "도시의 홈 코트": "The city's home court",
  "시설 종합 투자": "Investment across all facilities", "전문 코치진": "Specialist coaching staff",
  "샐러리캡 안에서 우승": "Champions under the salary cap", "구단이 배출한 명예의 전당": "A club-developed Hall of Famer",
  "트리플 더블": "Triple-double", "연장 승부": "Overtime win", "세대 교체": "The next generation",
  "코트의 지휘자": "Floor Generals", "외곽의 달인": "Perimeter Specialists", "MVP 컬렉션": "MVP Collection",
  "트윈 타워": "Twin Towers", "올스타 컬렉션": "All-Star Collection", "차세대 에이스": "Future Aces",
}));

const franchiseCopy = {
  five: ["Franchise starting five", "Start five players whose season versions come from this franchise."],
  mvpSigning: ["Return of an MVP", "Sign a former MVP's season version from this franchise."],
  eras: ["Three eras in one locker room", "Sign season versions from three different decades of this franchise."],
  prospects: ["Prospect academy", "Play two rookie versions from this franchise in at least 10 games each and develop each by 3 or more points."],
  coreTitle: ["A title built on franchise roots", "In the title-clinching game, give players from this franchise's season pool at least half of the team's total minutes."],
  academyMvp: ["Homegrown MVP", "While managing this franchise, develop a rookie who wins regular-season MVP."],
  dynasty: ["Single-franchise three-peat", "Win three consecutive championships while fielding only season versions from this franchise across all three seasons."],
};
for (const item of franchiseChallenges) {
  const [title,description] = franchiseCopy[item.id];
  words.set(item.label,title);
  words.set(item.description,description);
}

const canonicalDescriptions = new Set();
const byKind=new Map(events.map(event=>[event.kind,event]));
for (const event of events) {
  const [family,pos,id] = event.kind.split("-");
  let copy = clubCopy[event.kind];
  if (family === "drill") {
    copy = [roles[pos]+" · "+drillCopy[pos][id], drillClues[event.description],
      words.get(event.acceptLabel), words.get(event.declineLabel)];
  } else if (family === "role") {
    const [title,...fields] = roleCopy[id];
    copy = [roles[pos]+" · "+title,...fields];
  }
  const fields = ["title","description","acceptLabel","declineLabel"];
  fields.forEach((key,index) => {
    if (event[key] && copy?.[index]) words.set(event[key],copy[index]);
  });
  // News stores a title inside a longer dot-delimited string.
  if (family === "drill" || family === "role") {
    const [role,subject] = event.title.split(" · ");
    words.set(role,roles[pos]);
    words.set(subject,copy[0].split(" · ")[1]);
  }
  canonicalDescriptions.add(event.description);
}
const stats = {
  "자금":"Funds", "코인":"Coins", "팬 지지":"Fan support", "전술 숙련":"Tactical familiarity",
  "성장":"Development", "피로":"Fatigue", "사기":"Morale", "잔여 부상 경기":"Recovery games remaining", "컨디션":"Condition",
};
const facilities = {"경기장":"Arena","훈련 시설":"Training facility","의료 시설":"Medical facility"};
const skills = {
  "골밑 득점":"Inside scoring", "중거리":"Midrange", "3점":"Three-point shooting", "자유투":"Free throws", "돌파":"Driving",
  "포스트 득점":"Post scoring","패스":"Passing","볼 핸들링":"Ball handling","오프볼":"Off-ball movement",
  "외곽 수비":"Perimeter defense","골밑 수비":"Interior defense","스틸":"Steals","블록":"Blocks",
  "공격 리바운드":"Offensive rebounding","수비 리바운드":"Defensive rebounding","속도":"Speed","힘":"Strength",
  "점프":"Vertical","지구력":"Stamina","농구 IQ":"Basketball IQ","훈련 성향":"Work ethic","내구도":"Durability",
  "회복력":"Recovery","면역력":"Immunity","잠재력":"Potential",
};
const singleGame = {"득점":"points","리바운드":"rebounds","스틸":"steals","블록":"blocks"};
function englishPart(text) {
  if (words.has(text)) return words.get(text);
  const reward=/^보상 (\d+)코인$/.exec(text);
  if(reward)return "Reward: "+reward[1]+" coins";
  const games=/^(\d+)경기$/.exec(text);
  if(games)return games[1]+(games[1]==="1"?" game":" games");
  let m = /^한 경기 (\d+)(득점|리바운드|스틸|블록)$/.exec(text);
  if (m) return m[1]+" "+singleGame[m[2]]+" in a game";
  m = /^어시스트 (\d+)개$/.exec(text);
  if (m) return m[1]+" assists in a game";
  m = /^한 경기 3점슛 (\d+)개$/.exec(text);
  if (m) return m[1]+" team three-pointers in a game";
  m = /^시즌 (\d+)승$/.exec(text);
  if (m) return m[1]+" wins in a season";
  m = /^([A-Za-z][\w -]*) (\d+)승$/.exec(text);
  if (m) return m[2]+" wins with "+m[1];
  m = /^(첫 번째 선수의 )?(.+) 성장 ([+-][\d.]+)$/.exec(text);
  if (m && skills[m[2]]) return (m[1]?"First player's ":"")+skills[m[2]]+" development "+m[3];
  m = /^(.+) \+(\d+)단계$/.exec(text);
  if (m && facilities[m[1]]) return facilities[m[1]]+" +"+m[2]+" level"+(m[2]==="1"?"":"s");
  m = /^(.+) ([+-][\d.]+)( M)?$/.exec(text);
  if (m && stats[m[1]]) return stats[m[1]]+" "+m[2]+(m[3]?" M":"");
  return text;
}
function localizedNames(names,lang) {
  return names.split(", ").map(name => {
    // Numbered unnamed players may occur in older scenarios and imported saves.
    const numbered=/^선수 (\d+)$/.exec(name);
    return numbered && lang==="en" ? "Player "+numbered[1] : translateGame(name,lang);
  }).join(", ");
}
export function translateContent(text,lang) {
  if (typeof text!=="string") return text;
  if (lang==="ko") {
    if (text.startsWith("대상 · ")) {
      for (const description of canonicalDescriptions) {
        const suffix=". "+description;
        if (text.endsWith(suffix)) {
          const names=text.slice("대상 · ".length,-suffix.length);
          return "대상 · "+localizedNames(names,lang)+suffix;
        }
      }
    }
    if (/^\d{4} · \d+ · /.test(text)) {
      const parts=text.split(" · ");
      const legacyTitle=byKind.get(parts[2])?.title;
      const titleEnd=Object.values(roles).includes(englishPart(parts[2]))?4:3;
      if(parts[titleEnd]&&!words.has(parts[titleEnd]))parts[titleEnd]=localizedNames(parts[titleEnd],lang);
      if(legacyTitle)parts[2]=legacyTitle;
      return parts.join(" · ");
    }
    return text;
  }
  if(lang!=="en") return text;
  const direct=englishPart(text);
  if (direct!==text) return direct;
  if (text.startsWith("대상 · ")) {
    for (const description of canonicalDescriptions) {
      const suffix=". "+description;
      if (text.endsWith(suffix)) {
        const names=text.slice("대상 · ".length,-suffix.length);
        return "Selected players: "+localizedNames(names,lang)+". "+words.get(description);
      }
    }
  }
  if (!text.includes(" · ")) return text;
  const parts=text.split(" · ");
  // A news entry begins with the season and game number. Only its name segment
  // can contain generated names. Do not transliterate unsupported prose.
  if (/^\d{4}$/.test(parts[0]) && /^\d+$/.test(parts[1])) {
    const titleEnd=Object.values(roles).includes(englishPart(parts[2]))?4:3;
    const translated=parts.map((part,i)=>{
      if(i===2&&byKind.has(part))return words.get(byKind.get(part).title);
      return i===titleEnd && !words.has(part)?localizedNames(part,lang):englishPart(part);
    });
    return translated.join(" · ");
  }
  const translated=parts.map(englishPart).join(" · ");
  return /\p{Script=Hangul}/u.test(translated)?text:translated;
}
