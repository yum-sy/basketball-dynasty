// @ts-check
import {coachStyle} from './coach-career.js';
import {profileName,teams} from './data.js';
import {normalizeLegendPlayer} from './legend-cap.js';
const schemaVersion = 1;
const gameId = 'basketball-dynasty';
const dbName = profileName === 'original' ? gameId : gameId+'-'+profileName;
const revisions = new Map();
/** @type {Promise<IDBDatabase> | undefined} */
let opening;

/** @param {any} p */
function validSeason(p) {
  return !!p && typeof p.id === 'string' && typeof p.identityId === 'string' &&
    typeof p.name === 'string' && ['PG','SG','SF','PF','C'].includes(p.pos) &&
    Number.isFinite(p.ovr) && p.ovr > 0 && p.attributes && typeof p.attributes === 'object';
}

// Optional replay evidence. Older saves have no trail.
/** @param {any} rows */
function validGains(rows){
  return rows==null || (Array.isArray(rows)&&rows.length<=12&&rows.every(row=>
    typeof row?.id==='string' && row.gains && typeof row.gains==='object' &&
    Object.values(row.gains).every(Number.isFinite)));
}
/** @param {any} m */
function validMatch(m) {
  if (m === null) return true;
  if (!m || !Number.isInteger(m.quarter) || m.quarter < 1 || !Number.isInteger(m.clock) ||
      !Array.isArray(m.score) || m.score.length !== 2 || !m.score.every(Number.isFinite) ||
      !Array.isArray(m.sides) || m.sides.length !== 2 || !Array.isArray(m.box) || m.box.length !== 2 ||
      !Array.isArray(m.events) || !Array.isArray(m.periods) || !Array.isArray(m.active) || m.active.length !== 2) return false;
  if (!validGains(m.gains)||(m.newcomers!=null&&!Array.isArray(m.newcomers)))return false;
  if (m.forfeitSide != null && (!m.done || ![0,1].includes(m.forfeitSide))) return false;
  return (/** @type {any[]} */ (m.sides)).every((side,k) => {
    if (!Array.isArray(side) || side.length < 5 || side.filter(p=>!p?.temporary).length > 12) return false;
    const ids = new Set(side.map(p=>p?.id));
    const lineup = m.active[k];
    if (ids.size !== side.length || !Array.isArray(lineup) ||
        !(m.forfeitSide === k ? lineup.length < 3 :
          (lineup.length >= 3 && lineup.length <= 5) || (!m.events.length && m.dead && lineup.length === 0)) ||
        new Set(lineup).size !== lineup.length || !lineup.every((/** @type {any} */ id)=>ids.has(id))) return false;
    return side.every(p => (validSeason(p) || (p?.temporary === true && /^reserve-[01]-[0-9]+$/.test(p.id) && Number.isFinite(p.ovr))) && m.box[k]?.[p.id] && Number.isFinite(m.box[k][p.id].seconds));
  });
}

// Missing fields are valid in earlier saves. Reject malformed references
// before a roster preview tries to resolve them against the local catalog.
/** @param {Record<string,any>} state */
function validCareerExtras(state){
  if(!validGains(state.nextGains))return false;
  const trail=state.coachTrail;
  if(trail!=null&&(!Array.isArray(trail)||trail.length>5||!trail.every(r=>typeof r?.top==='string'&&(r.defense==null||typeof r.defense==='string')&&Number.isSafeInteger(r.calls)&&r.calls>=0)))return false;
  if(state.coachStyle!=null && (state.mode!=='career'||!coachStyle(state.coachStyle)))return false;
  for(const game of state.history){
    const row=game?.coach;
    if(row!=null && (state.mode!=='career'||!coachStyle(row.id)||
       !Number.isSafeInteger(row.hits)||!Number.isSafeInteger(row.total)||row.hits<0||row.hits>row.total))return false;
  }
  const album=state.seasonCards;
  if(album==null)return true;
  return typeof album==='object' && !Array.isArray(album) &&
    Object.entries(album).every(([key,refs])=>key.startsWith('p:') && Array.isArray(refs) &&
      refs.every(r=>typeof r?.id==='string' && Number.isSafeInteger(r.year) && teams.includes(r.team)) &&
      new Set(refs.map(r=>r.year)).size===refs.length);
}

