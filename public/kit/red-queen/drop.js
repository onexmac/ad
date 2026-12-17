// Where a dragged piece lands. The piece is drawn lifted above the finger, its foot (the middle of its base) at
// (x, y - lift), and the square under that foot is the one aimed at: what you see is what you drop on.
// The first set aimed half a square above the foot it drew, so a foot set in the top half of a square
// aimed at the square behind it, usually taken, and the move was refused (Marcos, 16 Dec: "sometimes users
// miss the mark").
// the tray is n squares across and rows deep (the ledge under the 4×4 is its last row)
export function squareAt(bounds,n,rows,x,y) {
 const w=bounds.width/n,h=bounds.height/rows,c=Math.floor((x-bounds.left)/w),r=Math.floor((y-bounds.top)/h);
 return c<0||r<0||c>=n||r>=rows?-1:r*n+c;
}
// On a touchscreen the finger hides about a square above where it touches (Marcos, 16 Dec: "take into account the
// finger blind spot"), so there the piece and the square it aims at ride a full square above the fingertip;
// with a mouse the pointer hides nothing and the piece sits closer.
let touch=true;
export const setTouch=v=>{touch=v};
export const liftFor=(bounds,n)=>{const c=bounds.width/n;return touch?Math.max(64,Math.min(108,c*1.08)):Math.max(24,Math.min(56,c*.62))};
// What the player means, not only where the piece ends up (Marcos, 16 Dec: "pushing up the pawn should be smart to
// assume that it wants to go on the next square. Be smart on positioning"). A drag is read as a move: how far the
// pointer has gone from where it pressed, in squares, compared with every legal move of the piece. The nearest wins,
// so a short push up is one square and a longer one is two; a push past the end of a line takes the line's end. The
// lift (the piece drawn above the finger) only moves the picture, never the move: the foot and the finger travel
// together. A drag that matches no legal move goes home.
export function landing(bounds,n,rows,state,legal,x,y,origin,sx,sy){
 const w=bounds.width/n,h=bounds.height/rows,vx=(x-sx)/w,vy=(y-sy)/h,len=Math.hypot(vx,vy);
 if(len<.22||!legal.length)return {target:-1,aim:-1};
 const ox=origin%n,oy=Math.floor(origin/n);
 // a legal move counts when the drag points its way (within about 28°); of those, the one whose length is nearest
 // how far the drag has gone along it. Nudges round up to the first square, flings past a line's end take the end.
 let best=-1,sBest=Infinity;
 for(const i of legal){
  const mx=i%n-ox,my=Math.floor(i/n)-oy,ml=Math.hypot(mx,my),along=(vx*mx+vy*my)/ml;
  if(along/len<.88)continue;
  const s=Math.abs(along-ml);
  if(s<sBest-1e-6||(Math.abs(s-sBest)<1e-6&&ml<Math.hypot(best%n-ox,Math.floor(best/n)-oy))){best=i;sBest=s}
 }
 if(best>=0)return {target:best,aim:best};
 // nothing meant: show the square the foot is over as a no, if it's a square at all
 const aim=squareAt(bounds,n,rows,x,y-liftFor(bounds,n));
 return {target:-1,aim:aim===origin||legal.includes(aim)?-1:aim};
}
