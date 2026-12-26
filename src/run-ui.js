import {draftOptions,scouting} from './run-plan.js';
import {identities,identityFit} from './identity.js';
import {ranking} from './league.js';
import './run.css';

const byId=id=>identities.find(x=>x.id===id);
const localized=(x,t,prefix='')=>prefix?t(x[prefix+'Ko'],x[prefix+'En']):t(x.ko,x.en);
const badges={break:'»',motion:'∞',arc:'Ⅲ',towers:'Ⅱ',press:'×',bench:'Ⅵ',ace:'★'};
export function runStrip(s,{rosterText:t,btn}){
  const draft=draftOptions(s),current=byId(s.identity?.id);
  const title=draft.length?(current?t('강화 또는 전환','Evolve or switch'):t('팀 철학 선택','Choose identity')):
    current?localized(current,t)+' '+(s.identity.level===2?'Ⅱ':'Ⅰ')+' · '+identityFit(s,current.id)+'%':s.phase==='tower'?t('팀 철학 미선택','No team identity'):t('5경기 후 팀 철학 선택','Identity after game 5');
  const scout=s.scoutedGame===s.history.length;
  return '<section class="runStrip">'+btn('identityDesk',title+' ›',draft.length?'draftReady':'')+
    btn('scoutDesk',scout?t('분석 보기','Report'):t('상대 분석 ◆2','Scout ◆2'),'','')+'</section>';
}
export function identityDesk(s,{rosterText:t,btn},selected){
  const draft=draftOptions(s), current=byId(s.identity?.id);
  const ids=draft.length?draft:current?[current.id]:identities.map(x=>x.id);
  const id=ids.includes(selected)?selected:ids[0], x=byId(id);
  const intro=draft.length?(current?t('현재 철학을 강화하거나 새 철학 Ⅰ로 전환합니다. 이번 도전의 마지막 선택입니다.','Upgrade or switch to level I. This locks your build for the run.'):
    t('이번 도전의 세 후보입니다. 41경기 후 한 번 더 선택합니다.','Choose one of three. Refine your style after game 41.')):
    current?(s.identity.decided?t('이번 도전의 팀 철학','Locked for this run'):t('41경기 후 강화 또는 전환','Evolve or switch after game 41')):
    s.phase==='tower'?t('다음 도전에서 선택할 수 있습니다.','Available on your next run.'):t('5경기를 치르면 이 중 세 가지가 제시됩니다.','Three of these styles will be offered after game 5.');
  const evolve=current?.id===id && draft.length;
  return '<section class="styleDesk"><p>'+intro+'</p><div>'+ids.map(key=>{
    const item=byId(key),fit=identityFit(s,key);
    return btn('viewStyle','<i>'+badges[key]+'</i>'+localized(item,t)+'<b>'+fit+'%</b><meter min="0" max="100" value="'+fit+'"></meter>','',`data-id="${key}" aria-pressed="${key===id}"`);
  }).join('')+'</div><small>'+t('선수단·전술 적합도 · 코트 위 5인에 따라 변동','Roster & tactic fit · changes with the five on court')+'</small>'+
    '<h3>'+localized(x,t)+(evolve?' Ⅰ → Ⅱ':'')+'</h3><p>'+localized(x,t,'fit')+'</p><p class="perk">+ '+localized(x,t,'benefit')+'</p><p class="cost">− '+localized(x,t,'cost')+'</p>'+
    (evolve?'<p>'+t('강점 효과 약 25% 증가 · 부담 유지','About 25% stronger upside · same trade-off')+'</p>':'')+
    (draft.length?btn('chooseIdentity',localized(x,t)+' · '+(evolve?t('강화 확정','Upgrade'):current?t('전환 확정','Switch'):t('선택 확정','Confirm')),'primary','data-id="'+id+'"'):'')+'</section>';
}
export function scoutDesk(s,{rosterText:t,btn,localize,h,tacticLabels}){
  if(s.scoutedGame!==s.history.length)return '<p>'+t('상대 선발의 강점과 약점, 예상 첫 전술과 대응책을 확인합니다. 이번 경기 전까지 다시 볼 수 있습니다.','See starter strengths, weaknesses and counters to the projected opening schemes. Reopen until tipoff.')+'</p>'+
    btn('payScout',t('분석 ◆2 · 보유 ','Scout ◆2 · Balance ')+(s.stamps??0),'primary',s.stamps>=2?'':'disabled');
  const {plan,attack,defense,best,weak}=scouting(s);
  const names={threePoint:t('3점','Threes'),postScoring:t('포스트','Post'),driving:t('돌파','Drives'),passing:t('패스','Passing'),perimeterDefense:t('외곽 수비','Perimeter D'),interiorDefense:t('골밑 수비','Interior D')};
  const label=key=>h(localize(tacticLabels[key]??key));
  return '<section class="styleDesk"><p class="cost">'+t('경계 · ','Watch · ')+names[best.key]+' '+best.rating+' · '+h(localize(best.player.name))+'</p><p class="perk">'+t('약점 · ','Weak spot · ')+names[weak.key]+' '+weak.rating+'</p><small>'+t('선발 5인 평균 · 6개 영역 비교','Starting five averages · six categories')+'</small><h3>'+t('예상 전술 → 대응','Projected → Counter')+'</h3><p>'+label(plan.offense)+' → '+label(defense)+'</p><p>'+label(plan.defense)+' → '+label(attack)+'</p><small>'+t('우리 전술에 따라 상대도 변경할 수 있습니다.','The opponent can adjust to your setup.')+'</small>'+btn('scoutTactics',t('전술 설정','Set tactics'),'primary')+'</section>';
}
export function seasonRace(s,t){
  const order=ranking(s),rank=order.indexOf(s.team)+1;
  if(s.games<5)return t('개막 · 첫 5경기로 팀 파악','Opening stretch · learn your roster');
  const rivalry=s.history.filter(g=>g.opponent===s.opponent && g.opponentYear===s.opponentYear).at(-1);
  if(rivalry && s.games<60)return t('재대결 · 지난 경기 ','Rematch · Last score ')+rivalry.score.join('–');
  if(s.games<20)return t('팀 구축 · ','Build · ')+t('현재 '+rank+'위','#'+rank);
  if(s.games<41){
    const recent=s.history.slice(-5).filter(g=>g.won).length;
    return t('최근 5경기 '+recent+'승 · 재정비까지 '+(41-s.games)+'경기',recent+' wins in 5 · Review in '+(41-s.games));
  }
  if(s.games<60){
    const tired=s.roster.filter(p=>!p.injury&&p.fatigue>=45).length;
    return t('후반기 · 피로 누적 '+tired+'명 · 부상 '+s.roster.filter(p=>p.injury).length+'명','Stretch · '+tired+' tired · '+s.roster.filter(p=>p.injury).length+' injured');
  }
  const line=rank>10?10:rank>5?5:rank>1?1:2;
  const diff=Math.abs(s.table[order[line-1]].w-s.wins);
  if(order[line-1]===s.opponent)return t('직접 맞대결 · 상대 '+line+'위 · '+diff+'승 차','Head to head · #'+line+' · Gap '+diff+' W');
  return t('순위 경쟁 · '+line+'위와 '+(diff?diff+'승 차':'동률'),'Race · '+(diff?diff+' wins from #':'Tied with #')+line);
}

