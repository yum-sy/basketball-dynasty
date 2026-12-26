import {benchCoverage} from './match.js';
import {projectedFit} from './identity-play.js';
export {identities,identityPlay} from './identity-play.js';

// Explicit starters, zero-minute exclusions, injuries and emergency lineups
// must mean the same thing on the scouting card and at the opening tip.
export function identityFit(s,id){
  if(s.mode!=='legendary')return 0;
  const starters=s.match?.starters?.[0]??benchCoverage(s).cover.map(row=>row.starter.id);
  return projectedFit(s,id,starters);
}
