import test from 'node:test';
import {attributes} from '../data/balance.js';
import {trainingBalance} from '../data/training-balance.js';
import assert from 'node:assert/strict';
import {command,createGame,previewTraining} from '../src/game.js';
import {assemble} from '../src/league.js';
import {random} from '../src/rules.js';
import {specialistDrills,trainingChance} from '../src/training.js';

function club(){
  const s=createGame('career','BOS',23);
  s.roster=structuredClone(assemble(s,s.team,s.season));
  return s;
}
function limitShootingTo(p,key){
  for(const other of specialistDrills.shooting)if(other!==key)p.attributes[other]=100;
}
test('Training forecasts every affected rating and workload without changing the save',()=>{
  const s=club(),original=structuredClone(s);
  for(const category of ['general','shooting','defense','tactics','recovery']){
    const options={category,team:true,intensity:'normal'};
    const expected=previewTraining(s,options);
    assert.deepEqual(s,original);
    const after=command(s,'train',options);
    assert.deepEqual(after.lastTraining.players.map(p=>p.id),expected.players.map(p=>p.id));
    assert.deepEqual(command(JSON.parse(JSON.stringify(original)),'train',options).lastTraining,after.lastTraining);
    if(category==='tactics' || category==='recovery')assert.deepEqual(after.lastTraining,expected);
    for(const row of after.lastTraining.players){
      const forecast=expected.players.find(p=>p.id===row.id);
      assert.equal(row.chance,forecast.chance);
      assert.deepEqual(row.before,forecast.before);
      if(row.outcome==='success' && !row.groupDraw)assert.deepEqual(row.after,forecast.after);
      if(row.outcome==='success' && row.groupDraw){
        const hit=new Set([...row.groupDraw.selectedKeys,...(row.groupDraw.additionalKeys??[])]);
        for(const [key,rating] of Object.entries(row.after.attributes)){
          assert.equal(rating,hit.has(key)?forecast.after.attributes[key]:row.before.attributes[key]);
        }
        assert.equal(row.after.fatigue,forecast.after.fatigue);
      }
      if(row.outcome==='failure')assert.deepEqual(row.after.attributes,row.before.attributes);
      const updated=after.roster.find(p=>p.id===row.id);
      assert.equal(row.after.ovr,updated.ovr);
      assert.equal(row.after.fatigue,updated.fatigue);
      for(const [key,value] of Object.entries(row.after.attributes))assert.equal(value,updated.attributes[key]);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(after)).lastTraining,after.lastTraining);
  }
});
test('Team training skips completed and injured players and recovery allows injury treatment',()=>{
  const s=club();
  s.roster[0].trainedAt=s.trainingDay;
  s.roster[1].injury=2;
  Object.assign(s.roster[1].health,{kind:'moderate',daysRemaining:11});
  s.roster[2].fatigue=80;
  const options={team:true};
  const forecast=previewTraining(s,options);
  assert.deepEqual(forecast.players.map(row=>row.id),s.roster.slice(3).filter(p=>trainingChance(p,"general")>0).map(p=>p.id));
  const recovery=command(s,'train',{...options,category:'recovery'}).lastTraining;
  assert.equal(recovery.players.length,s.roster.length-1);
  const injured=recovery.players.find(p=>p.id===s.roster[1].id);
  assert.equal(injured.before.injuryDays,11);
  assert.equal(injured.after.injuryDays,10);
  assert.equal(injured.after.injury,1);
  const fatigued=recovery.players.find(p=>p.id===s.roster[2].id);
  assert.equal(fatigued.after.fatigue,68);
});
test('High-load preview does not expose the medical roll but the actual report includes an incident',()=>{
  const s=club();
  const player=s.roster[0];
  player.fatigue=55;
  s.rng=0;
  while(true){
    const probe={rng:s.rng};
    if(random(probe)>=trainingChance(player,'physical','high') && random(probe)<.007)break;
    s.rng++;
  }
  const options={id:player.id,intensity:'high',category:'physical'};
  const preview=previewTraining(s,options);
  assert.equal(preview.players[0].after.injury,0);
  assert(preview.players[0].after.durability<preview.players[0].before.durability);
  const actual=command(s,'train',options);
  assert.equal(actual.lastTraining.players[0].outcome,'failure');
  assert(actual.lastTraining.players[0].after.injury>0);
  assert.equal(actual.lastTraining.players[0].after.injury,actual.roster[0].injury);
});

