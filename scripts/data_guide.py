"""Read the NBA's official 2026–27 guide into a private, fingerprinted facts cache."""
import collections
import hashlib
import json
import re
import urllib.request
import unicodedata

URL='https://cdn.nba.com/manage/2026/10/2026-27-NBA-Guide_v2.pdf'
PDF_SHA='924efc17f538362800eead6600ebb12b1986b53f8fee2e595b05489be354ac05'
CACHE_SHA='be0bfd74dc1c054b214a015bf80045986c7fca1717b3fe7d1fa7c7932dd0f429'
def normalized(text):
    return ''.join(c.lower() for c in unicodedata.normalize('NFKD',text) if c.isalnum())

def read_guide(root):
    cache=root/'guide-facts.json'
    if cache.is_file() and hashlib.sha256(cache.read_bytes()).hexdigest()==CACHE_SHA:
        return json.loads(cache.read_text())
    from pypdf import PdfReader
    pdf=root/'2026-27-NBA-Guide_v2.pdf'
    if not pdf.exists():
        with urllib.request.urlopen(URL,timeout=90) as source:
            pdf.write_bytes(source.read())
    if hashlib.sha256(pdf.read_bytes()).hexdigest()!=PDF_SHA:
        raise ValueError('Review NBA Guide release before refreshing the private snapshots.')
    book=PdfReader(pdf)
    pages={n:book.pages[n-1].extract_text() for n in [102,122,124,125,126,179,180,190,191,192]}
    text='\n'.join(pages[n] for n in [122,124,125,126])
    sections={'scoringLeader':('SCORING','FIELD GOAL PERCENTAGE',1946),'reboundLeader':('REBOUNDING','ASSISTS',1950),
              'assistLeader':('ASSISTS','STEALS',1946),'stealLeader':('STEALS','BLOCKED SHOTS',1973),
              'blockLeader':('BLOCKED SHOTS','PERSONAL FOULS',1973)}
    awards=[]
    for kind,(start,end,first) in sections.items():
        section=text.split(start,1)[1].split(end,1)[0]
        years=set()
        for line in section.splitlines():
            match=re.match(r'^(\d{4})-\d{2}\s*[—–-]\s*[\d,.]+\*?\s+([^,]+),',line)
            if match:
                season=int(match[1]);name=match[2]
                years.add(season)
            else:
                # Continuation rows in the published table list tied winners.
                continuation=re.match(r'^ +([A-Za-z][^,]+),',line)
                if not continuation:continue
                name=continuation[1]
            awards.append([kind,season,name])
        if years!=set(range(first,2026)):raise ValueError(f'Missing {kind} season')
    finals_mvp='1969 — Jerry West'+pages[102].split('1969 — Jerry West',1)[1].split('NBA FINALS MOST',1)[0]
    mvp=re.findall(r'^(\d{4}) — ([^,]+),',finals_mvp,re.M)
    if len(mvp)!=58:raise ValueError('Expected all Finals MVP seasons since 1969')
    awards.extend(['finalsMVP',int(year)-1,name] for year,name in mvp)

    finals=[]
    for year,winning,losing in re.findall(r'^(\d{4})\s+[^\n(]*?\d+\s*\*?\s*([^\n(]+)\([^\n)]+\)\s*\*?\s*([^\n(]+)\([^\n)]+\)\s*4-\d',
                                          pages[179]+'\n'+pages[180],re.M):
        # The game date includes a hyphen and sometimes the name of a second month.
        winning=re.sub(r'^.*\d+\s*\*?\s*','',winning).strip()
        finals.append([int(year)-1,winning,losing.strip()])
    if {y for y,*_ in finals}!=set(range(1946,2026)):raise ValueError('Missing Finals season')
    hall='\n'.join(pages[n] for n in [190,191,192]).split('PLAYERS\n',1)[1].split('REFEREES\n',1)[0]
    inducted=re.findall(r'^([^\n]+?)\s+\.(?=[\s.]*\d{4})[.\s]*(\d{4})\s*$',hall,re.M)
    if len(inducted)!=243:raise ValueError('Review role-separated Hall of Fame section')
    result={'awards':awards,'finals':finals,'hof':[(name,int(year)) for name,year in inducted]}
    encoded=json.dumps(result,separators=(',',':'),ensure_ascii=False).encode()
    if hashlib.sha256(encoded).hexdigest()!=CACHE_SHA:
        raise ValueError('Parsed guide facts changed. Compare with published tables.')
    cache.write_bytes(encoded)
    return result

def apply_leaders(facts,totals,awards):
    names=collections.defaultdict(set)
    for row in totals:
        names[int(row['season'])-1,normalized(row['player'])].add(row['player_id'])
    for kind,season,name in facts['awards']:
        if name=='Nate Archibald':name='Tiny Archibald'
        candidates=names[season,normalized(name)]
        if len(candidates)>1 and name=='George Johnson' and kind=='blockLeader':
            # The guide specifies NJN / SAS, whereas his namesake played for IND.
            candidates={row['player_id'] for row in totals if row['player_id'] in candidates
                        and int(row['season'])-1==season and row['team'] in ('NJN','SAS')}
        if len(candidates)!=1:raise ValueError(f'Ambiguous {season} {kind} winner {name}: {candidates}')
        awards[next(iter(candidates))].add(kind)

def apply_finals(facts,franchises):
    by_year=collections.defaultdict(list)
    for row in franchises:
        row.update(champion=False,conferenceChampion=False)
        by_year[row['year']].append(row)
    for year,winner,runner_up in facts['finals']:
        for city,champion in [(winner,True),(runner_up,False)]:
            city=normalized(city)
            if city=='lalakers':city='losangeleslakers'
            matches=[r for r in by_year[year] if normalized(r['name']).startswith(city)]
            if len(matches)!=1:raise ValueError(f'Ambiguous {year} finalist {city}: {matches}')
            matches[0].update(champion=champion,conferenceChampion=True)
