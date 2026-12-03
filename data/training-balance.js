// Points are displayed rating points, before ceilings. The same prospect bonus
// is evaluated independently for each target in a specialist group session.
export const trainingBalance={
  points:{low:.5,normal:1,high:2},
  // Career groups are independent of legendary single-player reward rules.
  drills:{
    handling:['ballHandling','driving'],
    shooting:['midrange','threePoint','freeThrow'],
    playmaking:['passing','basketballIQ','offBallMovement'],
    defense:['perimeterDefense','interiorDefense','steal','block'],
    rebounding:['offensiveRebound','defensiveRebound','insideScoring','postScoring'],
    physical:['speed','strength','vertical','stamina']
  },
  related:{
    shooting:['offBallMovement','insideScoring'],
    handling:['midrange','threePoint','insideScoring'],
    playmaking:['workEthic','ballHandling'],
    defense:['defensiveRebound','strength'],
    rebounding:['block','strength','vertical'],
    physical:['driving','interiorDefense','durability','recovery','immunity']
  },
  common:['strength','stamina','speed','workEthic'],
  relatedChance:.30,commonChance:.15,
  groupPercent:{one:60,two:30,all:10},
  prospect:{minPotential:85,maxRating:75,minRoom:10},
  workload:{low:.65,normal:1,high:1.85},
  tacticsHighLoad:1.45,
  maxFatigue:75,
  critical:{restedPercent:2,extraPercentPerFatigue:.10,outcomes:[
    {kind:'mechanics',share:.60,points:2},
    {kind:'confidence',share:.30,points:3},
    {kind:'strain',share:.10,points:4}
  ]},
  masteryGoal:3,masteryPoints:1,masteryFatigueRelief:4,
  chance:{normalMin:50,normalMax:95,highMin:8,highMax:50,lowMax:97,maxDevelopmentModifier:3}
};
