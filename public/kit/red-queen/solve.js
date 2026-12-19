// Eva's hint and the puzzle targets: your best material win (Marcos, 17 Dec: "if I can eat all the blacks and don't suffer any losses the better for me"):
// the most material kept and taken, in points (knight and bishop 3, rook 5, queen 9, a pawn 1; Marcos, 19 Dec: material
// counts points, not pieces), then the fewest moves, against black as it plays (engine.js reply). Dijkstra on
// points lost*100+moves; a win scores (points lost + black points left)*100 + moves, and the search stops once nothing
// left in the queue can beat the best win.
import {moves,turn,solved,lost,isSentry} from './engine.js';
const PTS={Q:9,R:5,B:3,N:3,'*':1,'@':1,q:9,r:5,b:3,n:3};
const count=re=>b=>{let k=0;for(const t of b)if(re.test(t))k++;return k},pts=re=>b=>{let k=0;for(const t of b)if(re.test(t))k+=PTS[t];return k};
const blacks=count(/[nbrq]/),whites=count(/[RBNQ*@]/),blackPts=pts(/[nbrq]/),whitePts=pts(/[RBNQ*@]/);   // pawns too: a puzzle may start with up to three
export function material(start,p,cap=3000000){
  // with rising blocks a position is also the move it is at (p.count0 is the move the search starts from), until the last
  // block is up; the cost's last two digits are the moves made
  const last=Math.max(0,...(p.rise||[]).map(r=>r[1])),c0=p.count0|0,K=(b,c)=>p.rise?b+'|'+Math.min(c0+c%100,last):b;
  const best=new Map([[K(start,0),0]]),prev=new Map([[K(start,0),null]]),heap=[[0,start]];let win=null;
  const push=x=>{heap.push(x);let i=heap.length-1;while(i){const j=(i-1)>>1;if(heap[j][0]<=x[0])break;heap[i]=heap[j];i=j}heap[i]=x};
  const pop=()=>{const top=heap[0],x=heap.pop();if(heap.length){let i=0;for(;;){let j=i*2+1;if(j>=heap.length)break;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[j][0]>=x[0])break;heap[i]=heap[j];i=j}heap[i]=x}return top};
  while(heap.length&&best.size<cap){
    const [c,b]=pop(),k=K(b,c);if(c!==best.get(k))continue;if(win&&c>=win.score)break;
    if(solved(b,p)){const score=c+blackPts(b)*100;if(!win||score<win.score)win={score,k};continue}
    if(lost(b))continue;
    for(let f=0;f<b.length;f++){const t=b[f];if(t==='.'||t==='#'||t==='_'||isSentry(t))continue;
      for(const to of moves(b,p,f)){const nb=turn(b,f,to,p,c0+c%100+1);if(lost(nb))continue;const nc=c+(whitePts(b)-whitePts(nb))*100+1,nk=K(nb,nc);
        if(nc<(best.get(nk)??Infinity)){best.set(nk,nc);prev.set(nk,[k,f,to]);push([nc,nb])}}}
  }
  if(!win)return null;
  const path=[];let s=win.k;while(prev.get(s)){const [o,f,t]=prev.get(s);path.push([f,t]);s=o}
  const end=win.k.split('|')[0];
  const lostN=whites(start)-whites(end),taken=blacks(start)-blacks(end);
  return {taken,lost:lostN,balance:taken-lostN,moves:path.length,path:path.reverse(),seen:best.size};
}
