import {routePair} from './run-advice.js';
import {secondPlan,planName,answerTo} from './dynasty.js';
import {rivalReport} from './tower-report.js';
import {runRule,freshDuo,isRevenge,rivalTeam} from './run-rules.js';
import {runGoals} from './tower-goals.js';
import {draftOptions,towerLesson,scouting,franchiseSeries,scoutCost} from './run-plan.js';
import {branchOf,specialty,branchEligible} from './identity-branches.js';
import {identityPlan,identityUsage} from './identity-plan.js';
import {identities,identityFit,pathPreview} from './identity.js';
import {legendOdds} from './legend-rosters.js';
import {ranking,rotationStrength} from './league.js';
import './run.css';

const byId=id=>identities.find(x=>x.id===id);
const localized=(x,t,prefix='')=>prefix?t(x[prefix+'Ko'],x[prefix+'En']):t(x.ko,x.en);
const badges={break:'»',motion:'∞',arc:'Ⅲ',towers:'Ⅱ',press:'×',bench:'Ⅵ',ace:'1:1'};
export function runStrip(s,{rosterText:t,btn}){
  const draft=draftOptions(s),current=byId(s.identity?.id);
  const branch=branchOf(s.identity);
  const title=draft.length===4?t('팀 철학 3+1','Identity 3+1'):draft.length?(current?t('강화 또는 전환','Evolve or switch'):t('팀 철학 선택','Choose identity')):
    current?localized(branch??current,t)+' '+(s.identity.level===2?'Ⅱ':'Ⅰ')+' · '+identityFit(s,current.id)+'%':s.phase==='tower'?t('팀 철학 미선택','No team identity'):t('5경기 후 팀 철학 선택','Identity after game 5');
  const scout=s.scoutedGame===s.history.length;
  const rule=runRule(s),duo=freshDuo(s),revenge=isRevenge(s);
  const label=revenge?t('설욕전','Revenge'):duo?t('듀오','Duo')+' '+duo.count:
    s.phase==='tower'?t('듀오 ','Duos ')+(s.duos?.length??0):t('듀오·규칙','Duos & rules');
  const unlock=draft.length && (current?s.games===Math.max(41,s.identity.since+1):s.games===5);
  const hint=unlock?title:revenge?label:current?localized(branch??current,t):draft.length?t('철학 후보 '+draft.length,'Styles '+draft.length):t('철학·분석','Style & scout');
  return '<details class="teamStrategy"><summary>'+t('팀 전략','Team strategy')+'<span>'+hint+'</span></summary>'+
    '<section class="runStrip'+(rule?' withRule':'')+'">'+btn('identityDesk',title)+
    (rule?btn('runNotes',label,'ruleIcon'):'')+
    btn('scoutDesk',scout?t('분석 보기','Report'):t('분석 ◆','Scout ◆')+scoutCost(s))+'</section></details>';
}