test('Failure spends the session and workload; a capped player spends nothing in a team session',()=>{
  const s=club(),[active,capped]=s.roster;
  capped.potential=capped.ovr;
  const options={category:'shooting',intensity:'normal',team:true};
  // For this fixed opening roster, choose a seed whose first attempt fails.
  s.rng=0xffff;
  while(random({rng:s.rng})<trainingChance(active,'shooting','normal'))s.rng++;
  const next=command(s,'train',options);
  const receipt=next.lastTraining.players.find(p=>p.id===active.id);
  assert.equal(receipt.outcome,'failure');
  assert(receipt.after.fatigue>receipt.before.fatigue);
  assert.deepEqual(receipt.after.attributes,receipt.before.attributes);
  assert.equal(next.roster[0].trainedAt,s.trainingDay);
  assert.equal(next.roster[0].growth,active.growth);
  assert.deepEqual(next.roster[0].specialization,active.specialization);
  assert.throws(()=>command(next,'train',{id:active.id}));
  assert.deepEqual(next.roster[1],capped);
  assert(!next.lastTraining.players.some(p=>p.id===capped.id));
  assert(next.lastTraining.players.some(p=>p.outcome==='success'));
  assert(command(next,'train',{category:'recovery',id:capped.id}).lastTraining.players.length===1);
});
test('Development odds decline with high ratings, little room, fatigue and intensity',()=>{
  const p=club().roster[0];
  const young={...p,ovr:75,potential:99,fatigue:0};
  const elite={...p,ovr:98,potential:99,fatigue:0};
  assert(trainingChance(young,'general')>trainingChance(elite,'general'));
  assert(trainingChance(elite,'general')>=.50 && trainingChance(elite,'general')<=.53);
  assert(trainingChance(young,'general','low')>trainingChance(young,'general','high'));
  assert(trainingChance({...young,fatigue:60},'general')<trainingChance(young,'general'));
});

test('Six distinct career drills draw within their own group and ignore legacy single-skill inputs',()=>{
  const s=club(),p=s.roster[0];
  assert.deepEqual(Object.keys(specialistDrills),['handling','shooting','playmaking','defense','rebounding','physical']);
  assert(specialistDrills.rebounding.includes('defensiveRebound'));
  assert(specialistDrills.handling.includes('ballHandling'));
  assert(!specialistDrills.shooting.includes('insideScoring'));
  for(const category of Object.keys(specialistDrills)){
    const opts={id:p.id,category};s.rng=1972;
    const group=command(s,'train',opts).lastTraining;
    assert.equal(group.focusKey,null);
    assert.deepEqual(group,command(s,'train',{...opts,focusKey:'threePoint'}).lastTraining);
    assert(group.players[0].groupDraw.selectedKeys.every(key=>specialistDrills[category].includes(key)));
  }
});

test('A high workload mechanics setback costs two target points, keeps ceilings and survives reload',()=>{
  const s=club(),p=s.roster[0];
  limitShootingTo(p,'threePoint');
  const opts={id:p.id,category:'shooting',intensity:'high'};
  const before=previewTraining(s,opts).players[0];
  assert.equal(before.criticalChance,.02);
  assert.equal(before.lossKey,null);
  s.rng=1932;
  const probe={rng:s.rng};random(probe);
  const next=command(s,'train',opts),row=next.lastTraining.players[0];
  assert.equal(next.rng,probe.rng,'the setback and affected skill use a single outcome roll');
  assert.equal(row.outcome,'criticalFailure');
  assert.equal(row.lossKey,'threePoint');
  assert.deepEqual(row.setback,{kind:'mechanics',amount:2});
  assert.deepEqual(row.before.caps,row.after.caps);
  assert.equal(row.before.potential,row.after.potential);
  assert.deepEqual(next.roster[0].attributes,{...p.attributes,threePoint:p.attributes.threePoint-2});
  assert(next.roster[0].fatigue>p.fatigue);
  assert.equal(next.roster[0].trainedAt,s.trainingDay);
  assert.throws(()=>command(next,'train',opts));
  const saved=JSON.parse(JSON.stringify(next));
  assert.deepEqual(saved.lastTraining,next.lastTraining);
  saved.trainingDay++;saved.rng=1972;
  const rehearse=command(saved,'train',{...opts,category:'physical'});
  assert.equal(rehearse.roster[0].attributes.threePoint,row.after.attributes.threePoint);
  for(const intensity of ['low','normal']){
    const attempt=command(s,'train',{...opts,intensity}).lastTraining.players[0];
    assert.equal(attempt.criticalChance,0);
    assert.equal(attempt.outcome,'failure');
    assert.deepEqual(attempt.before.attributes,attempt.after.attributes);
  }
  p.attributes.threePoint=1;
  const weak=command(s,'train',opts).lastTraining.players[0];
  assert.equal(weak.criticalChance,0);
  assert.equal(weak.after.attributes.threePoint,1);
});