/** @param {unknown} input */
function validate(input) {
  if (!input || typeof input !== 'object') throw Error('세이브 형식을 확인해 주세요.');
  const state = /** @type {Record<string,any>} */ (input);
  if (!['career','legendary'].includes(state.mode) || typeof state.team !== 'string' ||
      !Array.isArray(state.roster) || !Array.isArray(state.history) || !validCareerExtras(state) ||
      !Number.isSafeInteger(state.season) || !Number.isSafeInteger(state.games) || state.games < 0 ||
      !['regular','playoffs','offseason','tower','ended'].includes(state.phase) ||
      state.roster.length > 12 || !teams.includes(state.team) || !Number.isSafeInteger(state.rng) ||
      !Array.isArray(state.pending) || state.pending.length > 10 || !state.tactics || !state.table ||
      !Array.isArray(state.calendar) || !Array.isArray(state.achievements) || !Array.isArray(state.seasons) ||
      !Number.isSafeInteger(state.wins) || !Number.isSafeInteger(state.losses) ||
      (state.mode === 'career' && (!Number.isFinite(state.money) || !Number.isSafeInteger(state.coins))) ||
      !Array.isArray(state.retired) || !state.records || !Array.isArray(state.news) ||
      (state.scoutPair && (state.mode!=='legendary'||state.pending.length!==1||
        !teams.includes(state.scoutPair.options?.team)||(state.scoutPair.other&&!validSeason(state.scoutPair.other)))) ||
      !state.pending.every(validSeason) || !validMatch(state.match) || !validMatch(state.lastMatch) ||
      !teams.every(team => Number.isInteger(state.table[team]?.w) && Number.isInteger(state.table[team]?.l)) ||
      !state.roster.every(p => validSeason(p) && Number.isInteger(p.stars) && p.stars >= 1 && p.stars <= 5 &&
        Number.isFinite(p.fatigue) && Number.isFinite(p.injury)) ||
      new Set(state.roster.map(p => p.identityId)).size !== state.roster.length) {
    throw Error('선수단 또는 시즌 기록이 손상되었습니다.');
  }
  return state;
}

// Both imported files and IndexedDB slots pass through this load-only migration.
/** @param {unknown} input */
function restore(input){
  const state=validate(input);
  if(state.mode==='legendary'){
    for(const p of [...state.roster,...state.pending,...(state.scoutPair?.other?[state.scoutPair.other]:[])])normalizeLegendPlayer(p);
    for(const match of [state.match,state.lastMatch]){
      if(match)for(const side of match.sides)for(const p of side)normalizeLegendPlayer(p);
    }
  }
  return state;
}

/** @param {string} text */
function checksum(text) {
  let value = 2166136261;
  for (let i=0;i<text.length;i++) value = Math.imul(value ^ text.charCodeAt(i),16777619);
  return (value >>> 0).toString(16);
}

/** @param {Record<string,any>} state */
export function exportSave(state) {
  const data = JSON.stringify(validate(state));
  return JSON.stringify({game:gameId,profile:profileName,schemaVersion,gameVersion:'0.2.0',dataVersion:state.dataVersion ?? (profileName==='historical'?'nba-2026-12-03':'original-2'),checksum:checksum(data),data});
}

/** @param {string} text */
export function importSave(text) {
  const file = JSON.parse(text);
  if (file?.game !== gameId) throw Error('Basketball Dynasty 세이브 파일을 선택해 주세요.');
  if ((file.profile ?? 'original') !== profileName) throw Error('데이터 프로필이 다른 세이브입니다.');
  if (file.schemaVersion === 0 && file.state) return restore(file.state);
  if (file.schemaVersion !== schemaVersion) throw Error('지원하지 않는 세이브 버전입니다.');
  if (typeof file.data !== 'string' || checksum(file.data) !== file.checksum) throw Error('세이브 무결성 검사에 실패했습니다.');
  return restore(JSON.parse(file.data));
}

function database() {
  if (!opening) opening = new Promise((resolve,reject) => {
    const req = indexedDB.open(dbName,1);
    req.onupgradeneeded = () => req.result.createObjectStore('slots');
    req.onsuccess = () => {
      req.result.onversionchange = () => {req.result.close(); opening = undefined;};
      resolve(req.result);
    };
    req.onerror = () => {opening = undefined; reject(req.error);};
  });
  return opening;
}

const savedAt=new Map();
export const lastSavedAt=(mode='career')=>savedAt.get(mode);
const recovered=new Set();
export function usedBackup(mode='career'){return recovered.has(mode);}
export async function load(mode='career') {
  const db = await database();
  return new Promise((resolve,reject) => {
    const req = db.transaction('slots').objectStore('slots').get(mode);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const slot = req.result;
      recovered.delete(mode);
      savedAt.set(mode,slot?.savedAt);
      revisions.set(mode,slot?.revision ?? 0);
      if (!slot) {resolve(null); return;}
      try {resolve(importSave(slot.current));}
      catch (err) {
        try {const safe=importSave(slot.backup);recovered.add(mode);resolve(safe);}
        catch {reject(err);}
      }
    };
  });
}

/** @param {Record<string,any>} state */
export async function save(state) {
  const current = exportSave(state);
  const db = await database();
  const mode = state.mode;
  const expected = revisions.get(mode) ?? 0;
  return new Promise((resolve,reject) => {
    const stamp=Date.now();
    const tx = db.transaction('slots','readwrite');
    const slots = tx.objectStore('slots');
    const read = slots.get(mode);
    let message = '저장하지 못했습니다. 저장 공간을 확인하고 세이브를 내보내 주세요.';
    read.onsuccess = () => {
      const previous = read.result;
      if ((previous?.revision ?? 0) !== expected) {
        message = '다른 창에서 세이브가 변경되었습니다. 새로고침해 주세요.';
        tx.abort();
        return;
      }
      let backup = previous?.current ?? current;
      try {importSave(backup);} catch {backup = previous?.backup ?? current;}
      slots.put({revision:expected+1,current,backup,savedAt:stamp},mode);
    };
    tx.oncomplete = () => {savedAt.set(mode,stamp);recovered.delete(mode); revisions.set(mode,expected+1); resolve(state);};
    tx.onabort = () => reject(Error(message));
  });
}