export function runNotes(s,{rosterText:t,h,localize,teamLabel}){
  const rule=runRule(s);
  if(!rule)return '';
  const name=n=>h(localize(n));
  const rival=rivalTeam(s)??s.rivalBeaten;
  const last=s.seasons.at(-1)?.lastDuel;
  const duo=freshDuo(s);
  const pairs=[...(s.duos??[])].sort((a,b)=>Number(b.key===duo?.key)-Number(a.key===duo?.key)||b.record-a.record);
  const route=rival&&(s.phase==='regular'||s.rivalBeaten)?'<section><b>'+t('설욕전 · ','Revenge · ')+name(teamLabel(rival))+
    (last?.score?' '+last.score.join('–'):'')+'</b><p>'+(s.rivalBeaten?t('✓ 설욕 성공','✓ Avenged'):
    t('지난 타워에서 진 구단입니다. 정규 시즌 첫 승리 시 ◆+1','They ended your last climb. Earn ◆+1 for your first regular-season win against them.'))+'</p></section>':'';
  return '<div class="runNotes">'+(s.phase==='regular'?'<section><b>'+localized(rule,t)+' · '+t('이번 도전','This run')+
    '</b><p>'+runGoals(s,t)+'</p><small>'+t('두 목표는 각각 ◆2 · 최대 보유 6','Each of these goals pays ◆2 · Hold up to 6')+'</small></section>':'')+
    route+'<section><b>'+t('패스 듀오','Passing duos')+(duo?' · '+t('다음 분석 ◆1','Scout ◆1'):'')+'</b><p>'+
    t('정규 시즌 한 경기에서 한 선수가 같은 동료에게 도움 3개 이상을 기록하면 다음 경기 상대 분석이 ◆1입니다. 최다 조합 한 쌍만 기록합니다.',
      'Set up the same teammate for three baskets in a regular-season game to scout the next opponent for ◆1. Only the top pair is recorded.')+'</p>'+
    pairs.map(d=>'<article><b>'+name(d.passer)+' → '+name(d.scorer)+'</b><small>'+
      (d.key===duo?.key?t('지난 경기 도움 '+duo.count+' · ','Last game '+duo.count+' AST · '):'')+t('최다 '+d.record+' · '+d.games+'경기','Best '+d.record+' · '+d.games+' games')+'</small></article>').join('')+'</section></div>';
}
function planCard(s,id,drafting,{rosterText:t,btn,h,localize,tacticLabels}){
  const plan=identityPlan(s,id);
  if(!plan)return '';
  const {scheme,focus,swap,lead,before,after,manual,matched}=plan;
  const name=p=>h(localize(p.name));
  const lines=[];
  if(scheme){
    const change=scheme==='deep'?t('벤치 확대','Deep bench'):h(localize(tacticLabels[scheme]??scheme));
    const loss=(s.familiarity??0)-(plan.next.familiarity??0);
    lines.push(change+(loss>0?t(' · 숙련 −',' · Familiarity −')+loss:''));
  }
  if(focus)lines.push(t('공격 중심 ','Focus · ')+name(focus));
  if(swap)lines.push(t('선발 ','Start ')+name(swap.in)+' ← '+name(swap.out));
  if(!lines.length){
    if(!matched && id==='bench' && manual)lines.push(t('수동 시간 유지 · 벤치 확대 검토','Custom minutes kept · consider deep bench'));
    else if(lead)lines.push(t('강점 선수 · ','Key player · ')+name(lead));
    else lines.push(t('필요한 역할의 선수 부족','Missing a rotation player'));
  }
  if(lead && scheme && !swap && !focus && !s.identity?.level)lines.push(t('강점 선수 · ','Key player · ')+name(lead));
  const fit=t('적합도 ','Fit ')+before+'%'+(after>before?' → '+after+'%':'');
  const option=after<=before?'':drafting?
    '<label><input type="checkbox" id="styleProposal">'+t('추천 적용','Use plan')+'</label>':
    btn('applyStylePlan',t('추천 적용','Apply plan'),'compact');
  return '<aside class="stylePlan"><b>'+fit+'</b><span>'+lines.join('<br>')+'</span>'+option+'</aside>';
}
export function identityDesk(s,ctx,selected){
  const {rosterText:t,btn,h,localize}=ctx;
  const draft=draftOptions(s), current=byId(s.identity?.id);
  const ids=draft.length?draft:current?[current.id]:identities.map(x=>x.id);
  const [picked,key]=(selected??'').split('/');
  const lesson=towerLesson(s);
  const extra=draft.length===4;
  // A preview never changes the random draw, commits a style or applies its tactical plan.
  const fits=Object.fromEntries(ids.map(key=>[key,identityFit(s,key)]));
  const best=Math.max(...Object.values(fits));
  const focus=current?.id??ids.find(key=>fits[key]===best);
  const id=ids.includes(picked)?picked:focus, x=byId(id);
  const stat={bench:['벤치 득점','Bench PTS'],threeMade:['3점','3PM'],reb:['리바운드','REB'],
    ast:['도움','AST'],tov:['실책','TO'],fta:['자유투 시도','FTA'],forfeit:['몰수','Forfeit']}[lesson?.key];
  const film=stat?t(...stat)+' → '+localized(byId(lesson.style),t):t('후보 하나 추가','Extra style');
  const intro=extra?t('지난 타워에서 추가된 후보 · ','Extra pick from last tower · ')+film:draft.length?(current?t('마지막 선택 · 진화 또는 전환','Final pick · Evolve or switch'):
    t('첫 선택 · 41경기 후 진화 또는 전환','Pick one · Evolve or switch after 41')):
    current?(s.identity.decided?t('이번 도전의 팀 철학','Locked for this run'):t('41경기 후 강화 또는 전환','Evolve or switch after game 41')):
    s.phase==='tower'?t('다음 도전에서 선택할 수 있습니다.','Available on your next run.'):lesson?t('지난 타워 복기 · 5경기 후 후보 3+1','Tower film · 3+1 styles after game 5'):t('5경기를 치르면 이 중 세 가지가 제시됩니다.','Three of these styles will be offered after game 5.');
  const evolve=current?.id===id && draft.length;
  const locked=branchOf(s.identity);
  const choices=evolve||locked?pathPreview(s,id):[];
  const selectedPath=choices.find(v=>v.b.key===(locked?.key??key))??choices[0];
  const path=selectedPath?.b;
  const labels={pts:t('득점','PTS'),fgm:t('야투 성공','FGM'),threeMade:t('3점 성공','3PM'),reb:t('리바운드','REB'),ast:t('도움','AST'),stl:t('스틸','STL')};
  const paths=path?'<section class="pathChoice">'+(evolve?choices.map(({b},i)=>btn('identityDesk',(i===0&&choices[0].lead?t('추천 ','Best '):'')+localized(b,t),'',`data-id="${id}/${b.key}" aria-pressed="${b===path}"`)).join(''):'<strong>'+localized(path,t)+'</strong>')+
    '<p>'+localized(path,t,'plan')+'</p><small>'+(selectedPath.lead?
      h(localize(selectedPath.lead.name))+' · '+t('특기 ','Skill ')+Math.round(selectedPath.rating)+
      (selectedPath.avg==null?'':' · '+labels[path.metric]+' '+selectedPath.avg.toFixed(1)+t('/경기','/G')):
      t('현재 로테이션에 필요한 인원 부족','Missing rotation players'))+'</small></section>':'';
  return '<section class="styleDesk"><p>'+intro+'</p><div'+(extra?' class="legacyDraft"':'')+'>'+ids.map(key=>{
    const item=byId(key),fit=fits[key];
    const bonus=extra && key===draft.at(-1);
    return btn('viewStyle','<i>'+(bonus?'+':badges[key])+'</i>'+localized(item,t)+'<b>'+(draft.length&&fit===best?'★ ':'')+fit+'%</b><meter min="0" max="100" value="'+fit+'"></meter>',bonus?'legacyChoice':'',`data-id="${key}" aria-pressed="${key===id}"`);
  }).join('')+'</div><small>'+(draft.length?t('★ 현재 선수단·전술 최고 적합도','★ Best roster & tactics fit'):t('선수단·전술 적합도 · 승률과 별도','Fit measures roster and tactics'))+'</small>'+
    '<h3>'+(draft.length?t('미리보기 · ','Preview · '):'')+localized(x,t)+(evolve?' Ⅰ → Ⅱ':'')+'</h3><p>'+localized(x,t,'fit')+'</p><p class="perk">+ '+localized(x,t,'benefit')+'</p><p class="cost">− '+localized(x,t,'cost')+'</p>'+
    paths+planCard(s,id,draft.length,ctx)+
    (!draft.length&&current?identityEvidence(s,t):'')+
    (draft.length?btn('chooseIdentity',localized(path??x,t)+' · '+(evolve?t('강화 확정','Upgrade'):current?t('전환 확정','Switch'):t('선택 확정','Confirm')),'primary','data-id="'+id+'"'+(path?' data-branch="'+path.key+'"':'')):'')+'</section>';
}
export function scoutDesk(s,{rosterText:t,btn,localize,h,tacticLabels}){
  if(s.scoutedGame!==s.history.length)return (s.alternate?'<b>'+t('분석하면 지금 상대가 확정됩니다.','Scouting locks the current matchup.')+'</b>':'')+'<p>'+t('상대 선발의 강점과 약점, 예상 첫 전술과 대응책을 확인합니다. 이번 경기 전까지 다시 볼 수 있습니다.','See starter strengths, weaknesses and counters to the projected opening schemes. Reopen until tipoff.')+'</p>'+
    btn('payScout',t('분석 ◆','Scout ◆')+scoutCost(s)+t(' · 보유 ',' · Balance ')+(s.stamps??0),'primary',s.stamps>=scoutCost(s)?'':'disabled');
  const {plan,attack,defense,best,weak}=scouting(s);
  const names={threePoint:t('3점','Threes'),postScoring:t('포스트','Post'),driving:t('돌파','Drives'),passing:t('패스','Passing'),perimeterDefense:t('외곽 수비','Perimeter D'),interiorDefense:t('골밑 수비','Interior D')};
  const label=key=>h(localize(tacticLabels[key]??key));
  const style=plan.rivalStyle && rivalReport(plan.rivalStyle,t,s);
  const fallback=style && (s.floor>=10 || s.towerDraw?.kind==='ambush')?secondPlan(plan.rivalStyle,s.opponent,s.opponentYear):null;
  const extra=fallback?'<p class="perk">'+t('전환 시 · ','On switch · ')+planName(fallback,t)+' → '+label(answerTo(fallback))+'</p>':'';
  const onBall=plan.rivalStyle==='press' || (style && plan.defense==='2-3 Zone');
  const current=onBall?s.tactics.offense:s.tactics.defense;
  const next=onBall?attack:defense;
  const loss=Math.min(s.familiarity??0,12);
  const action=style?(current===next?'<p class="perk">✓ '+label(next)+t(' 사용 중',' active')+'</p>':
    btn('towerCounter',t('기본 ','Set ')+(onBall?t('공격','offense'):t('수비','defense'))+' · '+label(next)+
      (loss?t(' · 숙련 −',' · Familiarity −')+loss:''),'primary')):'';
  return '<section class="styleDesk">'+(style?'<p><b>'+h(style.title)+'</b> · '+h(style.read)+'</p>':'')+'<p class="cost">'+t('강점 · ','Strength · ')+names[best.key]+t(' 평균 ',' avg ')+best.rating+' · '+h(localize(best.player.name))+'</p><p class="perk">'+t('약점 · ','Weak spot · ')+names[weak.key]+t(' 평균 ',' avg ')+weak.rating+'</p><small>'+t('선발 5인 평균 · 6개 영역 비교','Starting five averages · six categories')+'</small><h3>'+t('예상 전술 → 대응','Projected → Counter')+'</h3><p>'+label(plan.offense)+' → '+label(defense)+'</p><p>'+label(plan.defense)+' → '+label(attack)+'</p>'+extra+'<small>'+t('우리 전술에 따라 상대도 변경할 수 있습니다.','The opponent can adjust to your setup.')+'</small>'+action+btn('scoutTactics',t('전술 설정','Set tactics'),style?'':'primary')+'</section>';
}
export function routeDesk(s,{h,btn,teamLabel,seasonLabel,localize,rosterText:t}){
  const style=branchOf(s.identity)??byId(s.identity?.id);
  const owned=new Set(s.roster.map(p=>p.identityId));
  let first;
  const tile=({team,year},swap)=>{
    const pool=legendOdds(team,year);
    const score=p=>style?.keys?.length?specialty(style,p):p.ovr;
    const fresh=pool.filter(x=>!owned.has(x.player.identityId));
    const best=(fresh.length?fresh:pool).sort((a,b)=>score(b.player)-score(a.player))[0];
    const p=best.player;
    const pair=routePair(s,pool,first);
    if(!swap)first=pair;
    const idea=pair?'<aside><small>'+t('예상 ','Est. ')+t(...pair.target.read)+' '+Math.round(pair.resistance)+'</small><b>'+t(...pair.target.action)+'</b>'+
      h(localize(pair.a.name))+'<br>→ '+h(localize(pair.b.name))+'</aside>':'';
    const revenge=s.phase==='regular'&&team===rivalTeam(s);
    return '<article><small>'+(revenge?t('설욕 ◆1 · ','Revenge ◆1 · '):'')+h(seasonLabel(year))+'</small><b>'+h(localize(teamLabel(team)))+
      '</b><span>'+t('주력 8인 ','Top eight ')+rotationStrength({team,year}).toFixed(1)+'</span>'+idea+'<strong>'+
      h(localize(p.name))+'</strong><span>'+h(p.pos)+' · '+t('종합 ','OVR ')+p.ovr+'</span><small>'+
      (style?localized(style,t)+' '+Math.round(score(p))+' · ':'')+(best.probability*100).toFixed(1)+'%</small>'+
      btn(swap?'changeOpponent':'keepOpponent',swap?t('변경 확정','Switch'):t('유지','Keep'),swap?'primary':'')+'</article>';
  };
  return '<div class="routePair">'+tile({team:s.opponent,year:s.opponentYear},false)+tile(s.alternate,true)+
    '</div><p>'+t('상대 주력 8인 중 해당 수비 상위 3명 평균과 추천 조합입니다. 아래는 승리 시 일반 가챠 후보입니다. 패배하면 해당 구단 역대 선수 중 추첨합니다.','Duo suggestion vs. their best 3 defenders in that skill among the top 8. Odds after a win. A loss opens the franchise archive.')+
    '</p><small>'+t('변경은 한 번만 가능하며 경기 전 지시는 초기화됩니다. 상대 분석 시 대진이 확정됩니다.','Switch once. Switching clears your pregame instruction. Scouting locks the matchup.')+'</small>';
}
export function seasonRace(s,t){
  const order=ranking(s),rank=order.indexOf(s.team)+1;
  if(isRevenge(s))return t('지난 타워 설욕전 · 승리 시 ◆+1','Last tower rival · Win for ◆+1');
  if(s.games<5)return t('개막 · 첫 5경기로 팀 파악','Opening stretch · learn your roster');
  const series=franchiseSeries(s);
  if(series){
    const note=series.last.won?t('구단 맞대결','Franchise series'):t('설욕전 · 분석 ◆1','Revenge · Scout ◆1');
    return note+' · '+series.wins+'–'+series.losses;
  }
  const rivalry=s.history.filter(g=>g.opponent===s.opponent && g.opponentYear===s.opponentYear).at(-1);
  if(rivalry && s.games<60)return t('재대결 · 지난 경기 ','Rematch · Last score ')+rivalry.score.join('–');
  if(s.games<20)return t('팀 구축 · ','Build · ')+t('현재 '+rank+'위','#'+rank);
  if(s.games<41){
    const recent=s.history.slice(-5).filter(g=>g.won).length;
    return t('최근 5경기 '+recent+'승 · 재정비까지 '+(41-s.games)+'경기',recent+' wins in 5 · Review in '+(41-s.games));
  }
  if(s.games<65){
    const last=s.lastMatch;
    if(last && !s.history.at(-1)?.won){
      const shots=last.events.filter(e=>e.side===0&&e.shotType);
      if(shots.filter(e=>e.court?.closeOut).length>=8)return t('지난 경기 외곽 압박 · 컷인 고려','Last game · Hard closeouts · Try cuts');
      if(shots.filter(e=>e.court?.defense==='2-3 Zone'&&e.court.offense==='Post Up').length>=8)
        return t('지난 경기 골밑 밀집 · 외곽 고려','Last game · Packed paint · Try spacing');
    }
    const tired=s.roster.filter(p=>!p.injury&&p.fatigue>=45).length;
    return t('후반기 · 피로 누적 '+tired+'명 · 부상 '+s.roster.filter(p=>p.injury).length+'명','Stretch · '+tired+' tired · '+s.roster.filter(p=>p.injury).length+' injured');
  }
  const line=rank>10?10:rank>5?5:rank>1?1:2;
  const diff=Math.abs(s.table[order[line-1]].w-s.wins);
  if(order[line-1]===s.opponent)return t('직접 맞대결 · 상대 '+line+'위 · '+diff+'승 차','Head to head · #'+line+' · Gap '+diff+' W');
  return t('순위 경쟁 · '+line+'위와 '+(diff?diff+'승 차':'동률'),'Race · '+(diff?diff+' wins from #':'Tied with #')+line);
}

