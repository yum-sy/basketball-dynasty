import { healthBalance as balance } from '../data/health-balance.js';
import {matchBalance} from '../data/match-balance.js';
import { clamp, random } from './rules.js';

const attribute = (p, key) => p.attributes?.[key] ?? 65;
export const intervalDays = (s) => balance.interval[s.phase] ?? balance.interval[s.mode];
export function freshHealth(p) {
  return {
    provenance: 'GAME_DESIGN',
    baseDurability: attribute(p, 'durability'),
    residualDurability: attribute(p, 'durability'),
    kind: null,
    daysRemaining: 0,
    incidents: 0,
    ageWear: 0,
    history: [],
    playThrough: false,
  };
}
function health(p, s) {
  const h = (p.health ??= freshHealth(p));
  // Older saves represent absence as a number of upcoming games.
  if (p.injury > 0 && !(h.daysRemaining > 0)) {
    h.kind = 'moderate';
    h.daysRemaining = p.injury * intervalDays(s);
  }
  return h;
}
function sync(p, s) {
  const h = p.health;
  h.daysRemaining = Math.max(0, Math.round(h.daysRemaining * 100) / 100);
  p.injury = Math.ceil(h.daysRemaining / intervalDays(s));
  if (!p.injury) {
    h.kind = null;
    h.playThrough = false;
  }
}
export function available(p) {
  if (!(p.health?.daysRemaining > 0) && !(p.injury > 0)) return true;
  return p.health?.kind === 'minor' && p.health.playThrough === true;
}
export function setAvailability(p, s, playThrough) {
  const h = health(p, s);
  if (typeof playThrough !== 'boolean' || (playThrough && h.kind !== 'minor'))
    throw Error('경미한 부상에서만 출전을 선택할 수 있습니다.');
  h.playThrough = playThrough;
}
export function conditionEfficiency(p) {
  const value = clamp(p.condition ?? 100, 0, 100);
  const bands = balance.conditionCurve;
  for (let i = 1; i < bands.length; i++) {
    if (value <= bands[i][0]) {
      const [lo, min] = bands[i - 1],
        [hi, max] = bands[i];
      return min + ((max - min) * (value - lo)) / (hi - lo);
    }
  }
  return 1;
}
export function fitness(p) {
  const readiness =
    1 +
    ((p.sharpness ?? 75) - 75) * 0.0004 +
    ((p.morale ?? 65) - 65) * 0.0003 -
    ((p.stress ?? 20) - 20) * 0.00035;
  return clamp(conditionEfficiency(p) * clamp(readiness, 0.97, 1.02), 0.6, 1.02);
}
export function treatment(p, s, days) {
  const h = health(p, s);
  h.daysRemaining -= Math.max(0, days);
  sync(p, s);
}
function incident(p, s, kind) {
  const h = health(p, s),
    [lo, hi] = balance.duration[kind];
  const duration = lo + Math.floor(random(s) * (hi - lo + 1));
  h.kind = kind;
  h.daysRemaining = duration;
  h.playThrough = false;
  h.incidents++;
  h.residualDurability = clamp(
    h.residualDurability - balance.durabilityLoss[kind],
    Math.min(15, h.baseDurability),
    h.baseDurability,
  );
  h.history.push({ kind, day: s.medicalDay ?? 0, duration, provenance: 'GAME_DESIGN' });
  if (h.history.length > balance.maxHistory) h.history.shift();
  sync(p, s);
}
function injuryKind(p, s) {
  const previous = p.health.history.at(-1);
  const roll = random(s);
  if (
    previous &&
    previous.kind !== 'illness' &&
    (s.medicalDay ?? 0) - previous.day < 120 &&
    roll < 0.13
  )
    return 'recurring';
  return roll < 0.74 ? 'minor' : roll < 0.96 ? 'moderate' : 'severe';
}
function updateCondition(p) {
  const h = p.health;
  p.condition = clamp(
    Math.round(
      100 -
        p.fatigue * 0.52 -
        Math.max(0, p.stress - 25) * 0.11 -
        (h.kind ? (h.kind === 'minor' ? 7 : 18) : 0),
    ),
    20,
    100,
  );
}
function gameInjuryRisk(p,facility){
  const durability=p.health?.residualDurability??attribute(p,'durability');
  return ((0.0035+p.fatigue*0.00016)*clamp(1.6-durability*0.008,0.6,1.5))/(1+facility*0.1);
}
// Scale the former per-game risk to exposure over a typical 24-minute rotation.
export function liveInjury(p,s,seconds,facility){
  const risk=p.health?.kind==='minor' && p.health.playThrough?0.06:gameInjuryRisk(p,facility);
  if(random(s)>=1-Math.pow(1-risk,seconds/1440))return false;
  const h=health(p,s);
  incident(p,s,h.kind==='minor'?'moderate':injuryKind(p,s));
  return true;
}
// Career reserves work harder per minute in short shifts. The extra load
// tapers as players pace themselves, and disappears for full starter minutes.
// Total workload stays monotonic, including a short-handed 48-minute shift.
export function projectedFatigue(p, s, minutes) {
  const facility = s.buildings?.medical ?? 1;
  const ramp=s.mode==='career' ? Math.min(minutes*.095,Math.max(0,31-minutes)*.32) : 0;
  const load = ramp + minutes * (s.tactics?.defense === 'Full Court Press' ? 0.57 : 0.52);
  const legend=balance.legendaryRest;
  const recovery=s.mode==='career'
    ? 12+(matchBalance.careerCoaching[s.difficulty]??matchBalance.careerCoaching.Normal).rest
    : legend.base+clamp((p.fatigue-legend.threshold)*legend.perFatigue,0,legend.maxExtra);
  const rest=recovery+facility*.4+(s.mode==='career'?clamp((p.fatigue-32)*.05,0,1):0);
  return clamp(Math.round(p.fatigue + load - rest), 0, 100);
}
export function afterGame(p, s, minutes, won, liveMedical=false) {
  const h = health(p, s),
    days = intervalDays(s),
    facility = s.buildings?.medical ?? 1;
  p.fatigue = projectedFatigue(p,s,minutes);
  p.stress = clamp(
    (p.stress ?? 20) + (won ? -1 : 1) + (p.fatigue > 65 ? 3 : -1) + (h.kind ? 2 : 0),
    0,
    100,
  );
  p.sharpness = clamp(
    (p.sharpness ?? 75) + (minutes > 12 ? 1.8 : minutes > 0 ? 0.3 : -1.5),
    0,
    100,
  );
  p.morale = clamp(
    (p.morale ?? 65) +
      (won ? 2 : -1) +
      (minutes > 15 ? 1 : -1) +
      (Object.values(s.coachProfiles ?? {}).includes('morale') ? 1 : 0),
    0,
    100,
  );
  p.chemistry = clamp((p.chemistry ?? 20) + (minutes > 0 ? 1 : 0), 0, 100);
  if (!liveMedical && h.kind === 'minor' && h.playThrough && minutes > 0 && random(s) < 0.06)
    incident(p, s, 'moderate');
  else if (!h.kind) {
    const illnessRisk = days * 0.00024 * clamp((120 - attribute(p, 'immunity')) / 55, 0.4, 1.8);
    if (random(s) < illnessRisk) incident(p, s, 'illness');
    else if (!liveMedical && minutes > 0 && random(s) < gameInjuryRisk(p,facility)) incident(p, s, injuryKind(p, s));
  }
  const recoveryRate = clamp(
    0.82 + attribute(p, 'recovery') * 0.0025 + facility * 0.018,
    0.8,
    1.35,
  );
  treatment(p, s, days * recoveryRate);
  if (!h.kind && p.fatigue < 45)
    h.residualDurability = clamp(
      h.residualDurability + days * 0.016,
      Math.min(15, h.baseDurability),
      Math.max(
        Math.min(15, h.baseDurability),
        h.baseDurability - h.incidents * 0.12 - (h.ageWear ?? 0),
      ),
    );
  updateCondition(p);
}
export function recoverySession(p, s, days = 1, relief = 12) {
  treatment(p, s, days);
  p.fatigue = Math.max(0, p.fatigue - relief);
  p.stress = Math.max(0, (p.stress ?? 20) - 4);
  updateCondition(p);
}
export function trainingLoad(p, s, intensity, rollInjury = true, fatigueRelief = 0, strain = false) {
  const h = health(p, s);
  p.fatigue = clamp(p.fatigue + Math.round(9 * intensity), 0, 100);
  p.stress = clamp((p.stress ?? 20) + intensity * 2, 0, 100);
  if (intensity > 1 && p.fatigue > 55) {
    h.residualDurability = Math.max(Math.min(15, h.baseDurability), h.residualDurability - 0.11);
    if (rollInjury && random(s) < 0.007) strain=true;
  }
  if (rollInjury && strain) incident(p, s, 'minor');
  p.fatigue = Math.max(0, p.fatigue - fatigueRelief);
  updateCondition(p);
}
export function ageHealth(p, s, days) {
  const h = health(p, s);
  treatment(p, s, days);
  const wear = Math.max(0, p.age - 29) * 0.11;
  h.ageWear = (h.ageWear ?? 0) + wear;
  h.residualDurability = clamp(
    h.residualDurability - wear,
    Math.min(15, h.baseDurability),
    h.baseDurability,
  );
  p.fatigue = 0;
  p.stress = Math.max(0, (p.stress ?? 20) - 15);
  p.sharpness = Math.max(45, (p.sharpness ?? 75) - 8);
  updateCondition(p);
}