// Actual box scores, not estimates of points caused by a modifier.
export function identityLine(s,t){
  const style=byId(s.identity?.id),m=s.lastMatch;
  if(!style || !m?.box?.[0] || !m.starters?.[0])return '';
  const rows=Object.values(m.box[0]);
  const sum=(key,list=rows)=>list.reduce((v,p)=>v+p[key],0);
  const metric={
    motion:()=>t('도움 ','AST ')+sum('ast'),
    arc:()=>t('3점 ','3PT ')+sum('threeMade')+'/'+sum('threeAtt'),
    press:()=>t('상대 실책 ','Opp TO ')+sum('tov',Object.values(m.box[1])),
    towers:()=>t('리바운드 ','REB ')+sum('reb')+' · '+t('블록 ','BLK ')+sum('blk'),
    bench:()=>t('벤치 득점 ','Bench PTS ')+sum('pts',rows.filter(r=>!m.starters[0].includes(r.id))),
    ace:()=>t('최다 득점 ','Top scorer ')+Math.max(...rows.map(r=>r.pts)),
    break:()=>t('2점 ','2PT ')+(sum('fgm')-sum('threeMade'))+'/'+(sum('fga')-sum('threeAtt'))
  };
  return localized(style,t)+' · '+metric[style.id]();
}
export function styleScout(s,card,t){
  const style=byId(s.identity?.id);
  if(!style || s.phase==='ended')return '';
  const score=p=>style.keys.reduce((n,k)=>n+(p.attributes?.[k]??p.ovr),0)/style.keys.length;
  const rivals=s.roster.filter(p=>p.pos===card.pos);
  const grade=Math.round(score(card));
  const best=rivals.length?Math.round(Math.max(...rivals.map(score))):null;
  return '<span class="fitTag">'+localized(style,t)+t(' 특기 평균 ',' skill avg ')+grade+
    (best==null?'':t(' · 동포지션 최고 ',' · Best at position ')+best)+'</span>';
}

export function towerBook(s,{rosterText:t,h,localize,teamLabel,seasonLabel}){
  const current=s.history.filter(g=>g.phase==='tower' && g.won).map(g=>[g.opponent,g.opponentYear]);
  const runs=[...s.seasons,{towerWins:current,result:s.reason,lastDuel:{identity:s.identity},floor:s.floor}];
  const rows=runs.map(({towerWins:wins,result,lastDuel,floor},index)=>{
    if(!floor)return '';
    const style=byId(lastDuel?.identity?.id);
    const clear=result==='clear';
    const start=floor-(wins?.length??0)+(clear?1:0);
    const flags=(wins??[]).map(([team,year],i)=>'<span><b>'+(start+i)+'F</b>'+
      h(localize(teamLabel(team)))+'<small>'+h(seasonLabel(year))+'</small></span>').join('');
    const title=clear?t('★ 정복','★ Cleared'):result==='towerLoss'?t(floor+'층 탈락','Out on '+floor+'F'):t(floor+'층 도전',floor+'F');
    return '<details '+(index===runs.length-1?'open':'')+'><summary>#'+(index+1)+' · '+title+(style?' · '+localized(style,t):'')+'</summary>'+
      (flags?'<div>'+flags+'</div>':'')+'</details>';
  }).reverse().join('');
  return rows?'<section class="towerBook"><h2>'+t('타워 전적 · 꺾은 팀','Tower · Defeated teams')+'</h2>'+rows+'</section>':'';
}
