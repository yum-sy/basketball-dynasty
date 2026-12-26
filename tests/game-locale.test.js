import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {filterCatalog,players,teams} from '../src/data.js';
import {playerNameMatches,translateGame,translateNamesInText} from '../src/game-locale.js';
import {attrNames,cities,modeName,phaseName,screens,tacticLabels,versionName} from '../src/ko.js';

const hangul=/[가-힣]/u;
test('every Korean domain error and persisted save warning has an English message',async()=>{
  let count=0;
  for(const file of ['game','data','league','health','tower','events','storage']){
    const src=await readFile(new URL('../src/'+file+'.js',import.meta.url),'utf8');
    const literals=[...src.matchAll(/(['"])([^'"\n]+?\.)\1/g)].map(m=>m[2]).filter(text=>hangul.test(text));
    for(const literal of new Set(literals)){
      count++;const output=translateGame(literal,'en');
      assert.ok(!hangul.test(output),file+' -> '+literal);
    }
  }
  assert.ok(count>=60);
});
test('domain display maps include attributes, tactics, filters and all thirty team names',()=>{
  for(const group of [attrNames,cities,modeName,phaseName,screens,tacticLabels,versionName])for(const [id,label] of Object.entries(group)){
    assert.ok(!hangul.test(translateGame(label,'en')),label);
    assert.equal(translateGame(id,'ko'),label);
  }
  for(const f of filterCatalog)assert.ok(!hangul.test(translateGame(f.label,'en')),f.label);
  assert.equal(new Set(teams.map(id=>translateGame(id,'en'))).size,30);
  assert.equal(translateGame('Unknown historic surname','ko'),'Unknown historic surname');
  assert.equal(translateGame(null,'ko'),null);
});
test('all Korean rookie name combinations have distinct reversible Roman spellings',async()=>{
  const src=await readFile(new URL('../src/league.js',import.meta.url),'utf8');
  const names=key=>[...src.match(new RegExp('const '+key+'=\\[([^\\]]+)\\]'))[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
  const output=new Set();
  for(const family of names('surnames'))for(const given of names('names')){
    const name=family+given,en=translateGame(name,'en');
    assert.match(en,/^[A-Za-z-]+ [A-Za-z-]+$/);
    assert.equal(translateGame(en,'ko'),name);output.add(en);
  }
  assert.equal(output.size,320);
});
test('original catalog names display in Korean and can be searched by the same canonical identity',()=>{
  for(const p of players.filter(p=>p.identityId.startsWith('orig-'))){
    const before=p.name,ko=translateGame(p.name,'ko');
    assert.match(ko,/^[가-힣]+ [가-힣]+$/);
    assert.equal(translateGame(ko,'en'),translateGame(before,'en'));
    assert.equal(p.name,before);
  }
});
test('all public identities have distinct bilingual names and old saves and searches still resolve',()=>{
  const publicPlayers=players.filter(p=>p.identityId.startsWith('orig-'));
  const en=new Set(publicPlayers.map(p=>p.name));
  assert.equal(en.size,450);
  assert.equal(new Set([...en].map(name=>translateGame(name,'ko'))).size,450);
  for(const old of ['Eli Mercer','일라이 머서']){
    assert.equal(translateGame(old,'en'),'Tray Yunne');
    assert.equal(translateGame(old,'ko'),'트레이 윤');
    assert.equal(translateNamesInText('★ '+old+' (PG)','en'),'★ Tray Yunne (PG)');
    assert(playerNameMatches('Tray Yunn',old));
    assert(playerNameMatches(old,'트레이'));
  }
  assert(playerNameMatches('Mikel Jorden','조든'));
  assert(playerNameMatches('Mikel Jorden','MIKEL'));
});
test('saved match commentary resolves names and basketball actions together',async()=>{
  const src=await readFile(new URL('../src/match.js',import.meta.url),'utf8');
  const actions=[...src.match(/const messages\s*=\s*\{([\s\S]+?)\n\};/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
  assert.ok(actions.length>=10);
  for(const action of actions){
    const log='김도현 · '+action+' +2';
    const en=translateGame(log,'en');
    assert.ok(!hangul.test(en),log);assert.ok(en.startsWith('Kim Do-hyeon · '));assert.ok(en.endsWith(' +2'));
  }
  assert.equal(translateGame('임시 SG · 야투 성공 +3','en'),'Reserve SG · Field goal made +3');
  assert.equal(translateGame('Eli Mercer · Field goal made +2','ko'),'트레이 윤 · 야투 성공 +2');
  assert.equal(translateGame('한 경기 40득점','en'),'40 points in one game');
  assert.equal(translateGame('Five Out 25승','en'),'25 wins with Five Out');
  assert.equal(translateGame('시즌 20승','en'),'20 wins in a season');
});

test('captions localize embedded names and franchises while preserving unknown names and identifiers',()=>{
  assert.equal(translateNamesInText('Selected 김도현 for 보스턴 (소식)','en'),'Selected Kim Do-hyeon for Boston (소식)');
  assert.equal(translateNamesInText('Kim Do-hyeon / Boston / Eli Mercer','ko'),'김도현 / 보스턴 / 트레이 윤');
  assert.equal(translateNamesInText('임시 PG, 이준 and 피닉스.','en'),'Reserve PG, Lee Jun and Phoenix.');
  assert.equal(translateNamesInText('[BOS] 박민수 → ATL','en'),'[Boston] Park Min-su → Atlanta');
  assert.equal(translateNamesInText('role_BOS / h-ATL-23 / 홍길동','en'),'role_BOS / h-ATL-23 / 홍길동');
  assert.equal(translateNamesInText('Posted by 보스턴은행','en'),'Posted by 보스턴은행');
});

test('every historic roster identity is readable in both languages, including saved commentary',async()=>{
  const {default:archive}=await import('../data/legend-rosters.json',{with:{type:'json'}});
  const {localize}=await import('../src/i18n.js');
  for(const [,name] of archive.names){
    const ko=localize(name,'ko'),en=localize(name,'en');
    assert.match(ko,/^[가-힣 ]+$/u,name);
    assert.match(en,/^[\p{Script=Latin}\p{M}.' -]+$/u,name);
    assert(localize(name+' · 야투 성공 +2','ko').startsWith(ko+' · '),name);
  }
  assert.equal(localize('Nikola Jokić의 패스','ko'),'니콜라 요니치의 패스');
  assert.equal(localize('Monte Morris','ko'),'몬테 모린');
  assert.equal(localize('Jonas Valančiūnas','ko'),'요나스 발렌추나스');
  assert(playerNameMatches('Nikola Jokić','jokic'));
  assert(playerNameMatches('Egor Dёmin','예고르'));
});
