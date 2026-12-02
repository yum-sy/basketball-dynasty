import test from "node:test";
import assert from "node:assert/strict";
import { translateContent } from "../src/content-locale.js";
import { events } from "../data/events.js";
import { attributes, positions } from "../data/balance.js";
import { issueEvent, offerFor, resolveEvent } from "../src/events.js";

function fixture(turn) {
  const team = "ATL",
    opponent = "BOS",
    roster = [],
    box = {},
    records = {};
  const year = 2021 + Math.floor(turn / 30),
    games = (turn % 29) + 1,
    won = turn % 7 < 4;
  const score = won
    ? turn % 3 === 0
      ? [124, 121]
      : turn % 3 === 1
        ? [115, 89]
        : [90, 87]
    : [101, 103];
  for (let n = 0; n < 12; n++) {
    const id = "p" + n;
    roster.push({
      id,
      identityId: id,
      name: "선수 " + n,
      pos: positions[n % 5],
      age: n < 5 ? 22 : 34,
      team: n < 5 ? team : opponent,
      currentTeam: team,
      sourceSeasonId: id,
      ovr: 82,
      potential: 90,
      years: 2,
      salary: turn % 4 ? 4 : 15,
      attributes: Object.fromEntries(attributes.map((k) => [k, 72])),
      morale: 45,
      condition: 80,
      fatigue: 40,
      injury: turn % 5 === 0 && n > 8 ? 3 : 0,
      emergency: false,
      stars: 1,
      year: 1980 + (n % 4) * 10,
      version: n < 5 ? "ROOKIE" : "VETERAN",
      legendary: n === 0,
      awards: ["allStar", "mvp", "dpoy"],
    });
    box[id] = {
      id,
      seconds: (turn % 3 === 0 && n >= 5 ? 9 : 36) * 60,
      pts: 9,
      ast: 5,
      reb: 7,
      oreb: 2,
      stl: 2,
      blk: 1,
      pf: 5,
      tov: 3,
      fga: turn % 2 ? 13 : 4,
      fgm: 1,
      threeAtt: 4,
      threeMade: 0,
      fta: 4,
      ftm: 2,
    };
    records[id] = { pts: 1100, games: 40 };
  }
  if (turn % 4 === 1) roster.forEach((p) => (p.salary = 2));
  const history = Array.from({ length: turn + 3 }, () => ({
    season: year,
    opponent,
    score,
    won,
  }));
  const rank = turn % 28;
  const table = Object.fromEntries(
    Array.from({ length: 30 }, (_, i) => [
      i === rank ? team : "team" + i,
      { w: 30 - i, diff: 0 },
    ]),
  );
  return {
    mode: "career",
    team,
    opponent,
    season: year,
    day: turn,
    games,
    home: turn % 2 === 0,
    money: turn % 19 === 0 ? -4 : turn % 7 === 0 ? 18 : 150,
    fans: turn % 3 === 0 ? 22 : turn % 3 === 1 ? 81 : 55,
    buildings: { stadium: 4, training: turn % 2 ? 1 : 5, medical: 4 },
    facility: 1,
    coins: 100,
    roster,
    records,
    table,
    lastMatch: { quarter: turn % 4 ? 4 : 5, score, box: [box, {}] },
    history,
    seasons: [{ champion: turn % 3 === 0 ? team : opponent, rank: 26 }],
    retired: [{ id: "gone" }],
    rng: turn + 1,
    news: [],
  };
}

