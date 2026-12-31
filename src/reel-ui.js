import {storyPlays} from './team-story.js';
import {attrNames} from './ko.js';
import {planName} from './dynasty.js';
import {callReport,callSource,boostLabel} from './call-report.js';
import {finishingMove} from './showcase.js';
import {tacticLabels} from './ko.js';
import {arena,portrait} from './art.js';
import {localize,getLanguage} from './i18n.js';
import {highlightLabel,progressAt,moment} from './watch-playback.js';
import {broadcastSoundCues} from './broadcast-sound.js';
import {buildReel,replayClip,calledPlays} from './broadcast-reel.js';
import './reel.css';

const text=(ko,en)=>getLanguage()==='en'?en:ko;
const names={
  horn:['버저와 동시에','At the horn'],lead:['리드 탈환','Takes the lead'],tie:['동점','All square'],
  plan:['작전 득점','Set play scores'],stop:['수비 성공','Defensive stop'],
  break:['스틸 후 득점','Steal to score'],second:['재공격 득점','Second chance'],putback:['리바운드 후 직접 득점','Own board → score'],
  hot:['득점 폭발','On fire'],block:['블록','Blocked'],steal:['스틸','Steal'],dunk:['슬램 덩크','Slam dunk']
};
function headline(beat){
  if(beat.record)return highlightLabel(beat.record,getLanguage());
  if(beat.kind==='run')return text(beat.run+'점 연속',beat.run+'–0 RUN');
  return text(...names[beat.kind]);
}
const find=(m,side,id)=>m.sides?.[side]?.find(p=>p.id===id);
export function paintBeat(root,clip,progress,colors){
  const beat=clip.story,bar=root.querySelector('.onAir');
  if(!bar)return;
  if(!beat || progress<1){bar.hidden=true;return;}
  if(bar.dataset.index===String(clip.index) && !bar.hidden)return;
  const p=find(clip.court,beat.side,beat.id);
  bar.hidden=false;
  bar.classList.toggle('respond',!!clip.responseWindow);
  bar.dataset.index=clip.index;
  bar.style.setProperty('--ink-team',colors[beat.side]);
  portrait(bar.querySelector('canvas'),p?.identityId??beat.id,colors[beat.side]);
  bar.querySelector('button').hidden=!clip.responseWindow;
  bar.querySelector('strong').textContent=clip.responseWindow?text('상대 '+beat.run+'점 연속','Rival '+beat.run+'–0 run'):headline(beat);
  const extra=beat.total && beat.side===clip.event.side?text(' · '+beat.total+'득점',' · '+beat.total+' PTS'):'';
  bar.querySelector('span').textContent=localize(p?.name??'')+extra;
}

