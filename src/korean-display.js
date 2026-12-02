import { koMessages } from "./ui-locale.js";
import { translateGame, translateNamesInText } from "./game-locale.js";
import { cities, tacticLabels } from "./ko.js";

const terms = {
  ...koMessages, ...cities, ...tacticLabels,
  // The public league distinguishes its two Los Angeles clubs by letter.
  "로스앤젤레스 C":"로스앤젤레스 씨팀", "로스앤젤레스 L":"로스앤젤레스 엘팀",
  LAC:"로스앤젤레스 씨팀", LAL:"로스앤젤레스 엘팀",
  "선수 효율 지수 (PER)":"선수 효율 지수", "트루 슈팅 (TS%)":"실질 슈팅 효율",
  "사용률 (USG%)":"공격 점유율", "농구 IQ":"경기 이해도", "전체 OVR":"종합 능력치",
  OVR:"종합 능력치", MVP:"최우수선수", PER:"선수 효율 지수", "TS%":"실질 슈팅 효율",
  "USG%":"공격 점유율", AI:"인공지능", IQ:"경기 이해도", NBA:"미국 프로농구",
  PTS:"득점", REB:"리바운드", AST:"도움", STL:"스틸", BLK:"블록", TOV:"턴오버",
  FGM:"야투 성공", FGA:"야투 시도", PF:"파워포워드",
  "Floor General":"코트의 지휘자", Closer:"승부사", "Two Way":"공수 겸장",
  Anchor:"수비의 중심", "Paint Guardian":"골밑 수호자", "Franchise Anchor":"구단의 중심",
  "Hall of Fame":"명예의 전당", MB:"메가바이트", ft:"피트", cm:"센티미터",
};
const escapePattern = s => s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const tokens = Object.keys(terms).sort((a,b)=>b.length-a.length).map(escapePattern);
// Keep source spellings inside player names and internal IDs intact. Korean particles
// and digits next to an abbreviation are common in descriptions (e.g. MVP를, 205cm).
const matchTerms = new RegExp("(^|[^A-Za-z_])("+tokens.join("|")+")(?=$|[^A-Za-z_])","g");
const moneyGroups = ["", "만", "억", "조", "경"];
const koreanNumber = new Intl.NumberFormat("ko-KR");

function dollars(sign, digits) {
  const amount = Math.round(Number(digits.replaceAll(",",""))*1_000_000);
  if(!Number.isSafeInteger(amount))return sign+digits+"백만 달러";
  const chunks=[];
  let remaining=amount;
  for(let i=0;remaining>0;i++) {
    const chunk=remaining%10000;
    if(chunk)chunks.unshift(koreanNumber.format(chunk)+moneyGroups[i]);
    remaining=Math.floor(remaining/10000);
  }
  return sign+(chunks.join(" ")||"0")+" 달러";
}

/** Final Korean display pass over an already localized label, without changing a save or input value. */
export function koreanDisplay(text) {
  if(typeof text!=="string"||!/[A-Za-z]/.test(text))return text;
  const localized=translateNamesInText(translateGame(text,"ko"),"ko");
  return localized
    .replace(/([+−-]?)(\d[\d,]*(?:\.\d+)?)\s*M(?![A-Za-z])/g,(_,sign,value)=>dollars(sign,value))
    .replace(/달러(을|이|은|으로|과)(?=[^가-힣]|$)/g,(_,suffix)=>"달러"+({을:"를",이:"가",은:"는",으로:"로",과:"와"}[suffix]))
    .replace(/\bLv\.?\s*(\d+)/g,"$1단계")
    .replace(matchTerms,(_,prefix,word)=>prefix+terms[word]);
}
