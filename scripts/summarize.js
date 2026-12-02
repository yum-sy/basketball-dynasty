import {readdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
const dir=process.argv[2];
for(const mode of ['career','legendary']){
  const files=(await readdir(dir)).filter(n=>n.startsWith(mode+'-')&&n.endsWith('.json'));
  const seeds=new Set();let games=0,seasons=0,clear=0,bankruptcy=0,home=0,away=0;
  for(const name of files){
    const run=JSON.parse(await readFile(join(dir,name),'utf8'));
    for(let i=0;i<run.runs;i++){const seed=run.seedOffset+i;if(seeds.has(seed))throw Error('Duplicated seed');seeds.add(seed);}
    seasons+=run.outcomes.length;games+=run.matches;clear+=run.clears;bankruptcy+=run.bankruptcies;home+=run.homePoints;away+=run.awayPoints;
  }
  if(!games)throw Error('Empty samples: '+mode);
  console.log(`### ${mode}\n\nRuns ${seeds.size}, seasons/runs resolved ${seasons}, games ${games}, clears ${clear}, bankruptcies ${bankruptcy}, mean score ${(home/games).toFixed(2)}–${(away/games).toFixed(2)}.\n`);
}
