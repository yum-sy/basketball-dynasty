"""Build the private development profile. Requires Python 3.9+ and pypdf 6.21.4 on the initial guide extraction."""
import argparse
import bisect
import collections
import csv
import hashlib
import html
import io
import json
import math
import os
from pathlib import Path
from data_guide import read_guide, apply_leaders, apply_finals
import re
import tempfile
import unicodedata
import urllib.request
import zipfile

SOURCES = [
    ('seasons', 'sumitrodatta/nba-aba-baa-stats', 58, '609982ccc316ebe60cf98289715aa61e313f64d03da6776d040820aad8dfe8b9'),
    ('archive', 'open-source-sports/mens-professional-basketball', 2, '1a51a2a6b068c8e66cde6f1e749848bda15fd6a5cefe3e3b3b340c60aff1404a'),
]
FRANCHISE = dict(TRI='ATL', MLH='ATL', STL='ATL', BRK='BKN', NYN='BKN', NJN='BKN', CHH='CHA', CHO='CHA',
                 FTW='DET', PHW='GSW', SFW='GSW', SDR='HOU', BUF='LAC', SDC='LAC', MNL='LAL', VAN='MEM',
                 NOH='NOP', NOK='NOP', SEA='OKC', SYR='PHI', PHO='PHX', ROC='SAC', CIN='SAC', KCO='SAC',
                 KCK='SAC', NOJ='UTA', CHP='WAS', CHZ='WAS', BAL='WAS', CAP='WAS', WSB='WAS')
WEIGHTS = dict(PG=[25,35,15,5,10,10], SG=[35,20,20,5,10,10], SF=[30,15,25,10,10,10],
               PF=[25,10,25,20,10,10], C=[20,10,25,25,10,10])
ATTRIBUTE_KEYS = ('insideScoring midrange threePoint freeThrow driving postScoring passing ballHandling offBallMovement '
                  'perimeterDefense interiorDefense steal block offensiveRebound defensiveRebound speed strength vertical '
                  'stamina basketballIQ workEthic durability recovery immunity potential').split()
GROUPS = [(0,6),(6,9),(9,13),(13,15),(15,19),(19,20)]
AWARDS = dict(mvp='mvp', roy='rookie', smoy='sixth', mip='improved', dpoy='dpoy')
PASSIVES = dict(jordami01='Last Shot', onealsh01='Diesel', johnsma02='Showtime', rodmade01='Worm', olajuha01='Dream Shake', bryanko01='Mamba', duncati01='Fundamental', garneke01='Intensity', iversal01='Answer')
MISSING = {'','NA','null','NaN'}

def number(value):
    if value is None or value in MISSING:
        return None
    n=float(value)
    return int(n) if n.is_integer() else n

def rows(archive, table):
    with archive.open(table+'.csv') as raw, io.TextIOWrapper(raw, encoding='utf-8-sig') as f:
        yield from csv.DictReader(f)

def source(root, key, slug, version, digest):
    path=root/(key+'.zip')
    if not path.exists():
        request=urllib.request.Request(f'https://www.kaggle.com/api/v1/datasets/download/{slug}?datasetVersionNumber={version}',
                                       headers={'User-Agent':'BasketballDynasty-ETL/1'})
        with urllib.request.urlopen(request,timeout=90) as result:
            data=result.read()
        if hashlib.sha256(data).hexdigest()!=digest:
            raise ValueError(f'{slug} download checksum changed')
        path.write_bytes(data)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:
        raise ValueError(f'{path} checksum mismatch')
    return zipfile.ZipFile(path)

def eligible(row):
    return row['lg'] in ('NBA','BAA') and int(row['season'])<=2026

def key(row):
    return row['player_id'],int(row['season']),row['team']

def franchise(code):
    return FRANCHISE.get(code,code)