test("all 140 event offers can arise and both displayed choices can resolve", () => {
  const missing = new Set(events.map((e) => e.kind));
  assert.equal(missing.size, 140);
  for (let turn = 0; turn < 240 && missing.size; turn++) {
    const s = fixture(turn);
    for (const e of events) {
      if (!missing.has(e.kind)) continue;
      const offer = offerFor(s, e);
      if (!offer) continue;
      for (const field of ["title","description","acceptLabel","declineLabel","acceptEffect","declineEffect"]) {
        if (!offer[field]) continue;
        assert.doesNotMatch(translateContent(offer[field],"en"), /\p{Script=Hangul}/u, e.kind+" "+field);
        assert.equal(translateContent(offer[field],"ko"),offer[field]);
      }
      for (const choice of ["accept", "pass"]) {
        const current = structuredClone(s);
        current.event = structuredClone(offer);
        const prior = structuredClone(current.roster);
        resolveEvent(
          current,
          choice,
          (p, d) => (p.growth = (p.growth ?? 0) + d),
        );
        assert.equal(current.event, null);
        assert.match(current.news.at(-1), / · /);
        assert.doesNotMatch(translateContent(current.news.at(-1),"en"),/\p{Script=Hangul}/u,e.kind+" "+choice);
        assert(Number.isFinite(current.money));
        if (offer.targets) {
          const ids = new Set(offer.targets.map((t) => t.id));
          for (let i = 0; i < current.roster.length; i++)
            if (!ids.has(current.roster[i].id))
              assert.deepEqual(current.roster[i], prior[i]);
          assert(offer.acceptEffect && offer.declineEffect);
        }
      }
      missing.delete(e.kind);
    }
  }
  assert.deepEqual([...missing], []);
});

test("a saved clinic applies its exact technique to the pinned player only", () => {
  const s = fixture(2),
    e = events.find((v) => v.kind === "drill-PG-outlet");
  s.event = JSON.parse(JSON.stringify(offerFor(s, e)));
  const id = s.event.targets[0].id;
  s.roster.reverse();
  resolveEvent(s, "accept", () => {});
  assert.equal(s.roster.find((p) => p.id === id).specialization.passing, 1);
  assert.equal(s.roster.filter((p) => p.specialization).length, 1);
  assert.match(s.news.at(-1), /패스 성장/);
});

test("stale player offers dismiss without paying or targeting a replacement", () => {
  const s = fixture(6),
    e = events.find((v) => v.kind === "role-PG-mentor");
  s.event = offerFor(s, e);
  const junior = s.event.targets[0].id;
  s.roster = s.roster.filter((p) => p.id !== junior);
  const before = structuredClone(s);
  assert.throws(() => resolveEvent(s, "accept", () => {}), /대상 선수/);
  assert.deepEqual(s, before);
  resolveEvent(s, "pass", () => {});
  assert.equal(s.money, before.money);
  assert.deepEqual(s.roster, before.roster);
  assert.match(s.news.at(-1), /변경으로 종료/);
});

test("seeded schedules preserve family variety, cooldowns and a bounded news ledger", () => {
  const s = fixture(2),
    prev = new Map(),
    prevPlayer = new Map(),
    families = new Set();
  for (let day = 5; day < 405; day++) {
    s.history.push({ ...s.history.at(-1) });
    issueEvent(s);
    if (!s.event) continue;
    const e = events.find((v) => v.kind === s.event.kind),
      now = s.history.length;
    assert(now - (prev.get(e.kind) ?? -Infinity) >= (e.cooldown ?? 12));
    prev.set(e.kind, now);
    families.add(e.family ?? "operations");
    for (const t of s.event.targets ?? []) {
      assert(now - (prevPlayer.get(t.identityId) ?? -Infinity) >= 7);
      prevPlayer.set(t.identityId, now);
    }
    resolveEvent(s, "pass", () => {});
  }
  assert.equal(families.size, 4);
  assert.equal(s.news.length, 30);
});

test("legacy sponsor and camp offers resolve and unavailable budgets remain untouched", () => {
  const s = fixture(2);
  s.event = { kind: "sponsor" };
  resolveEvent(s, "accept", () => {});
  assert.equal(s.money, 154);
  s.event = { kind: "camp" };
  s.money = 0;
  assert.throws(() => resolveEvent(s, "accept", () => {}), /운영 자금/);
  assert.deepEqual(s.event, { kind: "camp" });
  resolveEvent(s, "pass", () => {});
  assert.equal(s.money, 0);
});

test("rehabilitation offers shorten the same medical ledger the next game reads", () => {
  const s = fixture(5);
  s.phase = "regular";
  const p = s.roster.find((p) => p.injury > 0);
  p.health = {
    kind: "moderate",
    daysRemaining: 25,
    history: [],
    playThrough: false,
  };
  s.event = { kind: "clinic" };
  resolveEvent(s, "accept", () => {});
  assert.equal(p.health.daysRemaining, 5);
  assert.equal(p.injury, 1);
});
