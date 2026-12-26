import {runRule,freshDuo,isRevenge,rivalTeam} from './run-rules.js';
import {runGoals} from './tower-goals.js';
import {draftOptions,scouting,franchiseSeries,scoutCost} from './run-plan.js';
import {branchOf,specialty,branchEligible} from './identity-branches.js';
import {identities,identityFit,pathPreview} from './identity.js';
import {legendOdds} from './legend-rosters.js';
import {ranking,rotationStrength} from './league.js';
import './run.css';

const byId=id=>identities.find(x=>x.id===id);
const localized=(x,t,prefix='')=>prefix?t(x[prefix+'Ko'],x[prefix+'En']):t(x.ko,x.en);
const badges={break:'»',motion:'∞',arc:'Ⅲ',towers:'Ⅱ',press:'×',bench:'Ⅵ',ace:'★'};
export function runStrip(s,{rosterText:t,btn}){
  const draft=draftOptions(s),current=byId(s.identity?.id);
  const branch=branchOf(s.identity);
  const title=draft.length?(current?t('강화 또는 전환','Evolve or switch'):t('팀 철학 선택','Choose identity')):
    current?localized(branch??current,t)+' '+(s.identity.level===2?'Ⅱ':'Ⅰ')+' · '+identityFit(s,current.id)+'%':s.phase==='tower'?t('팀 철학 미선택','No team identity'):t('5경기 후 팀 철학 선택','Identity after game 5');
  const scout=s.scoutedGame===s.history.length;
  const rule=runRule(s),duo=freshDuo(s),revenge=isRevenge(s);
  const label=revenge?t('설욕전','Revenge'):duo?t('듀오','Duo')+' '+duo.count:
    s.phase==='tower'?t('듀오 ','Duos ')+(s.duos?.length??0):t('규칙 ◆2','Rule ◆2');
  return '<section class="runStrip'+(rule?' withRule':'')+'">'+btn('identityDesk',title,draft.length?'draftReady':'')+
    (rule?btn('runNotes',label,revenge||duo?'runNotice':'ruleIcon'):'')+
    btn('scoutDesk',scout?t('분석 보기','Report'):t('분석 ◆','Scout ◆')+scoutCost(s),'','')+'</section>';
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
export function identityDesk(s,{rosterText:t,btn,h,localize},selected){
  const draft=draftOptions(s), current=byId(s.identity?.id);
  const ids=draft.length?draft:current?[current.id]:identities.map(x=>x.id);
  const [picked,key]=(selected??'').split('/');
  const id=ids.includes(picked)?picked:ids[0], x=byId(id);
  const intro=draft.length?(current?t('마지막 선택 · 현재 철학 진화 또는 새 철학 Ⅰ','Final choice · Evolve or switch to level I'):
    t('이번 도전의 세 후보입니다. 41경기 후 한 번 더 선택합니다.','Choose one of three. Refine your style after game 41.')):
    current?(s.identity.decided?t('이번 도전의 팀 철학','Locked for this run'):t('41경기 후 강화 또는 전환','Evolve or switch after game 41')):
    s.phase==='tower'?t('다음 도전에서 선택할 수 있습니다.','Available on your next run.'):t('5경기를 치르면 이 중 세 가지가 제시됩니다.','Three of these styles will be offered after game 5.');
  const evolve=current?.id===id && draft.length;
  const locked=branchOf(s.identity);
  const choices=evolve||locked?pathPreview(s,id):[];
  const selectedPath=choices.find(v=>v.b.key===(locked?.key??key))??choices[0];
  const path=selectedPath?.b;
  const labels={pts:t('득점','PTS'),fgm:t('야투 성공','FGM'),threeMade:t('3점 성공','3PM'),reb:t('리바운드','REB'),ast:t('도움','AST'),stl:t('스틸','STL')};
  const paths=path?'<section class="pathChoice">'+(evolve?choices.map(({b},i)=>btn('identityDesk',(i===0&&choices[0].lead?'★ ':'')+localized(b,t),'',`data-id="${id}/${b.key}" aria-pressed="${b===path}"`)).join(''):'<strong>'+localized(path,t)+'</strong>')+
    '<p>'+localized(path,t,'plan')+'</p><small>'+(selectedPath.lead?
      h(localize(selectedPath.lead.name))+' · '+t('특기 ','Skill ')+Math.round(selectedPath.rating)+
      (selectedPath.avg==null?'':' · '+labels[path.metric]+' '+selectedPath.avg.toFixed(1)+t('/경기','/G')):
      t('현재 로테이션에 필요한 인원 부족','Missing rotation players'))+'</small></section>':'';
  return '<section class="styleDesk"><p>'+intro+'</p><div>'+ids.map(key=>{
    const item=byId(key),fit=identityFit(s,key);
    return btn('viewStyle','<i>'+badges[key]+'</i>'+localized(item,t)+'<b>'+fit+'%</b><meter min="0" max="100" value="'+fit+'"></meter>','',`data-id="${key}" aria-pressed="${key===id}"`);
  }).join('')+'</div><small>'+(evolve?t('★ 추천 기준 · 특기와 시즌 기록','★ Pick by skills and stats'):t('선수단·전술 적합도 · 코트 위 5인에 따라 변동','Roster & tactic fit · changes with the five on court'))+'</small>'+
    '<h3>'+localized(x,t)+(evolve?' Ⅰ → Ⅱ':'')+'</h3><p>'+localized(x,t,'fit')+'</p><p class="perk">+ '+localized(x,t,'benefit')+'</p><p class="cost">− '+localized(x,t,'cost')+'</p>'+
    paths+
    (draft.length?btn('chooseIdentity',localized(path??x,t)+' · '+(evolve?t('강화 확정','Upgrade'):current?t('전환 확정','Switch'):t('선택 확정','Confirm')),'primary','data-id="'+id+'"'+(path?' data-branch="'+path.key+'"':'')):'')+'</section>';
}
export function scoutDesk(s,{rosterText:t,btn,localize,h,tacticLabels}){
  if(s.scoutedGame!==s.history.length)return (s.alternate?'<b>'+t('분석하면 지금 상대가 확정됩니다.','Scouting locks the current matchup.')+'</b>':'')+'<p>'+t('상대 선발의 강점과 약점, 예상 첫 전술과 대응책을 확인합니다. 이번 경기 전까지 다시 볼 수 있습니다.','See starter strengths, weaknesses and counters to the projected opening schemes. Reopen until tipoff.')+'</p>'+
    btn('payScout',t('분석 ◆','Scout ◆')+scoutCost(s)+t(' · 보유 ',' · Balance ')+(s.stamps??0),'primary',s.stamps>=scoutCost(s)?'':'disabled');
  const {plan,attack,defense,best,weak}=scouting(s);
  const names={threePoint:t('3점','Threes'),postScoring:t('포스트','Post'),driving:t('돌파','Drives'),passing:t('패스','Passing'),perimeterDefense:t('외곽 수비','Perimeter D'),interiorDefense:t('골밑 수비','Interior D')};
  const label=key=>h(localize(tacticLabels[key]??key));
  return '<section class="styleDesk"><p class="cost">'+t('경계 · ','Watch · ')+names[best.key]+' '+best.rating+' · '+h(localize(best.player.name))+'</p><p class="perk">'+t('약점 · ','Weak spot · ')+names[weak.key]+' '+weak.rating+'</p><small>'+t('선발 5인 평균 · 6개 영역 비교','Starting five averages · six categories')+'</small><h3>'+t('예상 전술 → 대응','Projected → Counter')+'</h3><p>'+label(plan.offense)+' → '+label(defense)+'</p><p>'+label(plan.defense)+' → '+label(attack)+'</p><small>'+t('우리 전술에 따라 상대도 변경할 수 있습니다.','The opponent can adjust to your setup.')+'</small>'+btn('scoutTactics',t('전술 설정','Set tactics'),'primary')+'</section>';
}
export function routeDesk(s,{h,btn,teamLabel,seasonLabel,localize,rosterText:t}){
  const style=branchOf(s.identity)??byId(s.identity?.id);
  const owned=new Set(s.roster.map(p=>p.identityId));
  const tile=({team,year},swap)=>{
    const pool=legendOdds(team,year);
    const score=p=>style?.keys?.length?specialty(style,p):p.ovr;
    const fresh=pool.filter(x=>!owned.has(x.player.identityId));
    const best=(fresh.length?fresh:pool).sort((a,b)=>score(b.player)-score(a.player))[0];
    const p=best.player;
    const revenge=s.phase==='regular'&&team===rivalTeam(s);
    return '<article><small>'+(revenge?t('설욕 ◆1 · ','Revenge ◆1 · '):'')+h(seasonLabel(year))+'</small><b>'+h(localize(teamLabel(team)))+
      '</b><span>'+t('주력 8인 ','Top eight ')+rotationStrength({team,year}).toFixed(1)+'</span><strong>'+
      h(localize(p.name))+'</strong><span>'+h(p.pos)+' · '+t('종합 ','OVR ')+p.ovr+'</span><small>'+
      (style?localized(style,t)+' '+Math.round(score(p))+' · ':'')+(best.probability*100).toFixed(1)+'%</small>'+
      btn(swap?'changeOpponent':'keepOpponent',swap?t('변경 확정','Switch'):t('유지','Keep'),swap?'primary':'')+'</article>';
  };
  return '<div class="routePair">'+tile({team:s.opponent,year:s.opponentYear},false)+tile(s.alternate,true)+
    '</div><p>'+t('승리 시 일반 가챠 후보와 개별 확률입니다. 패배하면 해당 구단 역대 선수 중 추첨합니다.','Shown odds are for one recruit after a win. A loss opens the franchise archive.')+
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
export function identityLine(s,t){
  const style=byId(s.identity?.id),m=s.lastMatch;
  const duo=freshDuo(s);
  const notice=duo?t('듀오 '+duo.count+'도움','Duo '+duo.count+' AST'):'';
  if(!style || !m?.box?.[0] || !m.starters?.[0])return notice;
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