test('A high ceiling and a low rating increase the size of a successful gain for that skill',()=>{
  const s=club(),p=s.roster[0];
  p.age=20;p.baseOvr=p.ovr=62;p.potential=99;
  p.baseAttributes={...p.attributes,threePoint:40,midrange:92};p.attributes={...p.baseAttributes};
  const opts={id:p.id,category:'shooting'};
  const preview=()=>previewTraining(s,opts).players[0];
  const elitePotential=preview();
  const gain=(row,key)=>row.after.attributes[key]-row.before.attributes[key];
  assert(gain(elitePotential,'threePoint')>=2*gain(elitePotential,'midrange'));
  p.potential=70;
  assert(gain(elitePotential,'threePoint')>=2*gain(preview(),'threePoint'));
});

test('Intense skill drills double uncapped growth while repeated workloads worsen both risks',()=>{
  let s=club();
  const p=s.roster[0];
  p.age=20;p.baseOvr=p.ovr=62;p.potential=99;
  p.baseAttributes={...p.attributes,threePoint:45};
  p.attributes={...p.baseAttributes};
  limitShootingTo(p,'threePoint');
  const options={id:p.id,category:'shooting'};
  const inspect=intensity=>previewTraining(s,{...options,intensity}).players[0];
  const normal=inspect('normal'),high=inspect('high');
  const gain=r=>r.after.specialization-r.before.specialization;
  assert(Math.abs(gain(high)-2*gain(normal))<1e-9);
  assert.equal(normal.after.fatigue,9);
  assert.equal(high.after.fatigue,17);
  assert.equal(high.criticalChance,.02);
  // Ordinary failures let us isolate changes in risk due to accumulating fatigue.
  for(let i=0;i<3;i++){
    s.rng=1770; // Opening roll .922 is an ordinary failure at all three loads.
    s=command(s,'train',{...options,intensity:'high'});
    assert.equal(s.lastTraining.players[0].outcome,'failure');
    s.trainingDay++;
  }
  const fatigued=inspect('high');
  assert.equal(fatigued.before.fatigue,51);
  assert(fatigued.chance<high.chance-.25);
  assert.equal(fatigued.criticalChance,.07);
  s.roster[0].fatigue=75;
  assert.equal(inspect('high').criticalChance,.10);
  s.roster[0].fatigue=76;
  assert.throws(()=>command(s,'train',{...options,intensity:'high'}));
  const trained=s.roster[0],cap=high.before.caps.threePoint;
  trained.fatigue=0;
  trained.attributes.threePoint=cap-1;
  trained.specialization={threePoint:cap-1-trained.baseAttributes.threePoint};
  assert.equal(inspect('high').after.attributes.threePoint,cap);
  assert.equal(inspect('normal').after.attributes.threePoint,cap);
});

