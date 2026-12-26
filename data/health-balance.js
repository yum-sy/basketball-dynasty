// Calendar days between games and days of treatment needed after a simulated incident.
export const healthBalance = {
  // Extra rest between legendary opponents tapers the cumulative load of regular shifts.
  legendaryRest: {base:9, threshold:35, perFatigue:.23, maxExtra:9},
  interval: { career: 10, playoffs: 2, legendary: 2, tower: 3 },
  duration: {
    minor: [2, 15],
    moderate: [12, 41],
    severe: [45, 155],
    illness: [2, 8],
    recurring: [10, 35],
  },
  durabilityLoss: { minor: 0.35, moderate: 1.4, severe: 4.2, illness: 0, recurring: 1.8 },
  conditionCurve: [
    [0, 0.6],
    [40, 0.75],
    [60, 0.9],
    [75, 0.97],
    [90, 1],
    [100, 1],
  ],
  maxHistory: 12,
};
