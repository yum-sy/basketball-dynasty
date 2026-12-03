import {getLanguage} from './i18n.js';

export function ratingMeter(current,cap,forecast=null,previous=null){
  if(!Number.isFinite(current) || !Number.isFinite(cap))return '';
  const bound=n=>Math.min(100,Math.max(0,n));
  const caption=getLanguage()==='ko'?`현재 ${current}, 성장 한계 ${cap}`:`Current ${current}, growth cap ${cap}`;
  const ko=getLanguage()==='ko';
  const markers=forecast?[[current,'now'],...forecast.gains.map(n=>[n,'gain']),...forecast.losses.map(n=>[n,'loss'])]:[];
  const marks=markers.map(([n,kind])=>`<i class="pointMark ${kind}" style="left:${bound(n)}%"></i>`).join('');
  const outcomes=forecast?(ko?' · 가능한 값 ':' · Possible ratings ')+markers.map(([n])=>n).join(', '):'';
  const moved=Number.isFinite(previous) && previous!==current;
  const direction=moved?(current>previous?' gainResult':' lossResult'):'';
  const origin=moved?`<i class="ratingOrigin" aria-hidden="true"></i>`:'';
  const transition=moved?(ko?`훈련 전 ${previous}, `:`Before ${previous}, `):'';
  return `<span class="ratingMeter${direction}" role="img" aria-label="${transition}${caption}${outcomes}" data-rating="${current}" data-cap="${cap}" style="${moved?`--before:${bound(previous)}%;`:''}--rating:${bound(current)}%;--limit:${bound(cap)}%"><i class="ratingRoom"></i><i class="ratingFill"></i><i class="ratingLimit"></i>${marks}${origin}</span>`;
}
// The disclosure stays in flow so touch users can inspect a rating inside a
// scrolling panel without a floating tooltip being clipped at its edges.
export function inspectRating(label,meter,values,annotation=''){
  return `<details class="inspectRating" data-values="${values}"><summary><span class="inspectLabel">${label}</span>${meter}${annotation}</summary><span class="inspectValues">${values}</span></details>`;
}
export function ratingLegend(forecast=false,risk=false){
  const ko=getLanguage()==='ko';
  return `<span class="ratingLegend"><span><i class="currentKey"></i>${ko?'현재':'Current'}</span><span><i class="roomKey"></i>${ko?'성장 여지':'Room to grow'}</span><span><i class="limitKey"></i>${ko?'한계':'Cap'}</span>${forecast?`<span><i class="gainKey"></i>${ko?'성장 지점':'Gain'}</span>`:''}${risk?`<span><i class="lossKey"></i>${ko?'대실패 지점':'Setback'}</span>`:''}</span>`;
}