test('Three high successes that award the same skill award one skill point once; misses and other drills preserve progress',()=>{
  let s=club();const p=s.roster[0];
  p.potential=99;p.baseOvr=p.ovr=60;p.age=36;
  p.baseAttributes={...p.attributes,threePoint:55,freeThrow:60};p.attributes={...p.baseAttributes};
  limitShootingTo(p,'threePoint');
  const opts={id:p.id,category:'shooting',intensity:'high'};
  function attempt(seed,extra){
    s.trainingDay++;s.roster[0].fatigue=0;s.rng=seed;
    s=command(s,'train',{...opts,...extra});
    return s.lastTraining.players[0];
  }
  assert.equal(attempt(1972).masteries.threePoint.after,1);
  assert.equal(attempt(1770).masteries.threePoint.after,1);
  assert.equal(attempt(1932).masteries.threePoint.after,1);
  assert.equal(attempt(1972,{category:'recovery'}).masteries,null);
  assert.equal(attempt(1972,{intensity:'normal'}).masteries,null);
  assert.equal(attempt(1972).masteries.threePoint.after,2);
  s=JSON.parse(JSON.stringify(s));s.roster[0].fatigue=0;s.trainingDay++;
  const forecast=previewTraining(s,opts).players[0];
  const control=structuredClone(s);control.roster[0].trainingMastery.threePoint=0;
  const ordinary=previewTraining(control,opts).players[0];
  assert.deepEqual(forecast.masteries.threePoint,{before:2,after:3,goal:3,earned:true,bonus:'skill'});
  assert.equal(forecast.after.attributes.threePoint,ordinary.after.attributes.threePoint+1);
  assert.equal(s.roster[0].trainingMastery.threePoint,2);
  assert.equal(attempt(1770).masteries.threePoint.earned,false);
  assert.deepEqual(attempt(1972).masteries.threePoint,forecast.masteries.threePoint);
  assert.deepEqual(attempt(1972).masteries.threePoint,{before:3,after:3,goal:3,earned:false,bonus:null});
  assert.equal(s.roster[0].trainingMastery.freeThrow,undefined);
  const nextVersion={...p,id:p.id+'-next',year:p.year+1};
  delete nextVersion.trainingMastery;
  s.pending=[nextVersion];
  const swapped=command(s,'sign',{action:'replace'});
  const retained=swapped.roster.find(r=>r.identityId===p.identityId);
  assert.deepEqual(retained.trainingMastery,{threePoint:3});
});

test('Mastery converts to fatigue relief at a skill ceiling and is tracked per team participant',()=>{
  const s=club(),p=s.roster[0];p.potential=99;
  limitShootingTo(p,'threePoint');
  const opts={id:p.id,category:'shooting',intensity:'high'};
  p.baseAttributes={...p.attributes};
  const cap=previewTraining(s,opts).players[0].before.caps.threePoint;
  p.attributes.threePoint=cap-1;p.specialization={threePoint:cap-1-p.baseAttributes.threePoint};p.trainingMastery={threePoint:2};
  const normal=structuredClone(s);normal.roster[0].trainingMastery.threePoint=0;
  s.rng=1972;normal.rng=s.rng;
  const actual=command(s,'train',opts).lastTraining.players[0];
  const control=command(normal,'train',opts).lastTraining.players[0];
  assert.equal(actual.after.attributes.threePoint,cap);
  assert.equal(actual.masteries.threePoint.bonus,'fatigue');
  assert.equal(actual.after.fatigue,control.after.fatigue-4);
  assert(actual.after.condition>control.after.condition);
  const team=previewTraining(s,{...opts,team:true});
  assert.equal(team.players[0].masteries.threePoint.earned,true);
  for(const row of team.players.slice(1)){
    for(const progress of Object.values(row.masteries)){assert.equal(progress.before,0);assert.equal(progress.earned,false);}
  }
  const next=command(s,'train',{...opts,team:true});
  assert.equal(next.roster[0].trainingMastery.threePoint,3);
  for(const row of next.lastTraining.players.slice(1))for(const [key,progress] of Object.entries(row.masteries))assert.equal(progress.after,Number(row.groupDraw.selectedKeys.includes(key)));
});

