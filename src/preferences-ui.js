import {choices,pref} from './preferences.js';
import './preferences.css';

const labels={
  intro:[['오프닝','Opening'],['최초만','Once'],['항상','Always'],['생략','Skip']],
  reveal:[['캡슐 연출','Capsule'],['전체','Full'],['짧게','Short'],['즉시','Instant']],
  density:[['메뉴 크기','Menu size'],['기본','Default'],['작게','Small'],['크게','Large']],
  haptics:[['진동','Haptics'],['켜기','On'],['끄기','Off']],
  duck:[['경기 중 음악 줄이기','Lower music in games'],['켜기','On'],['끄기','Off']],
  confirmSkip:[['결과 보기 확인','Confirm sim'],['끄기','Off'],['켜기','On']],
  instantReplay:[['리플레이','Replay'],['끄기','Off'],['결정적 득점','Big baskets']],
  watch:[['관전','Watch'],['빠르게','Fast'],['하이라이트','Highlights'],['클러치','Clutch']],
  stop:[['자동 정지','Pause'],['접전','Clutch'],['위기 포함','Risks too'],['끄기','Off']],
  speed:[['배속','Speed'],['1×','1×'],['1.5×','1.5×'],['2×','2×'],['3×','3×']],
  camera:[['카메라','Camera'],['중계','TV'],['확대','Zoom'],['전체','Wide']],
  controls:[['경기 조작','Controls'],['집중','Focus'],['상세','Full']],
  names:[['선수명','Names'],['주요','Key'],['모두','All'],['숨김','Hide']],
  routes:[['동선','Paths'],['지시 시','Calls'],['항상','Always'],['숨김','Hide']],
  highlights:[['강조 효과','Effects'],['전체','Full'],['짧게','Short'],['끄기','Off']]
};
export function preferencesView({tab,mode,language,files,build,volume,btn,t,profile}){
  const tabs=['quick','match','sound','game'].map((key,i)=>btn('settingsTab',
    t(...[['일반','General'],['중계','Match'],['소리','Sound'],['게임','Game']][i]),'',
    'data-tab="'+key+'" aria-pressed="'+(tab===key)+'"')).join('');
  const group=key=>{
    const [title,...items]=labels[key];
    return '<div class="settingRow" role="group" aria-label="'+t(...title)+'"><b>'+t(...title)+'</b><div>'+
      choices[key].map((value,i)=>'<label><input type="radio" name="pref-'+key+'" data-pref="'+key+'" data-mode="'+mode+'" value="'+i+'" '+(pref(key,mode)===value?'checked':'')+'><span>'+t(...items[i])+'</span></label>').join('')+'</div></div>';
  };
  const quick='<div class="quickGrid"><div>'+language+
    volume('effects',t('효과음','Effects'))+volume('music',t('음악','Music'))+
    '</div><div><h3>'+t('세이브 파일','Save files')+'</h3>'+files+
    btn('importPicker',t('세이브 가져오기','Import save'))+'<input type="file" accept=".json,application/json" id="importFile" hidden>'+
    '<small class="buildStamp"><span>'+profile+'</span><span>'+build+'</span></small></div></div>';
  const game=['intro','reveal','density','confirmSkip',...('vibrate' in navigator && navigator.maxTouchPoints>0?['haptics']:[])].map(group).join('')+
    '<div class="settingsTools">'+btn('updateFromSettings',t('최신 버전 확인','Check for updates'))+
    btn('resetOptions',t('설정 초기화','Reset options'))+'</div>'+
    '<small>'+t('새 게임은 모드 선택에서 시작합니다. 기존 기록을 먼저 내보낼 수 있습니다.','Start over from mode selection. Export your save first to keep it.')+'</small>';
  const note=pref('stop',mode)==='risk'?t('접전 외에도 5반칙·선수 이탈·8점 연속 실점 때 멈춥니다.','Also pause for five fouls, player exits and opposing runs of 8+.'):
    pref('stop',mode)==='clutch'?t('4쿼터·연장 마지막 1분, 3점 차 이내에 한 번 멈춥니다.','Pause once within three points in the final minute of Q4 or overtime.'):'';
  const wide=t('전체 코트에서는 이름을 숨깁니다.','Wide view hides names.');
  const match='<div class="settingsTabs clubs">'+['career','legendary'].map((key,i)=>btn('settingsTab',
    i?t('레전더리','Legendary'):t('커리어','Career'),'','data-tab="match" data-mode="'+key+'" aria-pressed="'+(mode===key)+'"')).join('')+'</div>'+
    ['controls','watch','speed','stop','camera','names','routes','highlights','instantReplay'].map(group).join('')+
    '<small class="prefNote" aria-live="polite">'+note+'</small><small class="prefWide" '+(pref('camera',mode)==='wide'?'':'hidden')+'>'+wide+'</small>';
  const sound=volume('master',t('전체','Master'))+volume('crowd',t('관중','Crowd'))+volume('court',t('코트','Court'))+
    volume('machine',t('가챠 머신','Capsule machine'))+group('duck')+
    '<small>'+t('일반 탭의 효과음이 관중·코트·가챠 소리의 기본 음량입니다.','General → Effects controls crowd, court and capsule volume together.')+'</small>';
  return '<section class="preferences optionDesk"><div class="settingsTabs">'+tabs+'</div>'+
    ({quick,match,game,sound}[tab]??quick)+'</section>';
}
