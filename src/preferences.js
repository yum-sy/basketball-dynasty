// Presentation preferences never enter a club save, a match result or the RNG.
// Only accepted values reach CSS or an animation clock. The first is the default.
export const choices={
  confirmSkip:['off','on'],instantReplay:['off','on'],
  watch:['FAST','SMART','CLUTCH'], speed:[1,1.5,2,3], stop:['clutch','risk','off'],
  camera:['broadcast','zoom','wide'], names:['key','all','none'],
  controls:['focus','full'],
  routes:['calls','all','off'], highlights:['full','short','off'],
  intro:['once','always','skip'], reveal:['full','quick','instant'],
  density:['normal','compact','large'], haptics:['on','off'], duck:['on','off']
};
const globalKeys=new Set(['confirmSkip','intro','reveal','density','haptics','duck']);
const localKey='bd-preferences-v1';
const modes=['career','legendary'];
const slot=(key,mode)=>globalKeys.has(key)?key:(modes.includes(mode)?mode:'career')+'.'+key;
let values=Object.create(null);
try{
  const cached=JSON.parse(localStorage.getItem(localKey));
  if(cached && typeof cached==='object')Object.assign(values,cached);
}catch{/* Remain usable in private browsing. */}
function store(){
  try{localStorage.setItem(localKey,JSON.stringify(values));}catch{/* Session only. */}
}
export function pref(key,mode){
  const value=values[slot(key,mode)];
  return choices[key].includes(value)?value:choices[key][0];
}
export function setPref(key,value,mode){
  if(!Object.hasOwn(choices,key)||!choices[key].includes(value))return;
  values[slot(key,mode)]=value;
  store();
}
export function migratePrefs(saves){
  // An unconfigured existing career used to play without automatic pauses.
  for(const mode of modes){
    let oldWatch,oldStop;
    try{
      oldWatch=localStorage.getItem('bd-watch-mode');
      oldStop=localStorage.getItem('bd-auto-bench');
    }catch{/* Session only. */}
    if(!values[slot('watch',mode)] && choices.watch.includes(oldWatch))setPref('watch',oldWatch,mode);
    if(!values[slot('stop',mode)] && (saves[mode]||oldStop!=null))
      setPref('stop',oldStop==='1'?'clutch':'off',mode);
  }
}
export function newClubPrefs(mode){
  // Pin a fresh game's default so next launch doesn't read it as an old save.
  if(!values[slot('stop',mode)])setPref('stop','clutch',mode);
}
export function resetPrefs(){
  values=Object.create(null);
  for(const mode of modes)newClubPrefs(mode);
  try{
    for(const key of ['bd-reduced','bd-watch-mode','bd-auto-bench','bd-intro-seen'])localStorage.removeItem(key);
  }catch{/* Session only. */}
}
export function showIntro(){
  if(pref('intro')==='skip')return false;
  try{return pref('intro')==='always'||localStorage.getItem('bd-intro-seen')!=='1';}
  catch{return true;}
}
export function markIntroSeen(){
  try{localStorage.setItem('bd-intro-seen','1');}catch{/* Session only. */}
}
export function pulse(ms=14){
  if(pref('haptics')==='on' && globalThis.navigator?.maxTouchPoints>0)navigator.vibrate?.(ms);
}
