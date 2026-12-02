import test from "node:test";
import assert from "node:assert/strict";
import { translateContent as t } from "../src/content-locale.js";
import { translateGame } from "../src/game-locale.js";
import { franchiseMilestones } from "../src/milestones.js";
import { themes } from "../data/special.js";
import { events } from "../data/events.js";
import { rules } from "../src/rules.js";

test("all 210 franchise objectives and six themes retain distinct names and unlock conditions",()=>{
  assert.equal(franchiseMilestones.length,210);
  const names=new Set();
  for (const m of franchiseMilestones) {
    names.add(t(m.name,"en"));
    assert.doesNotMatch(t(m.description,"en"),/\p{Script=Hangul}/u);
    assert.doesNotMatch(t(m.name,"en"),/\p{Script=Hangul}/u);
    assert.equal(t(m.name,"ko"),m.name);
  }
  assert.equal(names.size,210);
  assert.equal(themes.length,6);
  for (const theme of themes) {
    assert.doesNotMatch(t(theme.achievement,"en"),/\p{Script=Hangul}/u);
    assert.doesNotMatch(t(theme.label+" · 20경기","en"),/\p{Script=Hangul}/u);
    assert.equal(t(theme.label,"ko"),theme.label);
  }
});

test("career and match achievements preserve thresholds, tactics and units",()=>{
  const examples=["첫 승리","리그 우승","타워 정복","90일 재정 회복","도시의 홈 코트","시설 종합 투자","전문 코치진",
    "샐러리캡 안에서 우승","구단이 배출한 명예의 전당","트리플 더블","연장 승부","세대 교체"];
  for (const [word,marks] of Object.entries({득점:[30,40,50,60],리바운드:[15,20,25],스틸:[5,7,10],블록:[5,7,10]})) {
    for (const mark of marks) examples.push("한 경기 "+mark+word);
  }
  examples.push(...[12,15,20].map(n=>"어시스트 "+n+"개"),...[14,18,22].map(n=>"한 경기 3점슛 "+n+"개"));
  examples.push(...[5,10,15,20,25,29].map(n=>"시즌 "+n+"승"));
  for(const tactic of rules.offense)for(const n of [5,25,100])examples.push(tactic+" "+n+"승");
  for (const original of examples) {
    const translated=t(original,"en");
    assert.doesNotMatch(translated,/\p{Script=Hangul}/u);
    for (const number of original.match(/\d+/g)??[]) {
      // 3점슛 names a three-pointer; the translated threshold remains numeric.
      if(original.startsWith("한 경기 3점슛")&&number==="3")continue;
      assert.ok(translated.includes(number)||(/90일/.test(original)&&translated.includes("Ninety")));
    }
  }
  assert.equal(t("unknown-key","en"),"unknown-key");
  assert.equal(t("알 수 없는 임의의 문장","en"),"알 수 없는 임의의 문장");
});

test("player names, punctuation, both participants and signed effects survive translation",()=>{
  const event=events.find(e=>e.kind==="role-PG-mentor");
  const names="김준, Gary Payton Jr.";
  const englishName=translateGame("김준","en");
  const description=t("대상 · "+names+". "+event.description,"en");
  assert.ok(description.includes(englishName+", Gary Payton Jr."));
  assert.ok(description.includes("veteran and a prospect"));
  assert.doesNotMatch(description,/\p{Script=Hangul}/u);
  const line="2025 · 19 · "+event.title+" · "+names+" · "+event.acceptLabel+" · 자금 -1 M · 첫 번째 선수의 농구 IQ 성장 +2";
  assert.match(t(line,"en"),/Funds -1 M · First player's Basketball IQ development \+2/);
  assert.doesNotMatch(t(line,"en"),/\p{Script=Hangul}/u);
  const stale=line.replace(/자금 -1 M.+$/,"대상 선수 변경으로 종료");
  assert.match(t(stale,"en"),/selected players changed/);
});