// Actual box scores, not estimates of points caused by a modifier.
export function identityEvidence(s,t){
  const report=identityUsage(s.lastMatch);
  if(!report)return '';
  const {id,active,total,value}=report;
  const unit=id==='press'?t('수비','Defense'):id==='towers'?t('공수','Both ends'):t('공격','Offense');
  const label={break:t('속공 득점','Break points'),towers:t('리바운드','REB'),arc:t('3점 성공','3PM'),motion:t('도움','AST'),press:t('상대 실책','Opp TO'),bench:t('벤치 득점','Bench points'),ace:t('에이스 득점','Ace points')}[id];
  const duo=freshDuo(s);
  return (duo?'<small>'+t('듀오 '+duo.count+'도움','Duo '+duo.count+' AST')+'</small>':'')+'<aside class="styleEvidence">'+t('지난 경기 · ','Last game · ')+localized(byId(id),t)+' · '+unit+' '+active+'/'+total+'<b>'+t('발동 중 ','While active · ')+label+' '+value+'</b></aside>';
}
export function identityLine(s,t,compact=false){
  const style=byId(s.identity?.id),m=s.lastMatch;
  const duo=freshDuo(s);
  const notice=duo?t('듀오 '+duo.count+'도움','Duo '+duo.count+' AST'):'';
  if(!style || !m?.box?.[0] || !m.starters?.[0])return notice;
  const usage=identityUsage(m);
  if(usage){
    const stat={break:t('속공 득점','Break PTS'),towers:t('리바운드','REB'),arc:t('3점 성공','3PM'),motion:t('도움','AST'),press:t('상대 실책','Opp TO'),bench:t('벤치 득점','Bench PTS'),ace:t('에이스 득점','Ace PTS')}[usage.id];
    return localized(branchOf(m.playedIdentity)??byId(usage.id),t)+(compact?'':t(' · 발동 ',' · Active ')+usage.active+t('회',''))+' · '+stat+' '+usage.value;
  }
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
  const path=branchOf(s.identity);
  const pathMetric={
    trail:metric.arc,swing:metric.arc,cut:metric.break,
    glass:()=>t('공격 리바운드 ','OREB ')+sum('oreb'),
    high:()=>t('빅맨 도움 ','Bigs AST ')+sum('ast',rows.filter(r=>m.sides[0].some(p=>p.id===r.id&&['PF','C'].includes(p.pos)))),
    contain:()=>t('상대 3점 ','Opp 3PA ')+sum('threeAtt',Object.values(m.box[1]))+t('회 시도',''),
    hub:()=>t('최다 도움 ','Top AST ')+Math.max(...rows.map(r=>r.ast)),
    gun:()=>t('벤치 3점 ','Bench 3PM ')+sum('threeMade',rows.filter(r=>!m.starters[0].includes(r.id)))
  };
  return (notice?notice+' · ':'')+localized(path??style,t)+' · '+(pathMetric[path?.key]??metric[style.id])();
}
export function styleScout(s,card,t){
  const style=byId(s.identity?.id);
  if(!style || s.phase==='ended')return '';
  const path=branchOf(s.identity);
  const role=path&&branchEligible(path,card)&&(style.id!=='towers'||['PF','C'].includes(card.pos))?path:style;
  const score=p=>role===path?specialty(path,p):style.keys.reduce((n,k)=>n+(p.attributes?.[k]??p.ovr),0)/style.keys.length;
  const rivals=s.roster.filter(p=>p.pos===card.pos);
  const grade=Math.round(score(card));
  const best=rivals.length?Math.round(Math.max(...rivals.map(score))):null;
  return '<span class="fitTag">'+localized(role,t)+t(' 특기 평균 ',' skill avg ')+grade+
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
