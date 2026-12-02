import {uiMessages, uiPatterns, koMessages} from './ui-locale.js';
import {translateContent} from './content-locale.js';
import {translateGame,translateNamesInText} from './game-locale.js';

let language='ko';
try { if(localStorage.getItem('bd-language')==='en') language='en'; } catch {}
export const getLanguage=()=>language;
const memory={ko:new Map(),en:new Map()};
function translate(s,lang) {
  const dict=lang==='en'?uiMessages:koMessages;
  if(Object.hasOwn(dict,s)) return dict[s];
  let result=translateContent(s,lang);
  if(result===s && lang==='en') {
    if(s==='업데이트 준비 완료 · 모든 게임 창을 닫은 후 적용') return 'Update ready · Close all game windows to apply';
    result=s.replace(/^오프라인 준비 (\d+) \/ (\d+)$/, 'Preparing offline play $1 / $2');
    for(const [pattern,replacement] of uiPatterns) result=result.replace(pattern,replacement);
  }
  result=translateGame(result,lang);
  for(const sep of [' · ',' / ', ' | ']) {
    if(result.includes(sep)) result=result.split(sep).map(part=>Object.hasOwn(dict,part)?dict[part]:translateGame(part,lang)).join(sep);
  }
  if (lang === 'ko') {
    result = result.replace(/\b(PG|SG|SF|PF|C|OVR|MVP|FTA|FTM)\b/g, term => koMessages[term]);
    result = result.replace(/Lv\.(\d+)/g, '$1단계').replace(/농구 IQ/g, '농구 이해도');
  }
  return translateNamesInText(result,lang);
}
export function localize(value,lang=language) {
  if(typeof value!=='string'||!value.trim())return value;
  const key=value.trim(), cache=memory[lang];
  if(!cache.has(key)) {
    if(cache.size>=12000)cache.clear();
    cache.set(key,translate(key,lang));
  }
  return value.replace(key,()=>cache.get(key));
}
const sources=new WeakMap();
const attrs=['aria-label','title','placeholder','alt'];
function apply(node,key,current,write) {
  const record=sources.get(node)??new Map();
  const old=record.get(key);
  const source=old?.rendered===current?old.source:current;
  const rendered=localize(source);
  record.set(key,{source,rendered});sources.set(node,record);
  if(current!==rendered)write(rendered);
}
export function translateTree(root) {
  if(!root)return;
  if(root.nodeType===3) {
    if(root.parentElement?.closest('script,style,noscript,textarea,[contenteditable=true]'))return;
    apply(root,'text',root.data,v=>{root.data=v;});return;
  }
  if(root.nodeType===1) {
    if(root.matches('script,style,noscript,textarea,[contenteditable=true]'))return;
    if(root.tagName==='OPTION'&&!root.hasAttribute('value'))root.value=root.textContent;
    for(const attr of attrs)if(root.hasAttribute(attr))apply(root,attr,root.getAttribute(attr),v=>root.setAttribute(attr,v));
  }
  for(const child of root.childNodes??[]) translateTree(child);
}
function syncDocument(){
  if(typeof document==='undefined')return;
  document.documentElement.lang=language;
  const manifest=document.querySelector('link[rel=manifest]');
  if(manifest)manifest.href=language==='en'?'./manifest-en.webmanifest':'./manifest.webmanifest';
  translateTree(document.documentElement);
}
export function setLanguage(lang){
  if(lang!=='en'&&lang!=='ko')return;
  language=lang;
  try{localStorage.setItem('bd-language',lang);}catch{}
  syncDocument();
}
if(typeof document!=='undefined'){
  syncDocument();
  new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='childList')for(const child of record.addedNodes)translateTree(child);
      else translateTree(record.target);
    }
  }).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrs});
}
