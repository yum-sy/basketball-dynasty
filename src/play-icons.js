// Tiny half-court sketches. Rim at the top, gold marks the ball or route.
const plays={
 'Pick and Roll':['스크린→침투','Screen & roll',[[5,17],[12,11]],'M5 14V8H9M16 12V6H13'],
 'Triangle Offense':['삼각 패스','Pass in triangles',[[6,5],[5,17],[17,14]],'M6 5L5 17L17 14Z'],
 'Five Out':['외곽으로 벌리기','Spread the floor',[[2,4],[3,12],[11,17],[19,12],[20,4]],'M6 9V5H16V9'],
 'Run and Gun':['속공 전개','Push the pace',[[4,16],[11,12],[18,16]],'M4 13V6l-2 2m9 1V4L9 6M18 13V6l-2 2'],
 'Isolation':['공간 비워 1대1','Clear for 1v1',[[2,6],[20,6],[11,16]],'M11 13V6l-3 3m3-3 3 3'],
 'Post Up':['골밑 공략','Feed the post',[[7,6],[17,15]],'M14 13L9 8h4M9 8v4'],
 'Motion Offense':['패스 후 컷인','Pass & cut',[[4,14],[18,12]],'M6 14H15M4 11L11 5v4'],
 'Man to Man':['한 명씩 맡기','Guard one each',[[4,10],[11,14],[18,10]],'M2 6h4m3 4h4m3-4h4'],
 '2-3 Zone':['골밑 지키기','Pack the paint',[[4,7],[11,7],[18,7],[7,15],[15,15]],'M3 11H19'],
 '3-2 Zone':['외곽 압박','Guard the arc',[[7,7],[15,7],[4,13],[11,16],[18,13]],'M2 17L11 20L20 17'],
 'Switch Defense':['수비 교대','Swap marks',[[5,6],[17,6]],'M5 9L17 17h-4M17 9L5 17h4'],
 'Full Court Press':['전면 압박','Press upcourt',[[5,9],[11,6],[17,9]],'M5 12v6l-2-2M11 9v6l-2-2M17 12v6l-2-2'],
 'Double Team':['둘이 압박','Trap the ball',[[4,7],[18,7]],'M5 10l4 5H5M17 10l-4 5h4M10 17h2v2h-2z'],
 'Drop Coverage':['골밑 후퇴','Drop inside',[[8,16],[16,11]],'M8 13V6l-3 3m3-3 3 3']
};
const tradeoffs={
 'Run and Gun':['피로·실책 ↑','Fatigue & TOs ↑'],
 'Post Up':['반칙 유도','Draw fouls'],
 '2-3 Zone':['외곽 노출','Open threes'],
 '3-2 Zone':['골밑 노출','Exposed paint'],
 'Full Court Press':['피로·반칙 ↑','Fatigue & fouls ↑'],
 'Double Team':['패스에 취약','Open passes']
};
export function callIcon(id,t){
 const [ko,en,markers,path]=plays[id];
 return {risk:tradeoffs[id]?t(...tradeoffs[id]):'',action:t(ko,en),icon:`<svg aria-hidden="true" viewBox="0 0 22 22" shape-rendering="crispEdges"><path fill="#142e39" d="M0 0H22V22H0Z"/><path stroke="#8badb5" d="M7 1H15"/><path fill="none" stroke="#ffca60" stroke-width="1.5" d="${path}"/>${markers.map(([x,y])=>`<rect x="${x-2}" y="${y-2}" width="4" height="4" fill="#aeffe9"/>`).join('')}</svg>`};
}
