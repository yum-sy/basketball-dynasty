// Points are displayed rating points, before ceilings. The same prospect bonus
// is evaluated independently for each target in a specialist group session.
export const trainingBalance={
  points:{low:.5,normal:1,high:2},
  // Career groups are independent of legendary single-player reward rules.
  drills:{
    scoring:['insideScoring','driving','postScoring'],
    shooting:['midrange','threePoint','freeThrow'],
    playmaking:['passing','ballHandling','offBallMovement'],
    defense:['perimeterDefense','interiorDefense','steal','block'],
    rebounding:['offensiveRebound','defensiveRebound'],
    physical:['speed','strength','vertical','stamina']
  },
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
