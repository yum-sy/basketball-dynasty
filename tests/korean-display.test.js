import assert from "node:assert/strict";
import test from "node:test";
import { players,positions,filterCatalog } from "../src/data.js";
import { koreanDisplay } from "../src/korean-display.js";
import { events } from "../data/events.js";

test("public roster names, positions, awards, filter chips and passive labels are Korean",()=>{
  const latin=/[a-zA-Z]/;
  const identities=new Set();
  for(const player of players.filter(p=>p.provenance==="GENERATED")){
    identities.add(player.identityId);
    for(const label of [player.name,player.pos,player.passive,...player.styles,...player.awards].filter(Boolean)){
      assert.doesNotMatch(koreanDisplay(label),latin,label);
    }
    const caption=player.name+" · "+player.pos+" · OVR "+player.ovr;
    assert.doesNotMatch(koreanDisplay(caption),latin,caption);
  }
  for(const pos of positions)assert.doesNotMatch(koreanDisplay(pos+" +1"),latin);
  for(const filter of filterCatalog)assert.doesNotMatch(koreanDisplay(filter.label+" +"+filter.cost),latin);
  for(const event of events){
    for(const text of [event.title,event.description,event.acceptLabel,event.declineLabel].filter(Boolean))
      assert.doesNotMatch(koreanDisplay(text),latin,text);
  }
  if(identities.size)assert.equal(identities.size,450);
});

test("Korean units retain amount, sign and particles; team labels remain distinct",()=>{
  for(const [source,expected] of [
    ["150 M","1억 5,000만 달러"],["운영 자금 +0.6 M","운영 자금 +60만 달러"],
    ["자금 -1.25 M","자금 -125만 달러"],["4 M을 투자","400만 달러를 투자"],
    ["3 M으로 fan","300만 달러로 fan"],["64 MB","64 메가바이트"],
    ["훈련 시설 · Lv.8","훈련 시설 · 8단계"],["205cm 이상","205센티미터 이상"],
    ["농구 IQ","경기 이해도"],["해당 구단 버전의 MVP를 영입","해당 구단 버전의 최우수선수를 영입"],
    ["로스앤젤레스 C","로스앤젤레스 씨팀"],["로스앤젤레스 L","로스앤젤레스 엘팀"],
    ["Pick and Roll 100승","픽 앤 롤 100승"],["Eli Mercer · PG · OVR 77","일라이 머서 · 포인트가드 · 종합 능력치 77"],
    ["McCloud","McCloud"],
  ])assert.equal(koreanDisplay(source),expected);
});
