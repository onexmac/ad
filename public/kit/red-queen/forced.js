// The whole game from a puzzle's start, white to move at every node, black free to answer anything (standing still
// too), solved backwards: how many moves white needs to win against black's best defence, or -1 when it can't force it.
// Every puzzle must be a forced win from its start (Marcos, 17 Dec: "the puzzle should be independent from black
// logic"), and black defends from this same table (engine.js useTable).
import {moves,apply,solved,isSentry} from './engine.js';
const put=(b,i,t)=>b.slice(0,i)+t+b.slice(i+1);
const wallT=t=>t==='#'||t==='_';
const HORSE=[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]],DIAG=[[1,1],[1,-1],[-1,1],[-1,-1]],CROSS=[[1,0],[-1,0],[0,1],[0,-1]];
// every black answer to a position: stay, a step, a capture (the hero's too)
export function blackAnswers(b,p){
  const W=p.n,H=p.rows||p.n,out=[b];
  for(let f=0;f<b.length;f++){const t=b[f];if(!isSentry(t))continue;const x=f%W,y=(f/W)|0;
    const dirs=t==='n'?HORSE:t==='b'?DIAG:t==='r'?CROSS:[...CROSS,...DIAG];
    for(const [dx,dy] of dirs)for(let k=1;k<(t==='n'?2:Math.max(W,H));k++){const a=x+k*dx,c=y+k*dy;if(a<0||a>=W||c<0||c>=H)break;const i=c*W+a,u=b[i];
      if(wallT(u))break;if(u==='.'){out.push(put(put(b,i,t),f,'.'));continue}
      if(!isSentry(u))out.push(put(put(b,i,t),f,'.'));break}}
  return out;
}
export function forced(start,p,MAX=3e6){
  const id=new Map([[start,0]]),nodes=[start],succ=[];
  for(let k=0;k<nodes.length;k++){
    const b=nodes[k],opts=[];
    if(b.includes('*')||b.includes('@'))for(let f=0;f<b.length;f++){const t=b[f];if(t==='.'||wallT(t)||isSentry(t))continue;
      for(const to of moves(b,p,f)){const a=apply(b,f,to,p);if(solved(a,p)){opts.push(null);continue}
        const kids=[];for(const r of blackAnswers(a,p)){if(!r.includes('*')&&!r.includes('@')){kids.push(-1);break}
          let j=id.get(r);if(j===undefined){if(nodes.length>=MAX)return {N:nodes.length,overflow:true};j=nodes.length;id.set(r,j);nodes.push(r)}kids.push(j)}
        opts.push(kids)}}
    succ.push(opts)}
  // backwards by distance (a bucket queue, 18 Dec; the old sweep went over every node once per move and took ten seconds
  // on the 200's biggest): a node wins in d when one of its moves wins at once or every answer to it already wins in < d
  const N=nodes.length,dist=new Int32Array(N).fill(-1),left=[],par=[],rev=Array.from({length:N},()=>[]),q=[[],[]];
  for(let i=0;i<N;i++)for(const o of succ[i]){if(o===null){q[1].push(i);continue}if(o.includes(-1))continue;
    const ks=[...new Set(o)],k=left.length;left.push(ks.length);par.push(i);for(const j of ks)rev[j].push(k)}
  for(let d=1;d<q.length&&d<=99;d++)for(const i of q[d]){if(dist[i]>=0)continue;dist[i]=d;
    for(const k of rev[i])if(--left[k]===0&&dist[par[k]]<0)(q[d+1]||=[]).push(par[k])}
  return {N,forced:dist[0]>=0?dist[0]:null,dist,nodes,id};
}
// the table black defends from: position (white to move) → moves white still needs, -1 if it can't force the win
export function table(start,p,MAX){const r=forced(start,p,MAX);if(r.overflow)return null;const m=new Map();r.nodes.forEach((b,i)=>m.set(b,r.dist[i]));return m}