test('Every trainable stat has disjoint outcome probabilities across the full ratings scale',()=>{
  const s=club(),p=s.roster[0];
  p.baseOvr=p.ovr=60;p.potential=100;
  p.baseAttributes={...p.attributes,threePoint:100};
  p.attributes={...p.baseAttributes};
  limitShootingTo(p,'threePoint');
  const opts={id:p.id,category:'shooting'};
  const buckets=new Map();
  for(let seed=0;buckets.size<100;seed++){
    const roll=random({rng:seed})*100;
    if(roll%1>.4 && roll%1<.6)buckets.set(Math.floor(roll),seed);
  }
  const percentileSeeds=[...buckets.values()];
  for(const fatigue of [0,17,51,75]){
    p.fatigue=fatigue;
    let prevNormal=1,prevHigh=1;
    for(let rating=1;rating<=100;rating++){
      p.attributes.threePoint=rating;
      const chance=intensity=>trainingChance(p,opts.category,intensity,s);
      const normal=chance('normal'),high=chance('high');
      if(rating===100){
        assert.equal(high,0);assert.equal(normal,0);
        continue;
      }
      assert(normal>=.5 && normal<=.95 && high<=.5 && high>=.08);
      assert(chance('low')>=normal);
      assert(high<=prevHigh && normal<=prevNormal);
      prevHigh=high;prevNormal=normal;
      const row=previewTraining(s,{...opts,intensity:'high'}).players[0];
      const success=Math.round(100*row.chance),critical=Math.round(100*row.criticalChance);
      const fail=100-success-critical;
      assert(fail>0 && critical>=0);
      if(rating===65){
        const counts={success:0,failure:0,criticalFailure:0};
        for(const seed of percentileSeeds){
          const actual=command({...s,rng:seed},'train',{...opts,intensity:'high'}).lastTraining.players[0];
          counts[actual.outcome]++;
        }
        assert.deepEqual(counts,{success,failure:fail,criticalFailure:critical});
      }
    }
  }
});

test('Visible session points stay fixed across star levels and elite coaching, with separate prospect awards per skill',()=>{
  for(const stars of [1,2,3,4,5]){
    const s=club(),p=s.roster[0];
    p.stars=stars;p.age=20;p.potential=99;p.ovr=p.baseOvr=62;
    p.baseAttributes={...p.attributes,threePoint:40,midrange:83,freeThrow:74};
    const factor=1+[0,0,.02,.04,.07,.10][stars];
    p.attributes=Object.fromEntries(Object.entries(p.baseAttributes).map(([key,base])=>[key,key==='potential'?base:Math.min(100,Math.round(base*factor))]));
    s.staff=8;s.buildings.training=8;s.coachProfiles={offense:'prospect'};
    const opts={id:p.id,category:'shooting',intensity:'high'};
    const row=previewTraining(s,opts).players[0];
    assert(row.growthRule.bonusKeys.includes('threePoint'));
    assert(!row.growthRule.bonusKeys.includes('midrange'));
    for(const key of ['threePoint','midrange','freeThrow']){
      const expected=row.growthRule.bonusKeys.includes(key)?4:2;
      assert.equal(row.after.attributes[key]-row.before.attributes[key],expected);
    }
    limitShootingTo(p,'midrange');
    const light={...opts,intensity:'low'};
    for(let n=0;n<2;n++){
      s.trainingDay++;s.rng=1972;
      const trained=command(s,'train',light);s.roster=trained.roster;
    }
    assert.equal(s.roster[0].attributes.midrange,row.before.attributes.midrange+1);
  }
});
test('Prospect thresholds include 85 potential, 75 current rating and ten points of runway',()=>{
  const s=club(),p=s.roster[0];
  p.potential=85;p.baseOvr=p.ovr=75;p.attributes={...p.attributes,threePoint:75};p.baseAttributes={...p.attributes};
  limitShootingTo(p,'threePoint');
  const opts={id:p.id,category:'shooting'};
  const forecast=()=>previewTraining(s,opts).players[0];
  assert.deepEqual(forecast().growthRule,{base:1,prospectExtra:1,bonusKeys:['threePoint']});
  p.baseOvr=76;assert.deepEqual(forecast().growthRule.bonusKeys,[]);
  p.baseOvr=60;p.attributes.threePoint=76;assert.deepEqual(forecast().growthRule.bonusKeys,[]);
  p.attributes.threePoint=75;p.potential=84;assert.deepEqual(forecast().growthRule.bonusKeys,[]);
  p.potential=85;s.rng=1972;
  assert.equal(command(s,'train',opts).lastTraining.players[0].after.attributes.threePoint,77);
  const general=previewTraining(s,{id:p.id,category:'general'}).players[0];
  assert.deepEqual(general.growthRule.bonusKeys,['ovr']);
  assert.equal(general.after.growth-general.before.growth,2);
  assert(general.after.ovr-general.before.ovr<=2);
});