export function openReel(match,{switches=null,court={},floor=0,modal,h,periodLabel,clockLabel,colors,emit,quiet,reduced,teamLabel}){
  const events=match.events;
  const highlights=switches?[]:buildReel(events,match.forfeitSide!=null);
  const calls=switches?[]:calledPlays(events);
  const stories=switches?[]:storyPlays(match);
  const cuts={best:highlights,calls,team:stories};
  const tabs=Object.keys(cuts).filter(k=>cuts[k].length);
  let reel=switches?.plays??cuts[tabs[0]]??[];
  if(!reel.length)return false;
  const title=switches?planName(switches.plan,text):text('경기 하이라이트','Game highlights');
  // Keep completed reviews visible while the coach compares calls. This is
  // local to the open film room and never reveals an unviewed outcome.
  const reviewed=new Set();
  const rows=()=>reel.map(({index,beat,details,category,tactic},n)=>{
    if(switches){
      const {start,response,defense,points}=reel[n];
      const e=events[start];
      const label=response?text('대응','Counter'):planName(switches.plan,text);
      const result=points?text(points+'실점',points+' PTS'):text('저지','Stop');
      return '<button type="button" data-seek="'+n+'"><small>'+periodLabel(e.quarter)+' '+clockLabel(e.clock)+'</small><span>'+h(label)+'<small>'+h(localize(tacticLabels[defense]??defense))+'</small></span><b>'+result+'</b></button>';
    }
    if(reel===stories){
      const e=events[index],row=stories[n];
      const name=id=>localize(find(match,0,id)?.name??'');
      const tag=row.passer?text('호흡','Duo'):row.from!=null?text('성장','Growth'):text('영입','Debut');
      const label=row.passer?name(row.passer)+' → '+name(row.id):name(row.id);
      const note=row.passer?text('도움 ','AST ')+row.count:localize(attrNames[row.key])+(row.from!=null?' '+row.from+' → '+row.to:'');
      const action=localize(tacticLabels[e.court[e.side?'defense':'offense']]??'');
      return '<button type="button" data-seek="'+n+'"><small>'+periodLabel(e.quarter)+' '+clockLabel(e.clock)+'</small><span>'+tag+' · '+h(label)+'<small>'+h(note+' · '+action)+'</small></span><b>▶</b></button>';
    }
    if(tactic){
      const e=events[index];
      const side=e.side===0?text('공격','Offense'):text('수비','Defense');
      const label=side+' · '+callSource(e,text)+' · '+localize(tacticLabels[tactic]??tactic);
      return '<button type="button" data-seek="'+n+'"><small>'+periodLabel(e.quarter)+' '+clockLabel(e.clock)+'</small><span>'+h(label)+'<small></small></span><b>▶</b></button>';
    }
    const e=events[index],hero=category==="winner"?{id:e.playerId,side:e.side}:beat??details[0];
    const player=find(match,hero.side,hero.id??hero.playerId);
    const move=player?.id===e.playerId && e.type==='make'?finishingMove(player,e.shotType):'';
    const special={hammerUp:text('골밑 마무리','Inside finish'),pull:text('풀업','Pull-up'),floater:text('플로터','Floater'),wind:text('한 손 덩크','One-hand dunk'),snap:text('퀵 릴리스','Quick release'),hook:text('훅슛','Hook shot'),hammer:text('파워 덩크','Power dunk'),fade:text('페이드어웨이','Fadeaway'),scoop:text('스쿱 레이업','Scoop layup')};
    const label=category==="winner"?text("결승 득점","Game winner"):beat?headline(beat):special[move]??highlightLabel(hero,getLanguage());
    return '<button type="button" data-seek="'+n+'"><small>'+periodLabel(e.quarter)+' '+clockLabel(e.clock)+'</small><span>'+h(label)+' · '+h(localize(player?.name??e.name))+'</span><b>'+e.score.join('–')+'</b></button>';
  });
  const labels={best:text('주요 장면','Highlights'),calls:text('내 작전','My calls')+' · '+calls.length,team:text('성장·호흡','Team plays')};
  const filters=tabs.length>1?'<div class="filmFilter">'+tabs.map(k=>'<button data-cut="'+k+'" aria-pressed="'+(cuts[k]===reel)+'">'+labels[k]+'</button>').join('')+'</div>':'';
  modal(title,'<section class="film"><h2>'+title+'</h2><div class="filmScreen"><div class="filmScore"><b></b><span></span><b></b></div>'+
    '<canvas class="filmCourt" role="img" aria-label="'+title+'"></canvas><div class="filmBar"><i></i></div>'+
    '<div class="filmTools"><button data-prev aria-label="'+text('이전 장면','Previous play')+'">◀</button><button data-toggle></button><button data-rate>1×</button><button data-next aria-label="'+text('다음 장면','Next play')+'">▶</button></div></div>'+
    '<div class="filmIndex">'+filters+'<div class="shotList">'+rows().join('')+'</div></div></section>');
  const root=document.querySelector('#dialogbody .film'),canvas=root.querySelector('canvas');
  const list=root.querySelector('.shotList'),toggle=root.querySelector('[data-toggle]');
  const score=root.querySelector('.filmScore'),meter=root.querySelector('.filmBar i');
  const teams=[match.team,match.opponent].map(t=>localize(teamLabel(t)));
  const dialog=root.closest('dialog');
  let position=0,index,clip,view,elapsed,stamp,paused=false,ended=false,rate=1,frame,camera;
  const update=()=>{toggle.textContent=ended?text('다시 보기','Replay'):paused?text('재생','Play'):text('일시정지','Pause');};
  function load(i){
    index=i;elapsed=0;stamp=null;
    clip=replayClip(events,i);
    clip.sounds=broadcastSoundCues(clip,events[i-1]);
    view={...match,last:clip.event,events:events.slice(Math.max(0,i-1),i+1)};
  }
  function select(n){
    position=n;camera={};paused=ended=false;
    quiet();load(reel[n].start);update();
    for(const row of list.children)row.setAttribute('aria-current',String(Number(row.dataset.seek)===n));
    const row=list.children[n];
    list.scrollTop=row.offsetTop-list.clientHeight/2+row.offsetHeight/2;
    schedule();
  }
  function showReceipt(n){
    const e=events[calls[n].index];
    const row=list.children[n];
    const {path,result}=callReport(e,match.sides,text);
    row.querySelector('span small').textContent=[path,result].filter(Boolean).join(' → ')+' · '+boostLabel(e,text);
    row.querySelector('b').textContent=e.score.join('–');
    reviewed.add(n);
  }
  function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);}
  function draw(time){
    if(!root.isConnected || !dialog.open)return;
    if(!paused && stamp!=null)elapsed+=Math.min(100,time-stamp)*rate;
    stamp=time;
    const p=progressAt(clip,Math.min(elapsed,clip.duration));
    const shown=moment(clip,p);
    if(!paused)emit(clip,p);
    arena(canvas,view,p,{...court,floor,time,camera,colors,replay:true,reducedMotion:reduced});
    const shot=reel[position],count=shot.index-shot.start+1;
    meter.style.width=100*(index-shot.start+Math.min(1,elapsed/clip.duration))/count+'%';
    score.firstElementChild.textContent=teams[0]+' '+shown.score[0];
    score.lastElementChild.textContent=shown.score[1]+' '+teams[1];
    score.children[1].textContent=periodLabel(shown.quarter)+' '+clockLabel(shown.clock);
    if(reel===calls && elapsed>=clip.duration && !reviewed.has(position)){
      const row=list.children[position];
      const visible=row.offsetTop+row.offsetHeight>list.scrollTop && row.offsetTop<list.scrollTop+list.clientHeight;
      showReceipt(position);
      if(visible && row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight){
        list.scrollTop=row.offsetTop+row.offsetHeight-list.clientHeight;
      }
    }
    if(elapsed>=clip.duration && index<shot.index)load(index+1);
    else if(elapsed>=clip.duration+(shot.tactic?1800:950)){
      if(position+1<reel.length){select(position+1);return;}
      ended=paused=true;update();
    }
    if(!paused)schedule();
  }
  root.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-cut')){
      reel=cuts[b.dataset.cut];
      for(const tab of root.querySelectorAll('[data-cut]'))tab.setAttribute('aria-pressed',String(tab===b));
      list.innerHTML=rows().join('');
      if(reel===calls)reviewed.forEach(showReceipt);
      select(0);
    }
    if(b.hasAttribute('data-seek'))select(Number(b.dataset.seek));
    if(b.hasAttribute('data-prev'))select((position+reel.length-1)%reel.length);
    if(b.hasAttribute('data-next'))select((position+1)%reel.length);
    if(b.hasAttribute('data-rate')){rate=rate===1 ? .5 : 1;b.textContent=rate+'×';}
    if(b===toggle){
      if(ended){select(0);return;}
      paused=!paused;stamp=null;update();
      if(paused)quiet();
      schedule();
    }
  };
  function hide(){
    if(document.hidden){paused=true;quiet();update();}
  }
  const observer=new ResizeObserver(schedule);
  observer.observe(canvas);
  document.addEventListener('visibilitychange',hide);
  dialog.addEventListener('close',()=>{
    cancelAnimationFrame(frame);observer.disconnect();quiet();
    document.removeEventListener('visibilitychange',hide);
  },{once:true});
  select(0);
  return true;
}
