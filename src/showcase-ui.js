import {sprite,hash} from './art.js';
import {hallProgress} from './showcase.js';
import './showcase.css';

export function champions(s){
  return s.mode==='legendary'?s.reason==='clear':s.champion===s.team && s.phase==='offseason';
}

export function ceremony(s,t){
  if(!champions(s))return '';
  return '<button type="button" class="victoryShow" data-act="ceremony" aria-label="'+t('우승 세리머니 다시 보기','Replay trophy ceremony')+'"><canvas width="240" height="74" aria-hidden="true"></canvas></button>';
}

// A short, skippable pixel cutaway. The actual final five stay in club colours.
export function liftCup(canvas,s,color,reduced){
  const c=canvas.getContext('2d');
  const m=s.lastMatch;
  const ids=m?.active?.[0]?.length===5?m.active[0]:m?.starters?.[0];
  const team=ids?.map(id=>m.sides[0].find(p=>p.id===id)).filter(Boolean)??s.roster.slice(0,5);
  const ink='#101c34',gold='#ffb633',shine='#fff5ad';
  const block=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(Math.round(x),Math.round(y),w,h);};
  const start=performance.now();
  const confetti=Array.from({length:60},(_,i)=>hash('cup'+i)%240);
  function frame(now){
    if(!canvas.isConnected)return;
    const t=reduced?1:Math.min(1,(now-start)/3200);
    const lift=Math.min(1,t*3);
    block(0,0,240,74,ink);
    for(const x of [18,218]){
      for(let i=0;i<12;i++)block(x+(x<120?1:-1)*i*5-i,4*i,7+i*2,4,'#203452');
      block(x-3,0,12,3,shine);
    }
    for(let i=0;i<120;i++){
      const x=i*41%240,y=30+i*37%22;
      block(x,y,3,3,['#775475','#346580','#975e52','#dca664'][i%4]);
    }
    block(0,52,240,22,'#254358');
    for(let i=0;i<4;i++)block(0,52+i*6,240,1,'#45617c');
    block(40,61,160,13,ink);block(40,61,160,2,gold);
    block(96,56,48,12,'#8c433b');block(96,56,48,2,shine);
    team.forEach((p,i)=>{
      const x=[120,89,151,60,180][i];
      const hop=t===1||!i?0:Math.max(0,Math.sin(t*22+i))*4;
      sprite(c,x,(i?60:55)-hop,p.identityId,color,0,i?1.18:1.23,'celebrate',x>120?-1:1,p.year);
    });
    // Cup handles, stepped bowl, stem and plinth.
    const y=Math.round(15-12*lift);
    for(const x of [111,127])block(x,y+17,3,Math.max(2,27-y-17),'#f7be83');
    for(const x of [105,127]){
      block(x,y+2,8,7,gold);block(x+2,y+4,4,3,ink);
    }
    for(let i=0;i<6;i++){
      const inset=Math.floor(i*i/6);
      block(111+inset,y+i*2,18-inset*2,2,'#c76a1f');
      block(111+inset,y+i*2,14-inset,2,gold);
      block(114+inset,y+i*2,2,2,shine);
    }
    block(110,y,20,2,shine);block(118,y+12,4,4,gold);
    block(114,y+16,12,2,'#ffdc70');block(112,y+18,16,2,'#683b30');
    for(let i=0;i<60;i++){
      const x=confetti[i],cy=(i*37+t*97)%74;
      if(x>46&&x<194&&cy>16&&cy<62)continue;
      block(x+Math.sin(i+t*12)*3,cy,2,i%3+1,[gold,'#ff805a','#8be6d5',shine][i%4]);
    }
    if(t<1)requestAnimationFrame(frame);
  }
  frame(start);
}

export function clubHall(s,{h,rosterText:t,localize}){
  if(s.mode!=='career')return '';
  const names=[...(s.hallOfFame??[])].reverse();
  const tiles=names.map(p=>'<article><canvas data-person="'+h(p.id)+'" aria-hidden="true"></canvas><div><small>★ '+p.year+'</small><b>'+h(localize(p.name))+'</b>'+
    (p.careerLine?'<small>'+p.careerLine.games+t('경기 · ',' G · ')+p.careerLine.pts+t('득점',' PTS')+'</small>':'')+'</div></article>').join('');
  const progress=hallProgress(s).map(({p,ratio,games,count,key,limit})=>{
    const stat={pts:t('득점','PTS'),reb:t('리바운드','REB'),ast:t('도움','AST')}[key];
    return '<div class="hallRace"><b>'+h(localize(p.name))+'</b><small>'+games+'/160 '+t('경기','G')+' · '+stat+' '+count+'/'+limit+'</small><i style="--fill:'+Math.round(100*ratio)+'%"></i></div>';
  }).join('');
  return '<section class="clubHall"><h2>★ '+t('구단 명예의 전당','Club Hall of Fame')+' · '+names.length+'</h2>'+
    (tiles?'<div class="hallTiles">'+tiles+'</div>':'<p>'+t('첫 헌액자를 기다립니다.','Awaiting the first inductee.')+'</p>')+
    '<small>'+t('가상 선수 은퇴 시 구단 160경기 이상 · 4,200득점, 1,500도움, 1,900리바운드 중 하나 달성','At retirement, generated players need 160 club games and 4,200 points, 1,500 assists or 1,900 rebounds.')+'</small>'+progress+'</section>';
}