def hall_records(root):
    path=root/'hall-directory.html'
    if not path.exists():
        # The Hall may refuse automated clients. Use the separately published NBA guide.
        return []
    pattern=r'<span class="pill">([^<]+)</span>\s*<h3>(.*?)</h3>\s*<p>Class of (\d{4})</p>'
    entries=sorted((html.unescape(name),int(year)) for kind,name,year in re.findall(pattern,path.read_text())
                   if kind=='PLAYER' and int(year)<=2026)
    fingerprint=hashlib.sha256(json.dumps(entries,ensure_ascii=False).encode()).hexdigest()
    if fingerprint!='1dea482d68c4673c9b3f19d4ee68610b3cfd5673f9997b1958708a016c7b0f9b':
        raise ValueError('Hall of Fame directory changed. Review entries and update the data snapshot.')
    return entries

def normalize_name(name):
    return ''.join(c.lower() for c in unicodedata.normalize('NFKD',name) if c.isalnum())

def archive_summaries(source_db,totals):
    """Columnar storage avoids repeating 60 field names for every team-season."""
    source_tables={'advanced':'Advanced','shooting':'Player Shooting','playByPlay':'Player Play By Play'}
    context={'season','lg','player','player_id','age','team','pos','g','gs','mp'}
    core={key(r):r for r in totals}
    tables={}
    observations={}
    position_shares={}
    for index,(group,table) in enumerate(source_tables.items()):
        matched=set()
        for row in rows(source_db,table):
            if not eligible(row) or re.fullmatch(r'\d+TM|TOT',row['team']) or int(row['g'])<=0:continue
            join_key=key(row)
            basic=core.get(join_key)
            if not basic or row['g']!=basic['g'] or row['player']!=basic['player'] or join_key in matched:
                raise ValueError(f'{table}: invalid player-season-team join {join_key}')
            matched.add(join_key)
            if group not in tables:
                tables[group]={'source':table+'.csv','columns':[k for k in row if k not in context]}
            values=[number(row[k]) for k in tables[group]['columns']]
            player,end_year,team=join_key
            season_id=f'h-{player}-{end_year-1}-{team}'
            observations.setdefault(season_id,[None]*len(source_tables))[index]=values
            if group=='playByPlay':
                position_shares[join_key]={position:(number(row[position.lower()+'_percent']) or 0) for position in WEIGHTS}
        tables[group]['rows']=len(matched)
    details={'provenance':'OBSERVED','sourceVersion':58,'tables':tables,'bySeason':observations}
    return details,position_shares

