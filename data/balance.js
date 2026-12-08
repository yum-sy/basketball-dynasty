export const teams = 'ATL BOS BKN CHA CHI CLE DAL DEN DET GSW HOU IND LAC LAL MEM MIA MIL MIN NOP NYK OKC ORL PHI PHX POR SAC SAS TOR UTA WAS'.split(' ');
export const positions = ['PG','SG','SF','PF','C'];
export const attributes = [
  'insideScoring','midrange','threePoint','freeThrow','driving','postScoring',
  'passing','ballHandling','offBallMovement','perimeterDefense','interiorDefense','steal','block',
  'offensiveRebound','defensiveRebound','speed','strength','vertical','stamina','basketballIQ',
  'workEthic','durability','recovery','immunity','potential'
];
export const positionWeights = {
  PG:[25,35,15,5,10,10], SG:[35,20,20,5,10,10], SF:[30,15,25,10,10,10],
  PF:[25,10,25,20,10,10], C:[20,10,25,25,10,10]
};
export const gachaBalance = {
  machine:{general:1,enhanced:2,franchise:3,special:5,opponent:0},
  version:{ROOKIE:20,STANDARD:45,PRIME:5,VETERAN:30},
  filterMultiplier:8, cap:0.5, progressionSlope:.05,
  cost:{position:1,style:2,age:1,physical:1,attribute:2,potential:3},
  awards:{allStar:2,allNBA:2,scoringLeader:2,reboundLeader:2,assistLeader:2,stealLeader:2,blockLeader:2,rookie:2,sixth:1,improved:1,allDefense:2,dpoy:3,finalsMVP:3,mvp:3,hof:3},
  opponent:{season:[25,5],starter:[25,5],allStar:[20,15],prime:[15,10],legend:[10,20],mvp:[5,30]}
};
