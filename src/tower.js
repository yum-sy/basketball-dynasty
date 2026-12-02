// Classification thresholds are game design decisions applied to observed results.
// Keep postseason eligibility independent of a franchise's reputation and player ratings.
const paths = new WeakMap();
const rate = row => row.wins / (row.wins + row.losses);

export function towerPaths(records) {
  if (paths.has(records)) return paths.get(records);
  const playoffs = records.filter(row => row.playoffs === true);
  const finalists = playoffs.filter(row => row.conferenceChampion === true);
  const champions = playoffs.filter(row => row.champion === true).sort((a, b) => rate(b) - rate(a));
  const byFranchise = new Map();
  for (const row of champions) {
    const titles = byFranchise.get(row.team) ?? [];
    titles.push(row.year);
    byFranchise.set(row.team, titles);
  }
  // Three championships within nine seasons also admits dynasties with a short rebuilding interval.
  const dynastyWindow = 9;
  const dynasties = champions.filter(row => {
    const titles = byFranchise.get(row.team);
    return titles.some(start => start <= row.year && row.year < start + dynastyWindow &&
      titles.filter(year => year >= start && year < start + dynastyWindow).length >= 3);
  });
  const elite = champions.slice(0, Math.max(1, Math.ceil(champions.length / 10)));
  // The last gate draws from the best regular-season records among title-winning teams.
  const final = elite.slice(0, Math.min(3, elite.length));
  const result = [playoffs, finalists, champions, dynasties, elite, final];
  paths.set(records, result);
  return result;
}

export function towerCandidates(records, floor) {
  if (!Number.isInteger(floor) || floor < 1 || floor > 15) throw Error('타워 단계가 유효하지 않습니다.');
  return towerPaths(records)[floor === 15 ? 5 : Math.floor((floor - 1) / 3)];
}
