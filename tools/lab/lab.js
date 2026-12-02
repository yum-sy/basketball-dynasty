import {players,attributes,overall,preview} from '../../src/data.js';
import {sprite} from '../../src/art.js';
const el=id=>document.getElementById(id);
const odds=new Map(preview().map(row=>[row.player.id,row.probability]));
let current;
function renderSprite(){
  const c=document.querySelector('canvas').getContext('2d');
  c.clearRect(0,0,96,96);
  sprite(c,48,86,el('seed').value,el('jersey').value,Number(el('pose').value),2.5);
}
function choose(){
  const p=players.find(p=>p.id===el('season').value);
  if(!p){current=null;el('record').textContent='검색 결과가 없습니다.';el('ratings').replaceChildren();el('ovr').textContent='';return;}
  current=structuredClone(p);
  el('record').textContent=[p.name,p.year,p.team,p.version,p.provenance,`기본 확률 ${((odds.get(p.id)??0)*100).toFixed(5)}%`,p.styles.join(', '),p.awards.join(', ')].join(' · ');
  el('seed').value=p.identityId;
  const legend=document.createElement('legend');legend.textContent='능력치 편집';el('ratings').replaceChildren(legend);
  for(const key of attributes){
    const label=document.createElement('label'),input=document.createElement('input');
    label.textContent=key;input.type='number';input.min=1;input.max=100;input.value=current.attributes[key];
    input.onchange=()=>{current.attributes[key]=Math.max(1,Math.min(100,Math.round(Number(input.value)||1)));input.value=current.attributes[key];recalculate();};
    label.append(input);el('ratings').append(label);
  }
  recalculate();renderSprite();
}
function recalculate(){current.ovr=overall(current.attributes,current.pos);el('ovr').textContent='포지션 가중 OVR '+current.ovr;}
function search(){
  const q=el('query').value.toLowerCase();
  const hits=players.filter(p=>(p.name+' '+p.id).toLowerCase().includes(q)).slice(0,150);
  el('season').replaceChildren(...hits.map(p=>new Option(p.name+' · '+p.year+' · '+p.team,p.id)));
  choose();
}
el('query').oninput=search;el('season').onchange=choose;
for(const id of ['seed','pose','jersey'])el(id).oninput=renderSprite;
el('download').onclick=()=>{
  if(!current)return;
  const blob=new Blob([JSON.stringify({...current,appearanceOverride:{seed:el('seed').value,jersey:el('jersey').value},provenance:'GAME_DESIGN'},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=current.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
search();
