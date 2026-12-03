import {getLanguage} from './i18n.js';

export function ratingMeter(current,cap){
  if(!Number.isFinite(current) || !Number.isFinite(cap))return '';
  const bound=n=>Math.min(100,Math.max(0,n));
  const caption=getLanguage()==='ko'?`현재 ${current}, 성장 한계 ${cap}`:`Current ${current}, growth cap ${cap}`;
  return `<span class="ratingMeter" role="img" aria-label="${caption}" data-rating="${current}" data-cap="${cap}" style="--rating:${bound(current)}%;--limit:${bound(cap)}%"><i class="ratingRoom"></i><i class="ratingFill"></i><i class="ratingLimit"></i></span>`;
}
export function ratingLegend(){
  const ko=getLanguage()==='ko';
  return `<span class="ratingLegend"><span><i class="currentKey"></i>${ko?'현재':'Current'}</span><span><i class="roomKey"></i>${ko?'성장 여지':'Room to grow'}</span><span><i class="limitKey"></i>${ko?'한계':'Cap'}</span></span>`;
}
