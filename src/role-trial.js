// A trial changes who plays a short shift and which shots the designated shooter
// seeks. Its observations are derived from the played match, even when skipped.
import {available} from './health.js';
import {positions} from './rules.js';

const eligible=p=>p && !p.temporary && available(p) && p.minutes!==0;
const invalid=()=>{throw Error('선수 역할을 확인하세요.');};

function pairing(roster,id,partnerId) {
  const player=roster.find(p=>p.id===id);
  const partner=partnerId ? roster.find(p=>p.id===partnerId) : null;
  if(!eligible(player) || partnerId && (!eligible(partner) || partner.id===id))invalid();
  return {id,identityId:player.identityId,name:player.name,partnerId:partner?.id??null,
    partnerIdentity:partner?.identityId??null,partnerName:partner?.name??null};
}

export function trialKeepOptions(s) {
  const byPartner=new Map();
  for(const game of [...(s.roleTrial?.games??[])].reverse()){
    if(!(game.pairSeconds>0) || !game.partnerId)continue;
    const p=s.roster.find(p=>p.id===game.partnerId || game.partnerIdentity && p.identityId===game.partnerIdentity);
    if(!p)continue;
    const option=byPartner.get(p.id)??{id:p.id,name:p.name,games:0,pairSeconds:0,pairAstThrees:0};
    option.games++;
    option.pairSeconds+=game.pairSeconds;
    option.pairAstThrees+=game.pairAstThrees??0;
    byPartner.set(p.id,option);
  }
  return [...byPartner.values()];
}

export function manageRoleTrial(s,{action,id,partnerId}) {
  if(s.mode!=='legendary' || s.match || !['regular','tower'].includes(s.phase) ||
     s.pending?.length || s.reward)invalid();
  if(action==='clearRotation' && s.roleRotation){ delete s.roleRotation;return; }
  const trial=s.roleTrial;
  if(action==='start' && !trial){
    s.roleTrial={...pairing(s.roster,id,partnerId),games:[]};
    return;
  }
  if(!trial)invalid();
  if(action==='end'){delete s.roleTrial;return;}
  if(action==='pair' && trial.games.length<3){
    Object.assign(trial,pairing(s.roster,trial.id,partnerId));
    return;
  }
  if(action==='keep' && trial.games.length===3){
    if(!s.roster.some(p=>p.id===trial.id))invalid();
    const options=trialKeepOptions(s);
    const chosen=partnerId===undefined ? (trial.games.at(-1).partnerId ? options[0]?.id : null) : partnerId;
    if(chosen && !options.some(p=>p.id===chosen))invalid();
    const partner=s.roster.find(p=>p.id===chosen);
    s.roleRotation={id:trial.id,identityId:trial.identityId,name:trial.name,partnerId:partner?.id??null,
      partnerIdentity:partner?.identityId??null,partnerName:partner?.name??null};
    delete s.roleTrial;
    return;
  }
  invalid();
}

export function reconcileRoleTrial(s) {
  for(const key of ['roleRotation','roleTrial']){
    const entry=s[key];
    if(!entry)continue;
    const current=s.roster.find(p=>p.id===entry.id || entry.identityId && p.identityId===entry.identityId);
    if(!current){delete s[key];continue;}
    entry.id=current.id;entry.name=current.name;
    if(entry.partnerId){
      const partner=s.roster.find(p=>p.id===entry.partnerId || entry.partnerIdentity && p.identityId===entry.partnerIdentity);
      entry.partnerId=partner?.id??null;entry.partnerIdentity=partner?.identityId??null;entry.partnerName=partner?.name??null;
    }
  }
}

export function startRoleGame(s,m) {
  if(s.mode!=='legendary')return;
  reconcileRoleTrial(s);
  const trial=s.roleTrial?.games.length<3?s.roleTrial:null;
  const plan=trial??s.roleRotation;
  if(!plan || !eligible(m.sides[0].find(p=>p.id===plan.id)))return;
  const partner=m.sides[0].find(p=>p.id===plan.partnerId);
  m.roleShift={id:plan.id,partnerId:eligible(partner)?partner.id:null,trial:!!trial};
}

const inWindow=m=>m.quarter<=4 && m.clock<=360 && m.clock>180;

export function applyTrialShift(m,selected,pool) {
  if(!m.roleShift || !inWindow(m))return;
  const {id,partnerId}=m.roleShift;
  const player=pool.find(p=>p.id===id && eligible(p));
  if(!player)return;
  const partner=pool.find(p=>p.id===partnerId && eligible(p));
  for(const entry of [player,partner]){
    if(!entry || selected.some(p=>p.id===entry.id))continue;
    // Preserve an already selected partner. Replace the nearest position, using
    // the more tired player as the tiebreaker for adjacent slots.
    let replace=-1;
    let best=Infinity;
    for(let i=0;i<selected.length;i++){
      const other=selected[i];
      if(other.id===id || other.id===partnerId)continue;
      const distance=entry.secondaryPositions?.includes(positions[i]) ? 0.5 : Math.abs(positions.indexOf(entry.pos)-i);
      const cost=distance*1000-(other.fatigue??0);
      if(cost<best){replace=i;best=cost;}
    }
    if(replace>=0)selected[replace]=entry;
  }
}

export function trialShotPreference(m,side,id) {
  return side===0 && m.roleShift?.id===id && inWindow(m) ? .12 : 0;
}

export function recordTrialShot(m,event) {
  const shift=m.roleShift;
  if(!shift?.trial || event.side!==0 || event.playerId!==shift.id || !event.shotType)return;
  if(event.type==='free' && !event.court.andOne)return;
  const firstShot=!shift.attempted;
  const firstThree=!shift.attemptedThree && event.shotType==='threePoint';
  shift.attempted=true;
  if(firstThree)shift.attemptedThree=true;
  if(firstShot || firstThree){
    event.highlights??=[];
    event.highlights.push({kind:firstThree?'trialThree':'trialShot',side:0,playerId:event.playerId,name:event.name});
  }
}

export function finishRoleGame(s,m) {
  const trial=s.roleTrial, shift=m.roleShift;
  if(!shift?.trial || trial?.id!==shift.id || trial.games.length>=3)return;
  const row=m.box[0][shift.id];
  if(!row?.seconds)return;
  let pairSeconds=0,assistedThrees=0,pairAstThrees=0;
  for(const event of m.events){
    const on=event.court.active[0];
    if(shift.partnerId && on.includes(shift.id) && on.includes(shift.partnerId))
      pairSeconds+=event.court.elapsed;
    if(event.side===0 && event.playerId===shift.id && event.shotType==='threePoint' &&
        (event.type==='make' || event.court.andOne) && event.assistId){
      assistedThrees++;
      if(event.assistId===shift.partnerId)pairAstThrees++;
    }
  }
  const result={opponent:m.opponent,playerName:trial.name,
    partnerId:shift.partnerId,partnerIdentity:shift.partnerId?trial.partnerIdentity:null,partnerName:shift.partnerId?trial.partnerName:null,
    seconds:row.seconds,pairSeconds,threeMade:row.threeMade,threeAtt:row.threeAtt,
    assistedThrees,pairAstThrees,pts:row.pts};
  trial.games.push(result);
  m.roleTrialResult=result;
}
