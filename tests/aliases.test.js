import test from 'node:test';
import assert from 'node:assert/strict';
import names from '../data/player-readings-ko.json' with {type:'json'};
import stars from '../data/star-aliases.json' with {type:'json'};
import generated from '../data/historical-aliases.json' with {type:'json'};
import {clubNames} from '../data/original-names.js';
import {clubAliases} from '../data/club-aliases.js';
import {localize} from '../src/i18n.js';
import {playerNameMatches} from '../src/game-locale.js';

import {courtNames} from '../src/broadcast-read.js';
import previous from '../data/previous-player-aliases.json' with {type:'json'};

test('every archived spelling has a stable distinct bilingual display pair, including embedded captions',()=>{
  const unique=new Set(),raw=new Set(Object.entries(names).flat());
  assert.equal(Object.keys(stars).length+Object.keys(generated).length,Object.keys(names).length);
  for(const key of [...Object.keys(names),...Object.values(clubNames).flat().map(x=>x.en)]){
    const en=localize(key,'en'),ko=localize(key,'ko');
    assert.match(en,/^[\p{Script=Latin}\p{M}.' -]+$/u,key);
    assert.match(ko,/^[가-힣 ]+$/u,key);
    if(names[key])assert.deepEqual([en,ko],stars[key]??generated[key],key);
    for(const label of [en,ko]){
      assert(!raw.has(label),key+' → '+label);
      assert(!unique.has(label),key+' → '+label);
      unique.add(label);
      assert.equal(localize(label,'ko'),ko,key);
      assert.equal(localize(label,'en'),en,key);
      assert(playerNameMatches(key,label),key);
    }
    assert.equal(localize('★ '+key+'의 패스','ko'),'★ '+ko+'의 패스',key);
    assert.equal(localize('★ '+key+' +2','en'),'★ '+en+' +2',key);
  }
});
test('old club labels remain readable without changing codes in IDs',()=>{
  for(const [code,{oldKo,oldEn,ko,en}] of Object.entries(clubAliases)){
    if(!['LAC','LAL','GSW'].includes(code)){
      assert.equal(ko,oldKo);
      assert.equal(en,oldEn);
    }else{
      assert.notEqual(ko,oldKo);
      assert.notEqual(en,oldEn);
    }
    for(const word of [code,oldKo,oldEn,ko,en]){
      assert.equal(localize(word,'ko'),ko);
      assert.equal(localize(word,'en'),en);
    }
    assert.equal(localize('h-'+code+'-23','en'),'h-'+code+'-23');
  }
});

test('single-player tags fit both languages and never show a suffix or lone syllable',()=>{
  for(const name of [...Object.keys(names),...Object.values(clubNames).flat().map(x=>x.en)]){
    for(const lang of ['ko','en']){
      const tag=courtNames([[{name}]],key=>localize(key,lang))(name);
      assert(tag.length>=2 && tag.length<=(lang==='ko'?6:10),name+' → '+tag);
      assert(!/^(주니어|시니어|[이삼사오]세|Jr\.?|Sr\.?|II|III|IV|V)$/.test(tag),name+' → '+tag);
    }
  }
});

test('previous display pairs still work in search and saved commentary',()=>{
  for(const [key,pair] of Object.entries(previous)){
    for(const label of pair){
      assert(playerNameMatches(key,label),key);
      for(const lang of ['en','ko'])assert.equal(localize(label,lang),localize(key,lang),key);
    }
  }
});
