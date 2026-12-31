import {coachStyle,coachStyles,coachingRecord,familiarityCost} from './coach-career.js';

export function careerDesk(s,{h,rosterText:t,btn,localize,tacticLabels},archive=false){
  if(s.mode!=='career'||(!archive&&(s.match||s.phase==='ended')))return '';
  const {wins,losses,post,titles,rows}=coachingRecord(s);
  const selected=coachStyle(s.coachStyle);
  const record=(w,l)=>t(w+'승 '+l+'패',w+'W '+l+'L');
  const title=archive?t('감독 경력','Coaching record')+' · '+record(wins,losses):
    t('감독 철학','Coach style')+' · '+(selected?t(...selected.name):t('선택하기','Choose'));
  const heading=archive?t('플레이오프 '+post+'승 · 우승 '+titles+'회','Playoff wins '+post+' · Titles '+titles):
    t('공수·속도·슛 비중 적용 · 전술 숙련 '+(s.familiarity??0),'Schemes, pace, shots · Familiarity '+(s.familiarity??0));
  const cards=coachStyles.map(plan=>{
    const row=rows.get(plan.id);
    if(archive&&!row)return '';
    const current=plan===selected;
    const same=current && ['offense','defense','tempo','outside'].every(k=>plan[k]===(s.tactics[k]??0));
    const cost=familiarityCost(s,plan);
    const action=same?t('적용 중','Active'):current?t('복귀','Restore'):t('적용','Apply');
    const use=row?.total?Math.round(100*row.hits/row.total)+'%':'—';
    const log=row?record(row.wins,row.losses)+' · '+t('공수 일치 ','Scheme use ')+use:'';
    const label=localize(tacticLabels[plan.offense])+' · '+localize(tacticLabels[plan.defense]);
    const click=archive?'':btn('coachStyle',action+(cost?'<small>'+t('숙련 −','Fam. −')+cost+'</small>':''),'compact','data-choice="'+plan.id+'"'+(same?' disabled':''));
    return '<div class="coachLine"><span><b>'+(current?'★ ':'')+t(...plan.name)+'</b> '+log+
      (archive?'':'<small>'+h(label)+'</small><small>'+t(...plan.detail)+'</small>')+'</span>'+click+'</div>';
  }).join('');
  const footer=archive?t('선택 후 경기만 철학별로 집계 · 일치율은 실제 공수 전술 기준','Only games with a chosen style are grouped. Usage counts matching plays.'):
    t('전술을 바꿔도 철학은 유지됩니다. ★ 복귀로 원래 전술을 적용하세요.','Changing tactics keeps your style. Restore ★ reapplies its tactics.');
  return '<details class="coachCareer"><summary>'+title+'</summary><b>'+heading+'</b>'+cards+
    '<small>'+footer+'</small>'+(!archive&&selected?btn('coachStyle',t('철학 해제 · 현재 전술 유지','Clear style · keep tactics'),'compact','data-choice="clear"'):'')+'</details>';
}
