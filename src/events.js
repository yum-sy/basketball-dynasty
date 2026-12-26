import { treatment, intervalDays } from "./health.js";
import { events } from "../data/events.js";
import { random, clamp } from "./rules.js";
import { attrNames } from "./ko.js";

const eventById = new Map(events.map((e) => [e.kind, e]));
const statTitles = {
  money: "자금",
  coins: "코인",
  fans: "팬 지지",
  familiarity: "전술 숙련",
  growth: "성장",
  fatigue: "피로",
  morale: "사기",
  injury: "잔여 부상 경기",
  condition: "컨디션",
};
const facilityNames = {
  stadium: "경기장",
  training: "훈련 시설",
  medical: "의료 시설",
};
const signed = (n) => (n > 0 ? "+" : "") + String(n);
function outcomeText(effects) {
  const entries = [];
  for (const [key, title] of Object.entries(statTitles)) {
    const value = effects[key];
    if (value)
      entries.push(title + " " + signed(value) + (key === "money" ? " M" : ""));
  }
  if (effects.skill) {
    const [key, delta] = effects.skill;
    entries.push(
      (effects.targetMode === "first" ? "첫 번째 선수의 " : "") +
        (attrNames[key] ?? key) +
        " 성장 " +
        signed(delta),
    );
  }
  if (effects.building)
    entries.push(facilityNames[effects.building] + " +1단계");
  return entries.join(" · ") || "변동 없음";
}
function eligibleTargets(s, definition) {
  if (definition.when && !definition.when(s)) return null;
  const cost = -(definition.effects?.money ?? definition.money ?? 0);
  if (cost > 0 && s.money < cost) return null;
  const selected = definition.pick?.(s);
  if (selected && (!selected.length || selected.some((p) => !p))) return null;
  return selected ?? [];
}
// A saved offer pins the exact proposed targets. The formulas come from the
// catalog rather than imported save data. Older unpinned team offers still work.
export function offerFor(s, definition) {
  const targets = eligibleTargets(s, definition);
  if (!targets) return null;
  const offer = {
    kind: definition.kind,
    title: definition.title,
    description: definition.description,
    acceptLabel: definition.acceptLabel,
  };
  if (!definition.effects) return offer;
  if (targets.length) {
    offer.targets = targets.map((p) => ({
      id: p.id,
      identityId: p.identityId,
      name: p.name,
    }));
    offer.description =
      "대상 · " +
      targets.map((p) => p.name).join(", ") +
      ". " +
      offer.description;
  }
  offer.declineLabel = definition.declineLabel ?? "거절";
  offer.acceptEffect = outcomeText(definition.effects);
  offer.declineEffect = outcomeText(definition.alternative ?? {});
  return offer;
}
export function issueEvent(s) {
  if (s.mode !== "career" || s.event) return;
  const day = s.history.length;
  if (day < (s.nextEvent ?? 3)) return;
  const expiry = (entries) =>
    Object.fromEntries(
      Object.entries(entries ?? {}).filter(([, until]) => until > day),
    );
  s.eventCooldown = expiry(s.eventCooldown);
  s.playerEventCooldown = expiry(s.playerEventCooldown);
  const families = new Map();
  for (const definition of events) {
    if (
      s.eventCooldown[definition.kind] ||
      (s.recentEvents ?? []).includes(definition.kind)
    )
      continue;
    const targets = eligibleTargets(s, definition);
    if (!targets || targets.some((p) => s.playerEventCooldown[p.identityId]))
      continue;
    const family = definition.family ?? "operations";
    if (!families.has(family)) families.set(family, []);
    families.get(family).push(definition);
  }
  if (!families.size) return;
  const pick = (list) => list[Math.floor(random(s) * list.length)];
  const definition = pick(pick([...families.values()]));
  s.event = offerFor(s, definition);
  s.recentEvents = [...(s.recentEvents ?? []), definition.kind].slice(-3);
  s.eventCooldown[definition.kind] = day + (definition.cooldown ?? 12);
  for (const target of s.event.targets ?? [])
    s.playerEventCooldown[target.identityId] = day + 7;
  s.nextEvent = day + 3 + Math.floor(random(s) * 3);
}
function applyEffects(s, effects, targets, develop) {
  const cost = -(effects.money ?? 0);
  if (cost > 0 && s.money < cost) throw Error("운영 자금이 부족합니다.");
  s.money += effects.money ?? 0;
  s.coins += effects.coins ?? 0;
  s.fans = clamp(s.fans + (effects.fans ?? 0), 0, 100);
  if (effects.familiarity)
    s.familiarity = clamp((s.familiarity ?? 0) + effects.familiarity, 0, 100);
  if (effects.building) {
    s.buildings[effects.building] = Math.min(
      10,
      s.buildings[effects.building] + 1,
    );
    s.facility = s.buildings.training;
  }
  for (const [i, p] of targets.entries()) {
    if (effects.skill && (effects.targetMode !== "first" || i === 0)) {
      const [key, amount] = effects.skill;
      p.specialization ??= {};
      p.specialization[key] = (p.specialization[key] ?? 0) + amount;
      develop(p, 0, "career");
    }
    if (effects.growth) develop(p, effects.growth, "career");
    if (effects.fatigue) p.fatigue = clamp(p.fatigue + effects.fatigue, 0, 100);
    if (effects.morale)
      p.morale = clamp((p.morale ?? 65) + effects.morale, 0, 100);
    if (effects.condition)
      p.condition = clamp((p.condition ?? 100) + effects.condition, 0, 100);
    if (effects.injury < 0 && p.injury > 0)
      treatment(p, s, -effects.injury * intervalDays(s));
  }
}
function eventTerms(s,choice){
  const pending=s.event;
  const definition=eventById.get(pending.kind);
  const targets = definition?.pick
    ? (pending.targets ?? []).map((t) =>
        s.roster.find((p) => p.id === t.id && p.identityId === t.identityId),
      )
    : s.roster.filter((p) => !definition?.young || p.age <= 23);
  const stale =
    definition?.pick && (!targets.length || targets.some((p) => !p));
  const effects =
    choice === "accept"
      ? (definition?.effects ?? definition)
      : definition?.alternative;
  const result=stale?"대상 선수 변경으로 종료":outcomeText(effects??{});
  return {definition,targets,stale,effects,result};
}
export function decisionEffect(s,choice){
  return eventTerms(s,choice).result;
}
export function resolveEvent(s, choice, develop) {
  const pending = s.event;
  if (!pending || !["accept", "pass"].includes(choice))
    throw Error("이벤트 선택을 확인하세요.");
  const {definition,targets,stale,effects,result}=eventTerms(s,choice);
  if (!definition && choice === "accept")
    throw Error("이벤트를 확인할 수 없습니다.");
  if (stale && choice === "accept")
    throw Error("대상 선수가 변경되었습니다. 다른 선택으로 제안을 종료하세요.");
  if (effects && !stale) applyEffects(s, effects, targets, develop);
  const action =
    choice === "accept"
      ? (pending.acceptLabel ?? "수락")
      : (pending.declineLabel ?? "거절");
  const names = pending.targets?.map((t) => t.name).join(", ");
  s.news = [
    ...(s.news ?? []),
    [s.season, s.games, pending.title ?? pending.kind, names, action, result]
      .filter((v) => v !== undefined && v !== null && v !== "")
      .join(" · "),
  ].slice(-30);
  s.event = null;
}
