import {think,diff} from './black.js';
export const names={P:'Pawn',R:'Rook',B:'Bishop',N:'Knight',K:'King',Q:'Queen'};
export const isWall=t=>t==='#'||t==='_';
export const isSentry=piece=>piece==='n'||piece==='b'||piece==='r'||piece==='q';
const CROSS=[[1,0],[-1,0],[0,1],[0,-1]],DIAG=[[1,1],[1,-1],[-1,1],[-1,-1]],ALL=[...CROSS,...DIAG],HORSE=[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
// The tray is n squares wide and rows deep (rows defaults to n). Under the 4×4 runs a ledge (Marcos, 16 Dec: the pawn and
// the red square "start always away from below the 4x4"): '_' is ledge wood, no square at all, and nothing crosses it.
const W=p=>p.n, H=p=>p.rows||p.n, wall=t=>t==='#'||t==='_';
export function moves(b,p,from){
  const piece=b[from], n=W(p), h=H(p), x=from%n, y=Math.floor(from/n), type=piece==='*'?p.hero:piece==='@'?'Q':piece, out=[], fw=p.forward||[0,-1];
  const dirs=({P:[fw],R:CROSS,B:DIAG,N:HORSE,K:ALL,Q:ALL})[type]||[];
  const reach=type==='R'||type==='B'||type==='Q'?Math.max(n,h):type==='P'&&onHome(from,p)?3:2;
  for(const [dx,dy] of dirs){
    for(let k=1;k<reach;k++){
      const a=x+k*dx,c=y+k*dy,i=c*n+a;
      if(a<0||a>=n||c<0||c>=h)break;
      if(b[i]==='.'){out.push(i);continue}
      if(type!=='P'&&isSentry(b[i]))out.push(i);   // white takes black too (Marcos, 16 Dec: "white should be able to capture")
      break;
    }
  }
  // the pawn takes as in chess: one square diagonally forward
  if(type==='P')for(const [dx,dy] of fw[0]?[[fw[0],1],[fw[0],-1]]:[[1,fw[1]],[-1,fw[1]]]){
    const a=x+dx,c=y+dy;if(a>=0&&a<n&&c>=0&&c<h&&isSentry(b[c*n+a]))out.push(c*n+a);
  }
  // no shelter: the pawn moves as a chess pawn moves, into danger too, and so does every piece that guards it
  // (Marcos, 16 Dec: "If i move a piece and this will result on my pawn being eaten it should happen")
  return out;
}
// Threat rays are clipped by stones, the ledge and the first occupied square.
// The occupied endpoint is shown as threatened (including a white shield).
export function attackLines(b,p){
  const n=W(p),h=H(p),lines=[];
  for(let from=0;from<b.length;from++){
    const t=b[from];if(!isSentry(t))continue;
    const dirs=t==='n'?HORSE:t==='b'?DIAG:t==='r'?CROSS:ALL,x=from%n,y=(from/n)|0;
    for(const [dx,dy] of dirs){
      const squares=[];
      for(let k=1;k<(t==='n'?2:Math.max(n,h));k++){
        const a=x+k*dx,c=y+k*dy;if(a<0||a>=n||c<0||c>=h)break;
        const i=c*n+a;if(wall(b[i]))break;
        squares.push(i);if(b[i]!=='.')break;
      }
      if(squares.length)lines.push({from,squares});
    }
  }
  return lines;
}
// Reverse ray check for the solver: only the marked piece is constrained.
export function attacked(b,p,square){
  if(square<0||square>=b.length||wall(b[square]))return false;
  const n=W(p),h=H(p),x=square%n,y=(square/n)|0;
  for(const [dx,dy] of HORSE){const a=x+dx,c=y+dy;if(a>=0&&a<n&&c>=0&&c<h&&b[c*n+a]==='n')return true}
  for(const [dx,dy] of ALL){
    for(let k=1;k<Math.max(n,h);k++){
      const a=x+k*dx,c=y+k*dy;if(a<0||a>=n||c<0||c>=h)break;
      const t=b[c*n+a];
      if(t==='.')continue;
      if(t==='q'||(dx&&dy?t==='b':t==='r'))return true;
      break;
    }
  }
  return false;
}
export function onHome(i,p){const [dx,dy]=p.forward||[0,-1],n=W(p),h=H(p),x=i%n,y=Math.floor(i/n);return dx<0?x===n-1:dx>0?x===0:dy>0?y===0:y===h-1}
export function isBackRank(i,p){const [dx,dy]=p.forward||[0,-1],n=W(p),h=H(p),x=i%n,y=Math.floor(i/n);return dx<0?x===0:dx>0?x===n-1:dy>0?y===h-1:y===0}
const put=(b,i,t)=>b.slice(0,i)+t+b.slice(i+1);
export function apply(b,from,to,p){const t=p?.hero==='P'&&b[from]==='*'&&isBackRank(to,p)?'@':b[from];return put(put(b,to,t),from,'.')}
export function solved(b,p){return b[p.goal]===(p.hero==='P'?'@':'*')}
// Rising blocks (Marcos, 17 Dec: "a special square that has the block indented and it starts to glow from the cracks,
// and in the next turn the block appears and kicks any piece that's there ... So those squares become disabled after
// that turn ... And if the block corners the pawn or the queen the puzzle is over"): p.rise lists [square, move]; as
// your move numbered `move` lands, the block comes up there for good and whatever stood on it is kicked off the board.
// Returns the board after it and the squares whose pieces were kicked.
export function rise(b,p,n){const kicked=[];for(const [sq,at] of p.rise||[])if(at===n){if(b[sq]!=='.'&&!isWall(b[sq]))kicked.push(sq);b=put(b,sq,'#')}return {b,kicked}}
// a whole turn: your move, then the blocks due at its number (n), then black's answer
export function turn(b,from,to,p,n){let nb=apply(b,from,to,p);if(solved(nb,p))return nb;if(p.rise)nb=rise(nb,p,n).b;if(lost(nb))return nb;const r=reply(nb,p);return r?r.b:nb}
// Black answers every move (Marcos, 16 Dec: "black pieces attack, they eat pieces per turn"), one move a turn, or it
// stays. It plays as a chess player (black.js; Marcos, 19 Dec: "Material is better that moves ... It needs to think
// like a chess player"): the last pawn or red queen in reach is taken; then material, yours eaten and its own kept; then
// holding your pawn off, covering its lane and standing in its way. It no longer reads a solved table: every puzzle is
// still a forced win against any black (forced.js), and is rated against this one (scripts/red-queen/puzzles).
// With explain, it also says why, and lists what it weighed (the move log, Marcos 17 Dec: "so we can review").
const WV={Q:9,R:5,B:3,N:3,'*':1,'@':1},SV={q:9,r:5,b:3,n:3},NAME={q:'queen',r:'rook',b:'bishop',n:'knight',Q:'queen',R:'rook',B:'bishop',N:'knight','*':'pawn','@':'red queen'};
export const lost=b=>!b.includes('*')&&!b.includes('@');
export const square=(i,p)=>'abcd'[i%W(p)]+(H(p)-Math.floor(i/W(p)));
// the solved table black once read its defence from; kept as a no-op for the callers that still hand it one
export function useTable(){}
export function reply(b,p,explain=false){
  const hero=Math.max(b.indexOf('*'),b.indexOf('@'));if(hero<0||!/[nbrq]/.test(b))return null;
  const r=think(b,p);
  const options=explain?r.scores.slice(0,5).map(([nb,v])=>{if(nb===b)return {move:'stay',score:Math.round(v)};const d=diff(b,nb);return {move:`${b[d.from]}${square(d.from,p)}-${square(d.to,p)}`,score:Math.round(v)}}):undefined;
  if(r.b===b)return explain?{none:true,why:whyStay(b,p,r),options}:null;
  const {from,to}=diff(b,r.b),took=b[to],isHero=took==='*'||took==='@';
  const out={b:r.b,from,to,hero:isHero,quiet:!WV[took],threat:!isHero&&attacked(r.b,p,hero)};
  if(explain){out.why=whyMove(b,p,out);out.options=options}
  return out;
}
// how long black holds your piece off, in your moves, as black reads the board: the pawn's cheapest way to the far edge
// and the red queen's way back down. The pawn steps straight on into empty squares and takes black pieces on its
// forward diagonals (Marcos, 17 Dec: "Is not logic for black to put a piece diagonally from white pawn": a black piece
// there is a free step for the pawn, so black never parks one there). A square black covers costs more, a black piece
// the pawn could take but black would take back is no way through, and a white piece in the way must move first.
export function hold(b,p){
  const hero=Math.max(b.indexOf('*'),b.indexOf('@'));if(hero<0)return 99;
  const now=attacked(b,p,hero)?1:0;
  if(b[hero]==='@')return now+queenWay(b,p,hero);
  const n=W(p),h=H(p),[fx,fy]=p.forward||[0,-1],dist=new Array(b.length).fill(Infinity),done=new Uint8Array(b.length);
  dist[hero]=0;let best=Infinity;
  for(;;){
    let i=-1,d=Infinity;for(let k=0;k<b.length;k++)if(!done[k]&&dist[k]<d){d=dist[k];i=k}
    if(i<0||d>=best)break;done[i]=1;
    const x=i%n,y=(i/n)|0;
    if(isBackRank(i,p)&&i!==hero||(isBackRank(i,p)&&i===hero)){best=Math.min(best,d+queenWay(b,p,i,i===hero?null:'@'));continue}
    const go=(j,c)=>{if(d+c<dist[j])dist[j]=d+c};
    const fx1=x+fx,fy1=y+fy;
    if(fx1>=0&&fx1<n&&fy1>=0&&fy1<h){const j=fy1*n+fx1,t=b[j];
      if(t==='.')go(j,attacked(b,p,j)?3:1);
      else if(!wall(t)&&!isSentry(t))go(j,attacked(b,p,j)?4:2);          // your own piece: it moves first
      else if(isSentry(t)){const c=clear(b,p,j);if(c<Infinity)go(j,c+2)}  // a black piece: one of yours comes and takes it, then steps off
      if(t==='.'&&onHome(i,p)){const x2=x+2*fx,y2=y+2*fy;if(x2>=0&&x2<n&&y2>=0&&y2<h){const k2=y2*n+x2;if(b[k2]==='.')go(k2,attacked(b,p,k2)?3:1)}}}
    for(const s of [-1,1]){const ax=fx?x+fx:x+s,ay=fx?y+s:y+fy;if(ax<0||ax>=n||ay<0||ay>=h)continue;const j=ay*n+ax;
      if(isSentry(b[j]))go(j,attacked(b,p,j)?6:1)}                         // a capture: free unless black takes back
  }
  return now+(best===Infinity?20:best);
}
// how many of your moves it takes to take the black piece on j with one of your other pieces: walk there, then take.
// A black piece in front of the pawn is no wall: it holds only until one of your pieces reaches it (Marcos, 17 Dec, on
// Decoy: "Why wouldn't black take here?" The knight kept its square over a bishop, as if the cork were for good, when
// your knight was one move from taking it.)
function clear(b,p,j){
  let best=Infinity;
  for(let f=0;f<b.length;f++){const t=b[f];if(!/[RBNQ]/.test(t))continue;
    const seen=new Map([[f,0]]),q=[f];
    for(let k=0;k<q.length;k++){const s=q[k],d=seen.get(s);if(d+1>=best||d>=4)break;
      const nb=s===f?b:put(put(b,s,t),f,'.');
      for(const to of moves(nb,p,s)){if(to===j){best=Math.min(best,d+1);break}if(nb[to]==='.'&&!seen.has(to)){seen.set(to,d+1);q.push(to)}}}}
  return best;
}
// the queen's way to the red square: rook and bishop lines through empty squares, taking a black piece ends a line,
// white pieces in the way are walls; a square black covers costs one more
function queenWay(b,p,from){
  if(from===p.goal)return 0;
  const n=W(p),h=H(p),seen=new Map([[from,0]]),q=[from];
  for(let k=0;k<q.length;k++){const i=q[k],d=seen.get(i),x=i%n,y=(i/n)|0;
    for(const [dx,dy] of ALL)for(let s=1;;s++){const a=x+s*dx,c=y+s*dy;if(a<0||a>=n||c<0||c>=h)break;const j=c*n+a,t=b[j];
      if(wall(t)&&j!==p.goal)break;if(t!=='.'&&!isSentry(t)&&j!==p.goal)break;
      if(!seen.has(j)){const cost=d+1+(attacked(b,p,j)?1:0);if(j===p.goal)return cost;seen.set(j,cost);q.push(j)}
      if(t!=='.')break}}
  return 4;
}
// what black was after, in a line for the move log
function whyMove(b,p,m){
  const at=`the ${NAME[b[m.from]]} ${square(m.from,p)}→${square(m.to,p)}`,nb=m.b,bits=[];
  if(m.hero)return `${at}: takes your ${NAME[b[m.to]]}`;
  if(!m.quiet)bits.push(`takes your ${NAME[b[m.to]]}`+(whiteSees(nb,p,m.to)?', though you can take it back':''));
  const h0=hold(b,p),h1=hold(nb,p);
  if(h1>h0)bits.push(h1-h0>=5?'shuts your pawn\'s way':`holds your pawn off ${h1-h0} more move${h1-h0>1?'s':''}`);
  if(m.threat)bits.push('threatens your piece');
  if(m.to===p.goal)bits.push('blocks the red square');
  if(!bits.length)bits.push(whiteSees(b,p,m.from)?'gets out of reach':'covers your pawn\'s way');
  return `${at}: ${bits.join(', ')}`;
}
function whyStay(b,p,r){
  if(r.scores.length<2)return 'black stays: it has no move';
  const onGoal=isSentry(b[p.goal])?`, the ${NAME[b[p.goal]]} keeps the red square`:'';
  return `black stays${onGoal}: its pieces already hold what they can, and any move would cost it more`;
}
// is this square covered by a white piece (the pawn covers its two forward diagonals)
export function whiteSees(b,p,sq){
  const n=W(p),h=H(p),x=sq%n,y=(sq/n)|0,fw=p.forward||[0,-1];
  for(const [dx,dy] of HORSE){const a=x+dx,c=y+dy;if(a>=0&&a<n&&c>=0&&c<h&&b[c*n+a]==='N')return true}
  for(const [dx,dy] of ALL){
    for(let k=1;k<Math.max(n,h);k++){
      const a=x+k*dx,c=y+k*dy;if(a<0||a>=n||c<0||c>=h)break;
      const t=b[c*n+a];if(t==='.')continue;
      if(t==='Q'||t==='@'||(dx&&dy?t==='B':t==='R'))return true;
      break;
    }
  }
  const back=fw[0]?[[-fw[0],1],[-fw[0],-1]]:[[1,-fw[1]],[-1,-fw[1]]];
  for(const [dx,dy] of back){const a=x+dx,c=y+dy;if(a>=0&&a<n&&c>=0&&c<h&&b[c*n+a]==='*')return true}
  return false;
}
// a whole turn: your move, then black's answer
export function step(b,from,to,p){const nb=apply(b,from,to,p);if(solved(nb,p))return nb;const r=reply(nb,p);return r?r.b:nb}
export function stuck(b,p){if(lost(b))return true;for(let f=0;f<b.length;f++){const t=b[f];if(t==='.'||wall(t)||isSentry(t))continue;if(moves(b,p,f).length)return false}return true}

function lowerBound(b,p){
  if(p.hero!=='P')return 0;
  const n=W(p),h=H(p),{goal}=p,q=b.indexOf('@');
  if(q>=0){
    if(q===goal)return 0;
    const dx=Math.abs(q%n-goal%n),dy=Math.abs(Math.floor(q/n)-Math.floor(goal/n));
    return !dx||!dy||dx===dy?1:2;
  }
  const i=b.indexOf('*'),[dx,dy]=p.forward||[0,-1],x=i%n,y=Math.floor(i/n);
  const steps=dx<0?x:dx>0?n-1-x:dy<0?y:h-1-y;
  const end=i+steps*(dx+n*dy),a=Math.abs(end%n-goal%n),c=Math.abs(Math.floor(end/n)-Math.floor(goal/n));
  let blockers=0;
  for(let k=1;k<=steps;k++)if(b[i+k*(dx+n*dy)]!=='.')blockers++;
  let targetAhead=false;for(let k=1;k<=steps;k++)if(i+k*(dx+n*dy)===goal)targetAhead=true;
  if(!targetAhead&&goal!==i&&b[goal]!=='.')blockers++;
  return steps-(steps>=2&&onHome(i,p)?1:0)+blockers+(end===goal?0:!a||!c||a===c?1:2);
}
export function route(start,p,max=90000){
  if(solved(start,p))return [];
  const prev=new Map([[start,null]]), cost=new Map([[start,0]]), queue=[];
  const before=(a,b)=>a.f<b.f||(a.f===b.f&&a.g>b.g);
  function push(node){
    let i=queue.push(node)-1;
    while(i){let j=(i-1)>>1;if(!before(node,queue[j]))break;queue[i]=queue[j];i=j}
    queue[i]=node;
  }
  function pop(){
    const top=queue[0],node=queue.pop();
    if(queue.length){let i=0;while(i*2+1<queue.length){let j=i*2+1;if(j+1<queue.length&&before(queue[j+1],queue[j]))j++;if(!before(queue[j],node))break;queue[i]=queue[j];i=j}queue[i]=node}
    return top;
  }
  const est=/[nbrq]/.test(start)?()=>0:b=>lowerBound(b,p);
  push({b:start,g:0,f:est(start)});
  for(let tries=0;queue.length&&tries<max;tries++){
    const {b,g}=pop();
    if(g!==cost.get(b)||lost(b))continue;
    if(solved(b,p)){
      const path=[];let state=b;
      while(prev.get(state)){const [old,f,t]=prev.get(state);path.push([f,t]);state=old}
      return path.reverse();
    }
    for(let from=0;from<b.length;from++){
      if(b[from]==='.'||wall(b[from])||isSentry(b[from]))continue;
      for(const to of moves(b,p,from)){
        const next=step(b,from,to,p),g2=g+1;
        if((cost.get(next)??Infinity)<=g2)continue;
        cost.set(next,g2);prev.set(next,[b,from,to]);
        push({b:next,g:g2,f:g2+est(next)});
      }
    }
  }
  return null;
}