def make_profile(source_db, archive, directory, guide):
    careers={x['player_id']:x for x in rows(source_db,'Player Career Info')}
    totals=[x for x in rows(source_db,'Player Totals') if eligible(x) and not re.fullmatch(r'\d+TM|TOT',x['team']) and int(x['g'])>0]
    pace={key(r):r for r in rows(source_db,'Per 100 Poss') if eligible(r)}
    draft={x['player_id']:x for x in rows(source_db,'Draft Pick History') if eligible(x)}
    hof={x['hofID']:int(x['year']) for x in rows(archive,'basketball_hof') if x['category']=='Player' and x['hofID']}
    names=collections.defaultdict(list)
    for pid,career in careers.items():
        if career['hof']=='TRUE': names[normalize_name(career['player'])].append(pid)
    aliases={'Charles "Chuck" Cooper':'Chuck Cooper','Charles “Chuck” Cooper':'Chuck Cooper',
             'Charles Scott':'Charlie Scott','Nate Archibald':'Tiny Archibald'}
    # https://www.hoophall.com/hall-of-famers/nat-clifton verifies his category as PLAYER.
    for name,year in [*guide['hof'],('Nat Clifton',2014),*directory]:
        eligible_ids=names[normalize_name(aliases.get(name,name))]
        if len(eligible_ids)==1: hof[eligible_ids[0]]=year
    details,position_shares=archive_summaries(source_db,totals)
    awards=collections.defaultdict(set)
    for x in rows(source_db,'All-Star Selections'):
        if eligible(x): awards[x['player_id']].add('allStar')
    for x in rows(source_db,'End of Season Teams'):
        if eligible(x) and x['type'] in ('All-NBA','All-BAA','All-Defense'):
            awards[x['player_id']].add('allDefense' if x['type']=='All-Defense' else 'allNBA')
    for x in rows(source_db,'Player Award Shares'):
        lg,category=x['award'].split(' ',1)
        if lg in ('nba','baa') and category in AWARDS and x['winner']=='TRUE' and int(x['season'])<=2026:
            awards[x['player_id']].add(AWARDS[category])
    for x in rows(archive,'basketball_awards_players'):
        if x['lgID']=='NBA' and x['award'].strip()=='Finals MVP': awards[x['playerID']].add('finalsMVP')

    apply_leaders(guide,totals,awards)

    # Normalize each performance component within its own season. Use possession rates for
    # all contemporaries where recorded; fall back to minutes, then per game in the earliest era.
    rates=['pts','x2p','x3p','ast','stl','blk','orb','drb','trb','fta']
    distributions=collections.defaultdict(list)
    observations={}
    for r in totals:
        p,y,t=key(r)
        advanced=pace.get((p,y,t),{})
        minute=number(r['mp'])
        values={}
        for stat in rates:
            value=number(r[stat])
            rate=number(advanced.get(stat+'_per_100_poss'))
            basis='poss' if rate is not None else ('min' if minute else 'game')
            if rate is None and value is not None: rate=value/(minute or int(r['g']))
            values[stat]=(rate,basis)
        for stat in ['fg_percent','ft_percent','x3p_percent','x2p_percent']:
            values[stat]=(number(r[stat]),'pct')
        values['minutes']=((minute or 0)/int(r['g']) if minute else None,'perGame')
        for stat,(value,basis) in values.items():
            if value is not None: distributions[y,stat,basis].append(value)
        observations[p,y,t]=values
    for samples in distributions.values(): samples.sort()
    players=[]
    by_identity=collections.defaultdict(list)
    for r in totals:
        p,y,t=key(r)
        career=careers.get(p,{})
        pos=r['pos']
        height=number(career.get('ht_in_in'))
        if pos not in WEIGHTS:
            pos='C' if (height or 78)>=82 else 'PG' if (height or 78)<=75 else 'SF'
        values=observations[p,y,t]
        games=int(r['g'])
        def rating(stat):
            value,basis=values[stat]
            if value is None: return 66
            samples=distributions[y,stat,basis]
            quantile=(bisect.bisect_left(samples,value)+bisect.bisect_right(samples,value))/(2*len(samples))
            return round(66+(quantile-.5)*65*games/(games+8))
        ppg,assist,reb,stl,blk=[rating(s) for s in ('pts','ast','trb','stl','blk')]
        common=rating('minutes')
        age=number(r['age'])
        offensive_reb=rating('orb') if number(r['orb']) is not None else reb
        defensive_reb=rating('drb') if number(r['drb']) is not None else reb
        potential=min(100,round((ppg+common)/2)+(10 if age is not None and age<24 else 2))
        attrs=[round((ppg+rating('x2p_percent'))/2),rating('fg_percent'),round((rating('x3p')+rating('x3p_percent'))/2),
               rating('ft_percent'),round((ppg+rating('fta'))/2),round((ppg+reb)/2),assist,
               round((assist+ppg)/2),round((ppg+common)/2),round((stl+common)/2),round((blk+reb)/2),stl,blk,
               offensive_reb,defensive_reb,round((stl+assist)/2),reb,round((blk+reb)/2),common,round((assist+common)/2),65,70,70,70,potential]
        # Integer accumulation keeps half-up rounding stable across Python versions and JS.
        weighted=sum(sum(attrs[a:b])*(12//(b-a))*w for (a,b),w in zip(GROUPS,WEIGHTS[pos]))
        ovr=(weighted+600)//1200
        attrs=dict(zip(ATTRIBUTE_KEYS,attrs))
        styles=[k for k,stat in [('scorer','insideScoring'),('shooter','threePoint'),('slasher','driving'),('post','postScoring'),
                                 ('playmaker','passing'),('defender','perimeterDefense'),('rim','block'),('rebounder','defensiveRebound')] if attrs[stat]>=78]
        legend=p in hof
        pos_share=position_shares.get((p,y,t),{})
        secondary=[k for k in WEIGHTS if k!=pos and pos_share.get(k,0)>=25]
        player={'id':f'h-{p}-{y-1}-{t}','identityId':'h-'+p,'name':r['player'],'year':y-1,'team':franchise(t),'pos':pos,
                'secondaryPositions':secondary,'ovr':ovr,'age':age,'height':round(height*2.54) if height else None,
                'attributes':attrs,'styles':styles,'awards':sorted(awards[p]),'potential':potential,'legendary':legend,
                'passive':PASSIVES.get(p,'Hall of Fame · '+r['player']) if legend else None,'provenance':'DERIVED',
                'stats':{k:number(r[k]) for k in ('g','gs','mp','fg','fga','x3p','x3pa','ft','fta','orb','drb','trb','ast','stl','blk','tov','pf','pts')},
                'historicalTeam':t}
        by_identity[p].append(player)
        players.append(player)
    identities={}
    for p,seasons in by_identity.items():
        seasons.sort(key=lambda s:(s['year'],s['team']))
        years=sorted({s['year'] for s in seasons})
        peak=max(s['ovr'] for s in seasons)
        # Multi-team stints in the same season share a version. Require experience + meaningful playing time for PRIME.
        peak_candidates=[s for s in seasons if s['year']>years[0] and s['stats']['g']>=20]
        best=max(peak_candidates,key=lambda s:(s['ovr'],s['stats']['mp'] or s['stats']['g'])) if peak_candidates else None
        for s in seasons:
            year=s['year']
            s['version']='ROOKIE' if year==years[0] else ('PRIME' if best and year==best['year'] else ('VETERAN' if (s['age'] or 0)>=32 and year-years[0]>=7 else 'STANDARD'))
            s['baseWeight']=round(math.exp(-(peak-60)/19)/(1.7 if 'mvp' in awards[p] else 1)/(1.15 if p in hof else 1),5)
        career=careers.get(p,{})
        identities['h-'+p]=dict(identityId='h-'+p,name=seasons[0]['name'],birthDate=career.get('birth_date'),
                                draft=draft.get(p),franchiseHistory=sorted({s['team'] for s in seasons}),
                                awards=sorted(awards[p]),hofYear=hof.get(p),hofCutoff='2026-12-03',provenance='OBSERVED')
    franchises=[dict(year=int(r['season'])-1,team=franchise(r['abbreviation']),historicalTeam=r['abbreviation'],
                     name=r['team'],wins=number(r['w']),losses=number(r['l']),playoffs=r['playoffs']=='TRUE')
                for r in rows(source_db,'Team Summaries') if eligible(r) and r['abbreviation'] not in MISSING]
    apply_finals(guide,franchises)
    assert len({p['id'] for p in players})==len(players)
    return dict(identities=identities,players=players,franchiseSeasons=franchises,details=details)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,default=Path('.local-data'))
    args=parser.parse_args()
    root=args.output.resolve()
    root.mkdir(parents=True,exist_ok=True)
    with source(root,*SOURCES[0]) as modern, source(root,*SOURCES[1]) as archive:
        profile=make_profile(modern,archive,hall_records(root),read_guide(root))
    with tempfile.NamedTemporaryFile(mode='w',dir=root,encoding='utf8',delete=False) as out:
        out.write('export default ')
        json.dump(profile,out,ensure_ascii=False,separators=(',',':'),allow_nan=False)
        out.write(';\n')
    os.replace(out.name,root/'profile.js')
    summary={key:len(profile[key]) for key in ['identities','players','franchiseSeasons']}
    summary['seasonSummaryRows']={key:table['rows'] for key,table in profile['details']['tables'].items()}
    print(json.dumps(summary))
if __name__=='__main__':
    main()
