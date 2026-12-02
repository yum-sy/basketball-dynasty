// Match counts include regular-season and playoff games in the user club's career.
export const specialBalance={firstGames:50,returnGames:20,cooldown:30,recheck:10,returnChance:.20};
export const themes=[
  {id:'playmakers',label:'코트의 지휘자',achievement:'어시스트 12개',includes:p=>p.styles.includes('playmaker')||p.pos==='PG'},
  {id:'shooters',label:'외곽의 달인',achievement:'한 경기 3점슛 14개',includes:p=>p.styles.includes('shooter')},
  {id:'mvp',label:'MVP 컬렉션',achievement:'리그 우승',includes:p=>p.awards.includes('mvp')},
  {id:'bigs',label:'트윈 타워',achievement:'한 경기 15리바운드',includes:p=>['C','PF'].includes(p.pos)&&p.attributes.defensiveRebound>=72},
  {id:'allStars',label:'올스타 컬렉션',achievement:'시즌 20승',includes:p=>p.awards.includes('allStar')},
  {id:'future',label:'차세대 에이스',achievement:'세대 교체',includes:p=>p.potential>=84}
];
