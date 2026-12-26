import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {identityPlay,pathPreview} from '../src/identity.js';
import {specializations} from '../src/identity-branches.js';
import {exportSave,importSave} from '../src/storage.js';

test('midseason specialization only accepts a matching path and persists across tipoff',()=>{
  for(const [id,options] of Object.entries(specializations)){
    const s=createGame('legendary','DEN',11);
    s.identity={id,level:1,since:5,origin:id,decided:false};
    s.games=41;
    assert.throws(()=>command(s,'chooseIdentity',{id,branch:'unknown'}));
    const before=structuredClone(s);
    const paths=pathPreview(s,id);
    assert.deepEqual(before,s);
    assert.equal(paths.length,2);
    for(const b of options){
      const chosen=command(s,'chooseIdentity',{id,branch:b.key});
      assert.equal(chosen.identity.branch,b.key);
      const direct=command(chosen,'skip');
      const resuming=importSave(exportSave(command(chosen,'step',{count:50})));
      assert.equal(resuming.identity.branch,b.key);
      const resumed=command(resuming,'skip');
      assert.deepEqual(direct.lastMatch.box,resumed.lastMatch.box);
      assert.equal(direct.rng,resumed.rng);
    }
  }
});

test('each path changes real possession priorities using active specialists',()=>{
  const s=createGame('legendary','DEN',42),unit=s.roster.slice(0,5);
  unit[0].pos='PF';
  unit[1].pos='C';
  const m={starters:[unit.slice(0,3).map(p=>p.id)],sides:[s.roster],quarter:2,last:{quarter:2,type:'steal',side:1}};
  for(const [id,options] of Object.entries(specializations)){
    const [a,b]=options.map(path=>{
      s.identity={id,level:2,branch:path.key};
      return identityPlay(s,m,unit,id==='press'?1:0,'Pick and Roll');
    });
    assert.notDeepEqual(a,b,id);
    if(id==='towers'){assert(a.board>b.board);assert(b.creatorId);}
    if(id==='ace'){assert(a.usage>b.usage);assert.equal(b.creatorId,b.aceId);}
    if(id==='press')assert(a.turnover>b.turnover&&b.three<0);
    if(id==='arc'){
      assert.equal(a.crew.length,2);
      assert(['PF','C'].includes(b.crew[0].pos));
      assert(!identityPlay(s,m,unit.map(p=>({...p,pos:'SG'})),0,'Five Out').crew);
    }
  }
});
