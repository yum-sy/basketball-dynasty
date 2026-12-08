import assert from "node:assert/strict";
import test from "node:test";
import {getRematchNote} from "../src/rematch.js";
test("rematches compare the actual opponent and historical edition, ignoring older ambiguous saves",()=>{
  const game={season:2020,opponent:"BOS",won:false,score:[95,98]};
  const s={mode:"legendary",season:2020,opponent:"BOS",opponentYear:1985,history:[game,{...game,opponentYear:1986}]};
  assert.equal(getRematchNote(s),null);
  s.history.push({...game,opponentYear:1985},{...game,opponent:"CHI"},{...game,opponentYear:1985});
  assert.deepEqual(getRematchNote(s),{score:[95,98],won:false,streak:2,gamesAgo:1});
  s.mode="career";s.season++;
  assert.equal(getRematchNote(s),null);
});
