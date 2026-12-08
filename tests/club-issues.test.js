import assert from 'node:assert/strict';
import test from 'node:test';
import {getClubIssue,respondToClubIssue,settleClubIssue} from '../src/club-issues.js';

const p={id:"old",identityId:"stable",age:26,morale:65,stress:20,name:"Test",pos:"C",fatigue:8};
const line={seconds:720,fga:4,pts:4,reb:3,tov:0,ast:1,pf:1,oreb:1};
const game=(player=p,row=line)=>({score:[97,96],sides:[[player],[]],starters:[[],[]],box:[{[player.id]:{...row}},{other:{oreb:3}}]});
function create() {
  return {mode:"career",phase:"regular",season:2020,team:"",games:5,history:Array.from({length:5},()=>({season:2020,won:true,score:[97,96],quarter:4})),
    roster:[{...p}],lastMatch:game(),rng:73,home:true,money:2,fans:35,familiarity:33};
}
const accept=(s,choice)=>{
  const offer=getClubIssue(s);
  respondToClubIssue(s,{id:offer.id,choice});
  return offer;
};
const next=(s,m)=>{s.history.push({season:s.season,score:m.score,won:m.score[0]>m.score[1]});settleClubIssue(s,m);return s.clubIssues.lastResult;};

test("agenda pinned to club and schedule with no rolls, seasons separated and no duplicate payout",()=>{
  const s=create();s.home=false;
  const original=structuredClone(s),offer=getClubIssue(s);
  assert.equal(offer.kind,"familyTravel");assert.deepEqual(getClubIssue(s),offer);assert.deepEqual(s,original);
  assert.equal(offer.playerId,undefined);
  accept(s,"travel");assert.equal(s.money,1.98);assert.equal(s.finance.operations,-0.02);assert.equal(s.roster[0].stress,19);
  assert.deepEqual(getClubIssue(JSON.parse(JSON.stringify(s))),getClubIssue(s));
  assert.throws(()=>accept(s,"travel"));assert.equal(s.money,1.98);
  assert.equal(next(s,game()).game,6);assert.match(s.clubIssues.lastResult.detail.en,/1 players?/);
  settleClubIssue(s,game());assert.equal(s.clubIssues.history.length,1);
  s.games=13;assert.equal(getClubIssue(s),null);
  for(const [key,value] of [["mode","legendary"],["phase","offseason"],["match",{}],["pending",[{}]],["games",4]]){
    const other=create();other[key]=value;assert.equal(getClubIssue(other),null);
  }
});

test("community access never presents a single unaffordable option or removes existing support",()=>{
  const s=create();s.games=2;s.roster[0].fatigue=100;
  assert.equal(getClubIssue(s).kind,"arenaAccess");
  s.money=0.02;assert.equal(getClubIssue(s),null);
  s.money=2;accept(s,"preview");assert.equal(s.fans,36);assert.equal(s.finance.operations,-.005);
  assert.equal(next(s,game()).choiceLabel.en,"Publish a pre-visit guide");
  assert.equal(s.clubIssues.history[0].season,2020);
});

test("shots are opportunities, even when missed; identity survives card change, absences are excused",()=>{
  for (const [fga,pts,injury,outcome,morale] of [[6,0,0,"kept",67],[5,8,0,"missed",64],[0,0,2,"excused",65]]) {
    const s=create();s.records={stable:{pts:94}};
    assert.equal(accept(s,"looks").kind,"milestone");
    const m=game({...p,id:"new",injury},{...line,fga,pts});
    const result=next(s,m);assert.equal(result.outcome,outcome);assert.equal(s.roster[0].morale,morale);
    if(pts===8)assert.match(result.detail.en,/milestone reached/);
  }
});

test("overtime trumps a routine request; turnovers, foul trouble and a lopsided loss use the reported game",()=>{
  for (const [kind,prepare,id,receipt] of [
    ["overtimeMedia",s=>{s.history.at(-1).quarter=5;},"short",/12:00/],
    ["pressTurnovers",s=>{s.history.at(-1).won=false;s.history.at(-1).score=[90,93];s.roster[0].age=24;s.lastMatch.box[0].old.tov=4;},"coach",/0 turnovers/],
    ["foulFilm",s=>{s.lastMatch.box[0].old.pf=6;},"film",/1 this game/],
    ["lockerRoomMeeting",s=>{s.history.at(-1).won=false;s.history.at(-1).score=[80,103];s.roster[0].age=32;},"players",/97–96/],
    ["civicForum",()=>{},"represent",/12:00/]
  ]) {
    const s=create();prepare(s);assert.equal(accept(s,id).kind,kind);
    assert.match(next(s,game()).detail.en,receipt);
  }
});

test("reserve big's promise uses actual seconds and real opponent offensive rebounds, with a rolling five-case archive",()=>{
  for (const seconds of [719,720]) {
    const s=create();s.lastMatch.box[1].other.oreb=10;
    s.clubIssues={history:[1,2,3,4,5].map(game=>({game}))};
    assert.equal(accept(s,"shift").kind,"secondChances");
    const result=next(s,game(p,{...line,seconds}));
    assert.equal(result.outcome,seconds===720?"kept":"missed");
    assert.match(result.detail.en,/10 → 3/);
    assert.deepEqual(s.clubIssues.history.map(r=>r.game),[2,3,4,5,6]);
  }
});

test("a current relationship commitment prevents conflicting same-player offers",()=>{
  const s=create();s.records={stable:{pts:98}};s.games=2;
  s.relationships={decision:{identityId:"stable",game:5,season:2020,response:"trust"}};
  assert.equal(getClubIssue(s).kind,"arenaAccess");
  s.relationships.decision.game=4;assert.equal(getClubIssue(s).kind,"milestone");
  s.history.at(-1).season--;assert.equal(getClubIssue(s),null);
});

test("passing a desk item gives it a break across seasons, including after reload",async()=>{
  const {rememberClubIssueAtTipoff}=await import('../src/club-issues.js');
  const s=create();s.home=false;
  assert.equal(getClubIssue(s).kind,"familyTravel");
  rememberClubIssueAtTipoff(s);
  assert.equal(s.clubIssues.history,undefined);
  const carry=JSON.parse(JSON.stringify(s));
  carry.season++;carry.games=4; // same desk window with next season's phase
  carry.history=Array.from({length:35},()=>({season:carry.season,score:[90,89],won:true}));
  assert.equal(getClubIssue(carry),null);
  carry.history.push(...Array.from({length:8},()=>carry.history[0]));
  assert.equal(getClubIssue(carry).kind,"familyTravel");
});

test("older decision receipts protect against repeat openings without inventing a sequel",()=>{
  const s=create();s.home=false;
  s.clubIssues={history:[{kind:"familyTravel",game:3,season:2019}]};
  assert.equal(getClubIssue(s),null);
});
