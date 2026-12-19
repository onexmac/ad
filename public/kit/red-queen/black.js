// Black plays as a chess player (Marcos, 19 Dec: "Material is better that moves. If it stays it gets to eat a piece! It
// needs to think like a chess player ... For black idea is to beat the other side, and if it can't then eat the most
// material, blocking or guarding squares it's also a good tactic since it doesn't allow white to win").
// A short search, black, white, black, white, then a reading of the board from black's side: taking the last pawn or red
// queen wins; then material, white's eaten and its own kept; then how long the pawn is held off, the squares of its lane
// black covers, a piece standing in front of it, and how free black's pieces are. The weights were trained against the
// perfect black (the whole game solved), which it matches on 97–98% of its moves, in a few milliseconds and with no
// table to build (research, 19 Dec). The puzzles are still proved forced wins against any black (forced.js).
import {moves,apply,solved,lost,attacked,hold,whiteSees,isSentry} from './engine.js';
import {blackAnswers} from './forced.js';
export const WEIGHTS={eat:160,keep:100,pawn:400,hold:25,guard:25,block:20,mob:2,bite:.6,loss:500,depth:4};
const W=WEIGHTS,WIN=1e6,WV={Q:9,R:5,B:3,N:3,'*':1,'@':1},BV={q:9,r:5,b:3,n:3};
const heroes=b=>{let h=0;for(const t of b)if(t==='*'||t==='@')h++;return h};
const matW=b=>{let m=0;for(const t of b)if(t!=='*'&&t!=='@')m+=WV[t]||0;return m};
const matB=b=>{let m=0;for(const t of b)m+=BV[t]||0;return m};
// the puzzle being played: its start's material is what eaten and kept count from; its readings are kept while it lasts
let P=null,W0=0,B0=0,H0=0;const tt=new Map(),evals=new Map();
function init(p){if(P===p)return;P=p;W0=matW(p.start);B0=matB(p.start);H0=heroes(p.start);evals.clear()}
function whiteMoves(b,p){const out=[];for(let f=0;f<b.length;f++){if(!/[RBNQ*@]/.test(b[f]))continue;for(const to of moves(b,p,f))out.push(apply(b,f,to,p))}return out}
// the pawn's lane: the squares straight ahead of each pawn up to a wall, and the red square
function lane(b,p){const out=[],n=p.n,h=p.rows||p.n,[fx,fy]=p.forward||[0,-1];
  for(let i=0;i<b.length;i++)if(b[i]==='*'){let x=i%n,y=(i/n)|0;for(;;){x+=fx;y+=fy;if(x<0||x>=n||y<0||y>=h)break;const j=y*n+x;if(b[j]==='#'||b[j]==='_')break;out.push(j)}}
  out.push(p.goal);return out}
function inFront(b,p){const n=p.n,h=p.rows||p.n,[fx,fy]=p.forward||[0,-1];let k=0;
  for(let i=0;i<b.length;i++)if(b[i]==='*'){const x=i%n+fx,y=((i/n)|0)+fy;if(x>=0&&x<n&&y>=0&&y<h&&BV[b[y*n+x]])k++}return k}
// the board from black's side, black to move
function evaluate(b,p){
  const hit=evals.get(b);if(hit!==undefined)return hit;
  const v=read(b,p);if(evals.size>4e5)evals.clear();evals.set(b,v);return v}
function read(b,p){
  if(lost(b))return WIN;
  const hn=heroes(b);let s=W.eat*(W0-matW(b))+W.keep*matB(b)+W.pawn*(H0-hn);
  if(solved(b,p))return s-W.loss;
  for(let i=0;i<b.length;i++)if((b[i]==='*'||b[i]==='@')&&attacked(b,p,i))return hn===1?WIN/2:s+W.pawn*.9;
  s+=W.hold*Math.min(hold(b,p),12);
  let g=0;for(const j of lane(b,p))if(b[j]==='.'&&attacked(b,p,j))g++;
  s+=W.guard*g+W.block*inFront(b,p);
  let bite=0;for(let i=0;i<b.length;i++){const t=b[i];if(WV[t]&&t!=='*'&&t!=='@'&&!BV[t]&&attacked(b,p,i))bite=Math.max(bite,WV[t]*(whiteSees(b,p,i)?.2:1))}
  s+=W.bite*W.eat*bite;
  if(W.mob)s+=W.mob*(blackAnswers(b,p).length-1);
  return s}
const order=(b,list)=>{const m0=matW(b)+matB(b)*.01;return list.map(x=>[x,matW(x)+matB(x)*.01-m0]).sort((a,c)=>a[1]-c[1]).map(x=>x[0])};
function bNode(b,p,d,alpha,beta){
  if(lost(b))return WIN+d;if(d<=0)return evaluate(b,p);
  const key=d+b,hit=tt.get(key);if(hit!==undefined)return hit;
  let best=-Infinity;
  for(const nb of order(b,blackAnswers(b,p))){const v=wNode(nb,p,d-1,alpha,beta);if(v>best)best=v;if(best>alpha)alpha=best;if(alpha>=beta)break}
  if(best>-Infinity&&best<beta)tt.set(key,best);
  return best}
function wNode(b,p,d,alpha,beta){
  if(lost(b))return WIN+d;
  const kids=whiteMoves(b,p);if(!kids.length)return evaluate(b,p);
  let best=Infinity;
  for(const nb of order(b,kids)){let v;
    if(solved(nb,p))v=W.eat*(W0-matW(nb))+W.keep*matB(nb)+W.pawn*(H0-heroes(nb))-W.loss-d;
    else if(lost(nb))v=WIN;else v=bNode(nb,p,d-1,alpha,beta);
    if(v<best)best=v;if(best<beta)beta=best;if(alpha>=beta)break}
  return best}
// black's move: the board after it (the same board when it stays), and every answer it weighed, best first
const memo=new Map();
export function think(b,p){
  init(p);const key=p.goal+':'+b,m=memo.get(key);if(m)return m;
  tt.clear();
  const kids=blackAnswers(b,p);let out=null;
  for(const nb of kids)if(lost(nb)){out={b:nb,scores:[[nb,WIN]]};break}
  if(!out){const scores=[];let best=-Infinity,pick=b;
    for(const nb of order(b,kids)){const v=wNode(nb,p,W.depth-1,-Infinity,Infinity);scores.push([nb,v]);if(v>best+1e-9){best=v;pick=nb}}
    scores.sort((x,y)=>y[1]-x[1]);out={b:pick,scores}}
  if(memo.size>2e5)memo.clear();memo.set(key,out);return out}
// which piece went where between two boards
export function diff(b,nb){let from=-1,to=-1;for(let i=0;i<b.length;i++)if(b[i]!==nb[i]){if(nb[i]==='.')from=i;else to=i}return {from,to}}
export {WV,BV,isSentry};