test('Every target in a group can draw each setback story from the one outcome roll',()=>{
  const s=club(),p=s.roster[0];
  const opts={id:p.id,category:'shooting',intensity:'high'};
  const keys=previewTraining(s,opts).players[0].groupDraw.eligibleKeys;
  const scenarios=[['mechanics',2,.3],['confidence',3,.75],['strain',4,.95]];
  for(const [index,key] of keys.entries())for(const [kind,points,quantile] of scenarios){
    const midpoint=.98+.02*(index+quantile)/keys.length;
    let seed=0;
    while(Math.abs(random({rng:seed})-midpoint)>.00015)seed++;
    s.rng=seed;
    const report=command(s,'train',opts).lastTraining;
    assert.deepEqual(report,command(JSON.parse(JSON.stringify(s)),'train',opts).lastTraining);
    const row=report.players[0];
    assert.equal(row.lossKey,key);
    assert.deepEqual(row.setback,{kind,amount:points});
    assert.deepEqual(row.after.attributes,{...row.before.attributes,[key]:row.before.attributes[key]-points});
    assert.equal(row.after.injuryDays>0,kind==='strain');
  }
});

test('A physical setback and a simultaneous medical roll produce just one injury and respect the stat floor',()=>{
  const s=club(),p=s.roster[0];
  p.attributes.threePoint=2;p.fatigue=65;limitShootingTo(p,'threePoint');
  const opts={id:p.id,category:'shooting',intensity:'high'};
  let seed=0;
  for(;;seed++){
    const probe={rng:seed};
    if(random(probe)>.991 && random(probe)<.007)break;
  }
  s.rng=seed;
  const next=command(s,'train',opts),changed=next.roster[0];
  const row=next.lastTraining.players[0];
  assert.deepEqual(row.setback,{kind:'strain',amount:1});
  assert.equal(row.after.attributes.threePoint,1);
  assert.equal(changed.health.incidents,p.health.incidents+1);
  assert.equal(changed.health.history.length,p.health.history.length+1);
  assert.equal(changed.health.kind,'minor');
  assert.equal(changed.health.history.at(-1).duration,row.after.injuryDays);
  next.trainingDay++;
  assert.equal(previewTraining(next,opts).players.length,0);
  assert.equal(previewTraining(next,{id:p.id,category:'recovery'}).players.length,1);
});

test('A shooting group can improve one skill, any distinct pair, or every available skill',()=>{
  const s=club(),p=s.roster[0];s.roster=[p];p.potential=99;
  const opts={id:p.id,category:'shooting',intensity:'normal'};
  const before=structuredClone(s);
  const forecast=previewTraining(s,opts).players[0].groupDraw;
  assert.deepEqual(s,before);
  assert.deepEqual(forecast.eligibleKeys,['midrange','threePoint','freeThrow']);
  assert.deepEqual(forecast.distribution,[{count:1,percent:60},{count:2,percent:30},{count:3,percent:10}]);
  assert(Math.abs(forecast.inclusionChance-.5)<1e-9);
  assert.deepEqual(forecast.selectedKeys,[]);
  const widths={1:0,2:0,3:0},hits=Object.fromEntries(forecast.eligibleKeys.map(key=>[key,0]));
  const combinations=new Set();
  let successes=0;
  for(let i=1;i<=2000;i++){
    s.rng=Math.imul(i,2654435761)>>>0;
    const after=command(s,'train',opts);
    const row=after.lastTraining.players[0],selected=row.groupDraw.selectedKeys;
    if(row.outcome==='failure'){
      const probe={rng:s.rng};random(probe);
      assert.equal(after.rng,probe.rng);
      assert.deepEqual(selected,[]);
      continue;
    }
    successes++;
    assert.equal(new Set(selected).size,selected.length);
    widths[selected.length]++;
    for(const key of selected)hits[key]++;
    combinations.add([...selected].sort().join('/'));
    for(const key of forecast.eligibleKeys){
      assert.equal(row.after.attributes[key]>row.before.attributes[key],selected.includes(key));
    }
  }
  assert.equal(combinations.size,7);
  for(const {count,percent} of forecast.distribution)assert(Math.abs(widths[count]/successes-percent/100)<.04);
  for(const hit of Object.values(hits))assert(Math.abs(hit/successes-forecast.inclusionChance)<.04);
});

