import {seasonPairs} from './season-pair.js';
import {attrNames,tacticLabels} from './ko.js';
import './season-pair.css';

export function pairPanel(s,p,{h,btn,rosterText:t,localize}){
  const pairs=seasonPairs(s,p);
  if(!pairs.length)return '';
  const rows=pairs.map(row=>{
    const actions=!s.match && !s.reward && !s.pending.length && s.phase!=='ended';
    const action=row.drill?'pairDrill':'pairTactics';
    const name=row.drill?t('훈련 보기','Drill'):localize(tacticLabels[row.tactic]);
    const args='data-id="'+h(p.id)+'" data-year="'+row.year+'"';
    return '<div><span><b>'+row.year+' · OVR '+row.ovr+'</b><br>'+h(localize(attrNames[row.key]))+' '+row.source+
      t(' / 현재 ',' / Now ')+row.current+'</span>'+(actions?btn(action,h(name)+' ›','compact',args):'')+'</div>';
  });
  return '<details class="seasonPair"><summary>'+t('시즌 연구','Season film')+' · '+t('현재 ','Now ')+p.year+' · '+t((pairs.length+1)+'시즌',(pairs.length+1)+' seasons')+
    '</summary><section>'+rows.join('')+'</section></details>';
}
