// Build display-only pairs. Keep the source spellings as immutable save keys.
import {readFileSync,writeFileSync} from 'node:fs';
import {clubNames} from '../data/original-names.js';
import readings from '../data/player-readings-ko.json' with {type:'json'};
const read=name=>JSON.parse(readFileSync('data/'+name+'.json','utf8'));
const stars=read('star-aliases'),originals=read('original-aliases');
const taken=new Set();
const key=x=>x.normalize('NFKD').replace(/\p{M}|[. '’-]/gu,'').toLowerCase();
const reserve=(...names)=>names.forEach(x=>taken.add(key(x)));
for(const pair of Object.entries(readings))reserve(...pair);
for(const {en,ko} of Object.values(clubNames).flat())reserve(en,ko,...originals[en]??[]);
for(const pair of Object.values(stars))reserve(...pair);
const family=Object.fromEntries(`
Carrington Carrinton 캐린턴
Hawes Hawley 홀리
Perkins Perkens 퍼켄스
Dieng Dienga 디엥가
Whiteside Whitside 휘트사이드
Curry Currin 커린
Woods Wood 우드
Kersey Kersell 커셀
Quinn Quill 퀼
Ivey Ivin 아이빈
Feick Feiker 파이커
Mullin Mullen 멀런
Stuckey Stucken 스터컨
Avdija Avdijo 아브디요
Murray Murrin 머린
Williams Willams 윌럼스
English Englis 잉글리스
Ollrich Ollrick 알리크
Fitch Fitt 피트
Posey Posin 포진
Corzine Corzell 코젤
Sexton Setton 세튼
Stoudemire Stoudemore 스타더모어
McAdoo McAden 맥애든
McCollum McCollin 맥컬린
McGee McKee 맥키
McNeill McNeel 맥넬
McGriff McGriffo 맥그리포
McGuire McQuire 맥콰이어
Smithson Smithsen 스미스센
Short Shore 쇼어
Long Lang 랭
Gill Gillen 길런
Cook Cookson 쿡슨
Cooke Cooks 쿡스
Ross Rosse 로세
Bass Bess 베스
Cross Crosse 크로세
Johnson Jonsen 존센
Jones Jowens 조언스
Smith Smitt 스미트
Brown Brownell 브라우넬
Davis Davin 데이빈
Jackson Jaxen 잭센
Green Greel 그릴
Thomas Tomas 토마스
Martin Marten 마튼
Robinson Robinsen 로빈센
Anderson Anders 앤더스
Miller Millen 밀런
Thompson Thomsen 톰센
White Whiten 화이튼
Walker Walken 워컨
Edwards Edwars 에드워스
Harris Harrin 해린
Taylor Taylen 테일런
King Kinn 킨
Wright Ryde 라이드
Wilson Wilsen 윌센
Lee Leen 린
Gray Grail 그레일
James Jaymeson 제임슨
Carter Carton 카턴
Collins Collis 콜리스
Allen Allyn 앨린
Hamilton Hamilten 해밀튼
Young Youngs 영스
Ford Forde 포르드
Bradley Bradlen 브래들런
Moore Mooren 무런
Evans Evens 에번즈
Lewis Lewin 루윈
Washington Washingden 워싱든
Grant Grandt 그란트
Howard Howart 하워트
Murphy Murley 멀리
Scott Scotten 스코튼
Owens Owes 오웬
Turner Turnell 터넬
Hill Hills 힐스
Knight Knide 나이드
Ellis Ellin 엘린
Hunter Hunten 헌튼
Morris Morrin 모린
Richardson Richards 리처즈
Mitchell Mitchelly 미첼리
Butler Butlen 버틀런
Henderson Henders 헨더스
Alexander Alexandor 알렉산도르
Henry Hendry 헨드리
Jordan Jordin 조딘
Sims Sim 심
Patterson Patters 패터스
Roberts Robers 로버스
Simmons Simons 사이먼스
Hawkins Hawkin 호킨
Bryant Bryand 브라이언드
Graham Graydon 그레이든
Price Pryde 프라이드
Griffin Griffen 그리펜
Brooks Brook 브룩
Bailey Baylen 베일런
Tucker Tuckett 터킷
Adams Adans 애던스
Carr Karn 칸
Watson Watsen 왓센
Daniels Danells 대넬스
`.trim().split('\n').map(row=>{const [name,...pair]=row.split(' ');return [name,pair];}));
// Change one matching sound in both scripts together. Never mutate a suffix
// denoting generation, or the same player's initial to resolve a namesake.
const ends=[
 ['son','sen','슨','센'],['son','sen','선','센'],['ton','ten','턴','튼'],
 ['man','men','먼','멘'],['er','en','러','런'],['er','en','터','턴'],
 ['er','en','커','컨'],['er','en','더','던'],['er','en','버','번'],
 ['ey','in','리','린'],['ley','len','리','런'],['ly','lin','리','린'],
 ['vic','vin','비치','빈'],
 ['ić','in','이치','인'],['ian','in','이언','인'],['ett','en','넷','넌'],
 ['ers','en','러스','런'],['is','in','리스','린'],['ey','en','니','넌'],
 ['ard','art','드','트'],['ert','erd','트','드'],
 ['s','','스',''],['s','','즈',''],['tt','d','트','드'],['t','d','트','드'],
 ['d','t','드','트'],['k','g','크','그']
];
const starts=['B P ㅂ ㅍ','P B ㅍ ㅂ','D T ㄷ ㅌ','T D ㅌ ㄷ','G K ㄱ ㅋ','K G ㅋ ㄱ','C G ㅋ ㄱ','V F ㅂ ㅍ','F B ㅍ ㅂ','M N ㅁ ㄴ','N M ㄴ ㅁ','J Ch ㅈ ㅊ','Ch J ㅊ ㅈ','Sh Ch ㅅ ㅊ','H F ㅎ ㅍ','R N ㄹ ㄴ','L N ㄹ ㄴ','W H ㅇ ㅎ','Z S ㅈ ㅅ','S Z ㅅ ㅈ'].map(x=>x.split(' '));
const initials='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function* variants(en,ko){
  if(Object.hasOwn(family,en))yield family[en];
  if(en.length<2||/^[A-Z.]+$/.test(en))return;
  if(/^Mc[A-Z]/.test(en)){
    for(const [a,b] of variants(en.slice(2),ko.slice(1)))yield ['Mc'+a,ko[0]+b];
    return;
  }
  for(const [a,b,c,d] of ends)if(en.endsWith(a)&&ko.endsWith(c)&&ko.length>c.length&&!(a==='s'&&en.endsWith('ss')))
    yield [en.slice(0,-a.length)+b,ko.slice(0,-c.length)+d];
  // Change the last consonant rather than creating awkward initial clusters.
  const final=ko.charCodeAt(ko.length-1)-44032;
  if(final>=0 && final<=11171){
    for(const [a,b,c,d] of [['n','l',4,8],['l','n',8,4],['m','n',16,4],['n','m',4,16],['ng','n',21,4]]){
      if(en.endsWith(a)&&final%28===c&&!en.endsWith('ll'))
        yield [en.slice(0,-a.length)+b,ko.slice(0,-1)+String.fromCharCode(44032+final+d-c)];
    }
  }
  if(en.endsWith('a') && final>=0 && final%588<28 && final%28===0)
    yield [en.slice(0,-1)+'o',ko.slice(0,-1)+String.fromCharCode(44032+final+224)];
  const onset=Math.floor((ko.charCodeAt(0)-44032)/588);
  for(const [a,b,c,d] of starts)if(en.startsWith(a)&&initials[onset]===c && (/^[aeiouy]/i.test(en.slice(a.length).normalize('NFD'))||(/^[lr]/.test(en.slice(1))&&'BPFGKCTD'.includes(a))))
    yield [b+en.slice(a.length),String.fromCharCode(ko.charCodeAt(0)+588*(initials.indexOf(d)-onset))+ko.slice(1)];
}
const special={
    'Alfredrick Hughes':['Alfredrick Hewes','앨프레드릭 휴스'],
    'John Abramovic':['John Abramov','존 아브라모프'],
    'Mouhamed Sene':['Mouhamed Zene','무하메드 젠'],
    'Olivier Sarr':['Olivier Sarn','올리비에 사른'],
    'Tom Piotrowski':['Tom Piotrovski','톰 피오트롭스키'],
    'Brandin Podziemski':['Brandin Podzinski','브랜딘 포진스키'],
    'Frank Brickowski':['Frank Brikovski','프랭크 브리코프스키'],
    'Mike Gminski':['Mike Gominski','마이크 고민스키'],
    'Jim Rowinski':['Jim Rowenski','짐 로웬스키'],
    'Rubén Wolkowyski':['Rubén Wolkovski','루벤 볼코프스키'],
    'Eric Piatkowski':['Eric Piatovski','에릭 피아토프스키'],
    'Ray Radziszewski':['Ray Radzewski','레이 라제프스키'],
    'Tony Delk':['Tony Delker','토니 델커'],
    'Yaroslav Korolev':['Yaroslav Gorolev','야로슬라프 고롤레프'],
    'Logan Vander Velden':['Logan Vander Veldt','로건 밴더 벨트'],
    'Lamond Murray':['Lamond Murrin','라몬드 머린'],
    'Gorgui Dieng':['Gorgui Dienga','고르귀 디엥가'],
    'Michael Carter-Williams':['Michael Carter-Willams','마이클 카터 윌럼스'],
    'Michael Kidd-Gilchrist':['Michael Kidd-Gilcrest','마이클 키드 길크레스트'],
    'Yuki Kawamura':['Yuki Kawamori','가와모리 유키'],
    'Vít Krejčí':['Vít Krejčík','비트 크레이칙'],
    'Svi Mykhailiuk':['Svi Mykhailin','스비 미하일린'],
    'Alaa Abdelnaby':['Alaa Abdelnabi','알라 압델나비'],
    'Aleksej Pokusevski':['Aleksej Pokusevic','알렉세이 포쿠세비치'],
    'Bill Mlkvy':['Bill Melvin','빌 멜빈'],
    'Kelenna Azubuike':['Kelenna Azubike','켈레나 아주비케'],
    'Udoka Azubuike':['Udoka Azubike','우도카 아주비케'],
    'Michael Olowokandi':['Michael Olowokande','마이클 올로워칸데'],
    'Peja Stojaković':['Peja Stojakov','페자 스토야코프'],
    'Rastko Cvetković':['Rastko Cvetkov','라스트코 츠베트코프'],
    'Ryan Arcidiacono':['Ryan Arcidiaconi','라이언 아치디아코니'],
    'Slavko Vraneš':['Slavko Vranek','슬라브코 브라네크'],
    'Chink Crossin':['Chick Crossen','칙 크로센'],'Yao Ming':['Yao Min','야오민'],
    'Yi Jianlian':['Yi Jianlin','이젠린'],'Sun Yue':['Sun Yun','쑨윈'],'Yang Hansen':['Yang Hansong','양한쑹']
  };
const output={};
let fallback=0;
for(const [name,reading] of Object.entries(readings)){
  if(stars[name])continue;
  const en=name.replaceAll('ё','e').split(' '),ko=reading.split(' ');
  const last=en.length-1-Number(/^(Jr\.?|Sr\.?|II|III|IV|V)$/.test(en.at(-1)));
  const tail=ko.length-en.length+last;
  if(special[name]){
    output[name]=special[name];reserve(...output[name]);continue;
  }
  const accept=(i,j,a,b)=>{
    const english=en.with(i,a).join(' '),korean=ko.with(j,b).join(' ');
    if(/(?:cg|nl|lil|aen|eyen)$/i.test(a)||/(?:sd|kd|td|pd|hd|gd|bd|fd|dt|ttt)\b|\b(?:fart\w*|gook\w*|bitch|dickenss|dicks|fuck|shit|cock|cunt|nigg\w*|semen|piss|rape)\b/i.test(english)||/보지|거지|시발|씨발|섹스|자지|병신|지랄/.test(korean))return false;
    if(taken.has(key(english))||taken.has(key(korean)))return false;
    output[name]=[english,korean];reserve(english,korean);return true;
  };
  if(ko[tail] && en[last]){
    for(const [a,b] of variants(en[last],ko[tail]))if(accept(last,tail,a,b))break;
  }
  if(!output[name]){
    fallback++;
    const i=last,j=Math.max(0,tail);
    for(const [a,b] of [['s','스'],['en','엔'],['on','온'],['el','엘'],['in','인']]){
      if(a==='s'&&/(?:[sxz]|ch|sh|th|i|y|o|a)$/i.test(en[i]))continue;
      if(accept(i,j,en[i]+a,ko[j]+b))break;
    }
  }
  if(!output[name])throw Error(name);
}
console.log(Object.keys(output).length,'generated pairs,',fallback,'ending variants');
writeFileSync('data/historical-aliases.json','{\n'+Object.entries(output).map(([k,v])=>' '+JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n');