test('Group odds merge widths and exclude capped or missing targets',()=>{
  const s=club(),p=s.roster[0];p.potential=99;
  p.baseAttributes={...p.attributes};
  const opts={id:p.id,category:'shooting'};
  const plan=()=>previewTraining(s,opts).players[0].groupDraw;
  p.attributes.threePoint=100;
  assert.deepEqual(plan().eligibleKeys,['midrange','freeThrow']);
  assert.deepEqual(plan().distribution,[{count:1,percent:60},{count:2,percent:40}]);
  assert.equal(plan().inclusionChance,.7);
  delete p.attributes.midrange;
  assert.deepEqual(plan().eligibleKeys,['freeThrow']);
  assert.deepEqual(plan().distribution,[{count:1,percent:100}]);
  assert.equal(plan().inclusionChance,1);
  for(const key of ["insideScoring","offBallMovement","strength","speed","stamina","workEthic"])p.attributes[key]=100;
  s.rng=1972;
  const probe={rng:s.rng};random(probe);
  const next=command(s,'train',opts);
  assert.equal(next.rng,probe.rng,'a certain single target needs no selection draw');
  assert.deepEqual(next.lastTraining.players[0].groupDraw.selectedKeys,['freeThrow']);
  assert.equal(next.roster[0].attributes.midrange,undefined);
  assert.equal(next.roster[0].attributes.threePoint,100);
  p.attributes.freeThrow=100;
  assert.equal(previewTraining(s,opts).players.length,0);
});

test('Automatic high-workload mastery follows the awarded subset and combines fatigue relief only once',()=>{
  const s=club(),p=s.roster[0],opts={id:p.id,category:'shooting',intensity:'high'};
  p.potential=99;
  const keys=specialistDrills.shooting;
  p.baseAttributes={...p.attributes};
  const caps=previewTraining(s,opts).players[0].before.caps;
  p.specialization={};
  p.trainingMastery=Object.fromEntries(keys.map(key=>[key,2]));
  for(const key of keys){
    p.attributes[key]=caps[key]-1;
    p.specialization[key]=p.attributes[key]-p.baseAttributes[key];
  }
  const forecast=previewTraining(s,opts).players[0];
  assert.deepEqual(forecast.groupDraw.selectedKeys,[]);
  assert.deepEqual(p.trainingMastery,Object.fromEntries(keys.map(key=>[key,2])));
  const seedWith=(all)=>{
    for(let seed=0;;seed++){
      const probe={rng:seed};
      if(random(probe)<forecast.chance && (all?random(probe)>=.90:random(probe)<.60))return seed;
    }
  };
  for(const all of [false,true]){
    s.rng=seedWith(all);
    const result=command(s,'train',opts),row=result.lastTraining.players[0];
    assert.equal(row.groupDraw.selectedKeys.length,all?3:1);
    assert.equal(row.after.fatigue-row.before.fatigue,13);
    for(const key of keys){
      const awarded=row.groupDraw.selectedKeys.includes(key);
      assert.deepEqual(row.masteries[key],{before:2,after:awarded?3:2,goal:3,earned:awarded,bonus:awarded?'fatigue':null});
      assert.equal(result.roster[0].trainingMastery[key],awarded?3:2);
    }
    assert.deepEqual(row,command(JSON.parse(JSON.stringify(s)),'train',opts).lastTraining.players[0]);
  }
});

test('Successful shooting can additionally develop movement, conditioning and work ethic without duplicate awards',()=>{
  const s=club(),p=s.roster[0];s.roster=[p];p.potential=99;
  const observed=new Set();
  for(let seed=1;seed<=500;seed++){
    s.rng=Math.imul(seed,2654435761)>>>0;
    const row=command(s,'train',{id:p.id,category:'shooting'}).lastTraining.players[0];
    const extras=row.groupDraw.additionalKeys??[];
    assert(extras.length<=2);
    assert.equal(new Set(extras).size,extras.length);
    for(const key of extras){
      assert.equal(row.outcome,'success');
      assert(!row.groupDraw.selectedKeys.includes(key));
      assert.equal(row.after.attributes[key],row.before.attributes[key]+1);
      observed.add(key);
    }
  }
  assert.deepEqual([...observed].sort(),['insideScoring','offBallMovement','speed','stamina','strength','workEthic'].sort());
});

test('Every player rating except potential has a career training path',()=>{
  const reachable=new Set([...Object.values(specialistDrills).flat(),...Object.values(trainingBalance.related).flat(),...trainingBalance.common]);
  assert.deepEqual([...reachable].sort(),attributes.filter(key=>key!=='potential').sort());
});
