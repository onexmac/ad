// Gambit core: pieces (paper and glass), the rules, the casual bot Keres, and the view every layout shares.
// Layouts (a-d.html) bring their own markup; ids they leave out are skipped.
const SH={p:'<circle cx="50" cy="33" r="13"/><path d="M39 50Q50 43 61 50L65 78H35Z"/>',
 r:'<path d="M31 20h9v7h5v-7h10v7h5v-7h9v18q0 3-3 3H34q-3 0-3-3Z"/><path d="M36 41h28l3 37H33Z"/>',
 n:'<path d="M33 78C32 66 36 60 42 55C36 56 30 54 28 49C27 45 30 42 33 40L46 27L48 16L56 25C68 29 74 42 72 56L70 78Z"/>',
 b:'<circle cx="50" cy="15" r="5.5"/><path d="M50 20C62 30 66 42 60 54H40C34 42 38 30 50 20Z"/><rect x="36" y="53" width="28" height="7" rx="3.5"/><path d="M42 60H58L64 78H36Z"/>',
 q:'<circle cx="27" cy="28" r="5"/><circle cx="50" cy="20" r="5"/><circle cx="73" cy="28" r="5"/><path d="M27 30L37 50L50 22L63 50L73 30L66 62H34Z"/><path d="M35 62H65L67 78H33Z"/>',
 k:'<rect x="46.5" y="8" width="7" height="20" rx="2"/><rect x="40" y="13" width="20" height="7" rx="2"/><path d="M33 34Q50 25 67 34L60 58H40Z"/><rect x="36" y="56" width="28" height="7" rx="3.5"/><path d="M40 63H60L64 78H36Z"/>'};
const BASE='<rect x="24" y="76" width="52" height="12" rx="6"/>';
const CUT={n:'<circle cx="47" cy="36" r="2.6"/>',b:'<path d="M53 30L46 41" stroke-width="3.2" stroke-linecap="round"/>'};
// Paper: one gradient across the whole piece (user space, so overlapping parts never seam), folded down the middle.
// Glass: a light rim drawn as one union, smoke body, the same fold. Marcos, 6 Dec: the fold on both, paper and glass.
// Selected: the body turns red. Layers with alpha use group opacity, so they never double up where parts overlap.
function glyph(t,s){
  const g=SH[t]+BASE,c=s==='w'?'#1c1c21':'#e4e4ea',cut=CUT[t]?'<g class="cut" fill="'+c+'" stroke="'+c+'">'+CUT[t]+'</g>':'';
  return '<svg viewBox="0 0 100 100" aria-hidden="true">'+(s==='w'
    ?'<g class="body" fill="url(#gP)">'+g+'</g><g opacity=".07" clip-path="url(#cR)"><g fill="#000">'+g+'</g></g>'
    :'<g class="rim" opacity=".5" fill="#fff" stroke="#fff" stroke-width="3.2" stroke-linejoin="round">'+g+'</g><g class="body" fill="url(#gG)">'+g+'</g><g opacity=".26" clip-path="url(#cR)"><g fill="#000">'+g+'</g></g>')+cut+'</svg>';
}
const VAL={p:1,n:3,b:3,r:5,q:9,k:0}, ORDER='pnbrq', FL='abcdefgh';
const KN=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],KG=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const DI=[[-1,-1],[-1,1],[1,-1],[1,1]],OR=[[-1,0],[1,0],[0,-1],[0,1]];
const inb=(r,c)=>r>=0&&r<8&&c>=0&&c<8, sqn=i=>FL[i&7]+(8-(i>>3)), other=s=>s==='w'?'b':'w';
let uid=0;
function start(){
  const b=Array(64).fill(null), back='rnbqkbnr';
  for(let c=0;c<8;c++){b[c]={id:++uid,t:back[c],s:'b'};b[8+c]={id:++uid,t:'p',s:'b'};b[48+c]={id:++uid,t:'p',s:'w'};b[56+c]={id:++uid,t:back[c],s:'w'};}
  return {b,turn:'w',cr:{K:1,Q:1,k:1,q:1},ep:-1,last:null,cap:null};
}
function attacked(b,sq,by){
  const r=sq>>3,c=sq&7,pr=by==='w'?r+1:r-1;
  for(const dc of[-1,1])if(inb(pr,c+dc)){const p=b[pr*8+c+dc];if(p&&p.s===by&&p.t==='p')return true;}
  for(const[dr,dc]of KN){const R=r+dr,C=c+dc;if(inb(R,C)){const p=b[R*8+C];if(p&&p.s===by&&p.t==='n')return true;}}
  for(const[dr,dc]of KG){const R=r+dr,C=c+dc;if(inb(R,C)){const p=b[R*8+C];if(p&&p.s===by&&p.t==='k')return true;}}
  for(const[dirs,a]of[[DI,'b'],[OR,'r']])for(const[dr,dc]of dirs){let R=r+dr,C=c+dc;
    while(inb(R,C)){const p=b[R*8+C];if(p){if(p.s===by&&(p.t===a||p.t==='q'))return true;break;}R+=dr;C+=dc;}}
  return false;
}
const kingSq=(b,s)=>b.findIndex(p=>p&&p.t==='k'&&p.s===s);
const inCheck=(st,s)=>attacked(st.b,kingSq(st.b,s),other(s));
function pseudo(st){
  const b=st.b,s=st.turn,opp=other(s),o=[];
  for(let i=0;i<64;i++){const p=b[i];if(!p||p.s!==s)continue;const r=i>>3,c=i&7;
    if(p.t==='p'){const d=s==='w'?-1:1,r1=r+d,end=s==='w'?0:7;
      if(inb(r1,c)&&!b[r1*8+c]){o.push({f:i,t:r1*8+c,pr:r1===end});const r2=r+2*d;if(r===(s==='w'?6:1)&&!b[r2*8+c])o.push({f:i,t:r2*8+c,dbl:1});}
      for(const dc of[-1,1]){const C=c+dc;if(!inb(r1,C))continue;const j=r1*8+C;
        if(b[j]&&b[j].s===opp)o.push({f:i,t:j,pr:r1===end});else if(j===st.ep)o.push({f:i,t:j,ep:1});}
    }else if(p.t==='n'||p.t==='k'){
      for(const[dr,dc]of p.t==='n'?KN:KG){const R=r+dr,C=c+dc;if(!inb(R,C))continue;const j=R*8+C;if(!b[j]||b[j].s===opp)o.push({f:i,t:j});}
      if(p.t==='k'&&i===(s==='w'?60:4)&&!attacked(b,i,opp)){const K=s==='w'?'K':'k',Q=s==='w'?'Q':'q';
        if(st.cr[K]&&!b[i+1]&&!b[i+2]&&b[i+3]&&b[i+3].t==='r'&&!attacked(b,i+1,opp)&&!attacked(b,i+2,opp))o.push({f:i,t:i+2,ca:'k'});
        if(st.cr[Q]&&!b[i-1]&&!b[i-2]&&!b[i-3]&&b[i-4]&&b[i-4].t==='r'&&!attacked(b,i-1,opp)&&!attacked(b,i-2,opp))o.push({f:i,t:i-2,ca:'q'});}
    }else{for(const[dr,dc]of p.t==='b'?DI:p.t==='r'?OR:DI.concat(OR)){let R=r+dr,C=c+dc;
      while(inb(R,C)){const j=R*8+C;if(b[j]){if(b[j].s===opp)o.push({f:i,t:j});break;}o.push({f:i,t:j});R+=dr;C+=dc;}}}
  }
  return o;
}
function make(st,m){
  const b=st.b.slice(),p=b[m.f],s=p.s;let cap=b[m.t];
  b[m.t]=m.pr?{id:p.id,t:'q',s}:p;b[m.f]=null;
  if(m.ep){const j=m.t+(s==='w'?8:-8);cap=b[j];b[j]=null;}
  if(m.ca==='k'){b[m.f+1]=b[m.f+3];b[m.f+3]=null;}
  if(m.ca==='q'){b[m.f-1]=b[m.f-4];b[m.f-4]=null;}
  const cr={...st.cr};if(p.t==='k'){if(s==='w')cr.K=cr.Q=0;else cr.k=cr.q=0;}
  for(const[q,k]of[[63,'K'],[56,'Q'],[7,'k'],[0,'q']])if(m.f===q||m.t===q)cr[k]=0;
  return {b,turn:other(s),cr,ep:m.dbl?(m.f+m.t)/2:-1,last:m,cap:cap||null};
}
const legal=st=>pseudo(st).filter(m=>!inCheck(make(st,m),st.turn));
function san(st,m){
  const p=st.b[m.f];let s;
  if(m.ca)s=m.ca==='k'?'O-O':'O-O-O';
  else{const cap=st.b[m.t]||m.ep;
    s=p.t==='p'?(cap?FL[m.f&7]:''):p.t.toUpperCase();
    if(p.t!=='p'){const tw=legal(st).filter(o=>o.t===m.t&&o.f!==m.f&&st.b[o.f].t===p.t);
      if(tw.length)s+=tw.some(o=>(o.f&7)===(m.f&7))?8-(m.f>>3):FL[m.f&7];}
    s+=(cap?'x':'')+sqn(m.t)+(m.pr?'=Q':'');}
  const ns=make(st,m);if(inCheck(ns,ns.turn))s+=legal(ns).length?'+':'#';
  return s;
}
function choose(st){
  const s=st.turn,opp=other(s);let best=null,bs=-1e9;
  for(const m of legal(st)){const p=st.b[m.f],ns=make(st,m);
    let sc=(ns.cap?VAL[ns.cap.t]*10:0)+(m.pr?80:0)+(m.ca?2:0)-(p.t==='k'&&!m.ca?2.5:0);
    if(attacked(ns.b,m.t,opp))sc-=VAL[m.pr?'q':p.t]*9*(attacked(ns.b,m.t,s)?.6:1);
    if(inCheck(ns,opp))sc+=legal(ns).length?2:1000;
    const r=m.t>>3,c=m.t&7;sc+=(3.5-Math.abs(3.5-c))*.3+(3.5-Math.abs(3.5-r))*.3+Math.random()*1.5;
    if(sc>bs){bs=sc;best=m;}}
  return best;
}
// A middlegame to look at: tap Keres's king. A closed Ruy Lopez with the centre traded off.
const MID='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7 Nbd2 cxd4 cxd4 Nc6 Nb3 a5 Be3 a4 Nbd2 Bd7 Rc1 Qb7 Qe2 Rfe8 Bd3 exd4 Nxd4 Nxd4 Bxd4';
// ---- view: every piece is one element, carried between the board and the hands ----
const $=id=>document.getElementById(id), app=document.querySelector('.app');
const txt=(id,v)=>{const e=$(id);if(e)e.textContent=v;};
const on=(id,ev,f)=>{const e=$(id);if(e)e.addEventListener(ev,f);};
const board=$('board'),sqs=$('sqs'),boxes={board:$('pcs'),me:$('meHand'),opp:$('oppHand')};
const sqEls=[],els=new Map(),backs={};
for(let i=0;i<64;i++){const e=document.createElement('div');sqs.appendChild(e);sqEls.push(e);}
for(const k of['me','opp']){const e=document.createElement('span');e.className='none';e.textContent=boxes[k].dataset.none||'No captures yet';boxes[k].appendChild(e);backs[k]=e;}
if($('oppAv'))$('oppAv').innerHTML=glyph('k','b');
if($('meAv'))$('meAv').innerHTML=glyph('k','w');
let S,hist,moves,sel,opts,over,clock,ticking,botT=0,busy,nagT=0;
const kkOn={m:false,p:false,s:false},kkAny=()=>kkOn.m||kkOn.p||kkOn.s;
function reset(){clearTimeout(botT);uid=0;S=start();hist=[];moves=[];sel=-1;opts=[];over=null;clock={w:300,b:300};ticking=false;busy=false;
  for(const e of els.values())e.remove();els.clear();render(false);}
function middlegame(){
  clearTimeout(botT);busy=false;uid=0;let st=start();const h=[],mv=[];
  for(const t of MID.split(' ')){const m=legal(st).find(x=>san(st,x).replace(/[+#]/g,'')===t);if(!m)break;mv.push(san(st,m));h.push(st);st=make(st,m);}
  S=st;hist=h;moves=mv;sel=-1;opts=[];over=null;clock={w:171,b:204};ticking=true;
  if(S.turn==='b'){busy=true;botT=setTimeout(()=>{busy=false;const b=choose(S);if(b)play(b);},700);}
  render();
}
function want(){
  const q=board.clientWidth/8,w=new Map();
  S.b.forEach((p,i)=>{if(p)w.set(p.id,{p,box:'board',x:(i&7)*q,y:(i>>3)*q,s:q,z:S.last&&S.last.t===i?4:2,i});});
  const caps={w:[],b:[]};for(const st of hist.concat([S]))if(st.cap)caps[other(st.turn)].push(st.cap);
  for(const[s,k]of[['w','me'],['b','opp']]){const H=boxes[k],m=H.clientHeight,n=caps[s].length,step=n>1?Math.min(m*.55,(H.clientWidth-m)/(n-1)):0;
    backs[k].style.opacity=n?0:1;caps[s].forEach((p,j)=>w.set(p.id,{p,box:k,x:step*j,y:0,s:m,z:j+2,i:-1}));}
  return w;
}
const still=e=>{e.style.transition='none';requestAnimationFrame(()=>requestAnimationFrame(()=>{e.style.transition='';}));};
function drawPieces(anim){
  const W=want();
  for(const[id,w]of W){
    const box=boxes[w.box],fin='translate('+w.x+'px,'+w.y+'px) scale(1)';let e=els.get(id);
    if(!e){e=document.createElement('div');e.style.opacity='0';box.appendChild(e);els.set(id,e);still(e);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{e.style.opacity='';}));}
    else if(e.parentNode!==box){
      const r0=e.getBoundingClientRect();box.appendChild(e);const c=box.getBoundingClientRect();
      e.style.transition='none';e.style.width=e.style.height=w.s+'px';
      e.style.transform='translate('+(r0.left-c.left)+'px,'+(r0.top-c.top)+'px) scale('+(r0.width/w.s)+')';
      void e.offsetWidth;e.style.transition='';
    }else if(!anim)still(e);
    const k=w.p.s+w.p.t;if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML=glyph(w.p.t,w.p.s);}
    e.className='pc'+(w.i>=0&&w.i===sel?' sel':'');
    e.style.width=e.style.height=w.s+'px';e.style.zIndex=w.z;e.style.transform=fin;
  }
  for(const[id,e]of els)if(!W.has(id)){e.remove();els.delete(id);}
}
function drawSquares(){
  const L=S.last,tos=new Map(opts.map(m=>[m.t,m])),ck=!over&&inCheck(S,S.turn)?kingSq(S.b,S.turn):-1;
  sqEls.forEach((e,i)=>{const p=S.b[i];
    // kk preview, a stand-in until we read kk: momentum = their pieces you attack, position = your pieces you defend, control = empty squares you hold
    const mark=!kkAny()?'':kkOn.m&&p&&p.s==='b'&&attacked(S.b,i,'w')?' km':kkOn.p&&p&&p.s==='w'&&p.t!=='k'&&attacked(S.b,i,'w')?' kp':kkOn.s&&!p&&attacked(S.b,i,'w')?' ks':'';
    e.className='sq'+(((i>>3)+(i&7))%2?' d':'')+(mark||(L&&(L.f===i||L.t===i)?' last':''))+(i===ck?' chk':'')+(tos.has(i)?(p?' hit':' go'):'');});
}
function drawKK(){
  const k=$('kk');if(k)k.setAttribute('aria-pressed',kkAny());
  document.querySelectorAll('[data-kk]').forEach(b=>b.setAttribute('aria-pressed',kkOn[b.dataset.kk]));
  const u=$('under');if(u)u.classList.toggle('on',kkAny());drawSquares();
}
const fmt=t=>t<20?t.toFixed(1):Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function drawClocks(){txt('meClk',fmt(clock.w));txt('oppClk',fmt(clock.b));
  const mw=ticking&&!over&&S.turn==='w',bw=ticking&&!over&&S.turn==='b';
  for(const[id,v]of[['meClk',mw],['oppClk',bw],['me',mw],['opp',bw]]){const e=$(id);if(e)e.classList.toggle('on',v);}}
function status(){const chk=!over&&S.turn==='w'&&inCheck(S,'w');
  return over?(over.startsWith('You')?'You win':over.startsWith('Draw')?'Draw':'Keres wins'):chk?'Check':S.turn==='w'?'Your move':busy?'Keres is thinking':'Keres to move';}
function drawText(){
  const n=Math.floor(moves.length/2)+1,lm=$('lastMv'),lbl=$('meLbl');
  txt('moveNo',over?'Game over':moves.length?'Move '+n:'White to move');
  if(lm){lm.textContent=over||moves[moves.length-1]||'';lm.classList.toggle('end',!!over);}
  if(lbl){lbl.textContent=status();lbl.classList.toggle('on',!over&&S.turn==='w');}
  const pri=$('pri');if(pri)(pri.querySelector('.l')||pri).textContent=over?'New game':'Hint';
  const u=$('undo');if(u)u.disabled=!hist.length;
  const st=$('strip');if(st){
    st.innerHTML=moves.length?moves.map((m,k)=>'<span class="mv'+(k===moves.length-1&&!over?' now':'')+'">'+(k%2===0?'<b>'+(k/2+1)+'</b>':'')+m+'</span>').join('')+
      (over?'<span class="mv end">'+over+'</span>':''):'<span class="empty">'+(over||'Your move. Tap a piece, or Keres’s king for a middlegame.')+'</span>';
    st.scrollLeft=st.scrollWidth;}
  const sh=$('score');if(sh){let h='';
    for(let k=0;k<Math.max(moves.length,2);k+=2)h+='<div class="row"><b>'+(k/2+1)+'</b><span'+(k===moves.length-1?' class="now"':'')+'>'+(moves[k]||'')+'</span><span'+(k+1===moves.length-1?' class="now"':'')+'>'+(moves[k+1]||'')+'</span></div>';
    if(over)h+='<div class="row res"><b></b><span>'+over+'</span></div>';
    sh.innerHTML=h;sh.scrollTop=sh.scrollHeight;}
}
function render(anim=true){drawSquares();drawPieces(anim);drawClocks();drawText();
  clearTimeout(nagT);if(!over&&S.turn==='w'&&sel<0&&inCheck(S,'w'))nagT=setTimeout(nag,4500);}
// In check and looking elsewhere: the red square flashes and the king shakes.
function nag(){const k=kingSq(S.b,'w');if(over||k<0||!inCheck(S,'w'))return;
  const q=sqEls[k];q.classList.remove('flash');void q.offsetWidth;q.classList.add('flash');
  const e=els.get(S.b[k].id);if(e){e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake');}}
function checkEnd(){if(!legal(S).length){ticking=false;
  over=inCheck(S,S.turn)?(S.turn==='w'?'Keres wins, mate':'You win, mate'):'Draw, stalemate';}}
function play(m){const s=san(S,m);hist.push(S);S=make(S,m);moves.push(s);sel=-1;opts=[];ticking=true;checkEnd();
  if(!over&&S.turn==='b'){busy=true;botT=setTimeout(()=>{busy=false;if(!over&&S.turn==='b'){const b=choose(S);if(b)play(b);}},560+Math.random()*560);}
  render();}
function tap(i){
  const p=S.b[i];
  if(p&&p.s==='b'&&p.t==='k'&&sel<0&&!inCheck(S,'w')){middlegame();return;}
  if(over||busy||S.turn!=='w')return;
  const m=opts.find(o=>o.t===i);if(sel>=0&&m){play(m);return;}
  const chk=inCheck(S,'w'),prev=sel;
  if(p&&p.s==='w'&&i!==sel){const o=legal(S).filter(x=>x.f===i);
    if(chk&&!o.length){sel=-1;opts=[];render();nag();return;}
    sel=i;opts=o;}
  else{sel=-1;opts=[];if(chk&&i!==prev){render();nag();return;}}
  render();
}
board.addEventListener('click',e=>{const r=board.getBoundingClientRect();
  const c=Math.min(7,Math.floor((e.clientX-r.left)/r.width*8)),rr=Math.min(7,Math.floor((e.clientY-r.top)/r.height*8));tap(rr*8+c);});
const undo=()=>{clearTimeout(botT);busy=false;if(!hist.length)return;
  do{S=hist.pop();moves.pop();}while(hist.length&&S.turn!=='w');over=null;sel=-1;opts=[];ticking=hist.length>0;render();};
const hint=()=>{if(over){reset();return;}if(busy||S.turn!=='w')return;const h=choose(S);if(!h)return;sel=h.f;opts=[h];render();};
on('undo','click',()=>{undo();closeSheet();});
on('pri','click',()=>{hint();closeSheet();});
on('new','click',()=>{reset();closeSheet();});
on('kk','click',()=>{const v=!kkAny();kkOn.m=kkOn.p=kkOn.s=v;drawKK();});
document.querySelectorAll('[data-kk]').forEach(b=>b.addEventListener('click',()=>{kkOn[b.dataset.kk]=!kkOn[b.dataset.kk];drawKK();}));
// A bottom sheet (layout c): opens from its button, closes by a pull down, a slide right, the scrim, or Escape.
const sheet=$('sheet');
function openSheet(){if(sheet)app.classList.add('sheet-open');}
function closeSheet(){if(sheet){app.classList.remove('sheet-open');sheet.style.transform='';sheet.style.transition='';}}
if(sheet){
  on('more','click',openSheet);on('scrim','click',closeSheet);
  addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();});
  let x0=0,y0=0,drag=false;
  sheet.addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY;drag=true;});
  addEventListener('pointermove',e=>{if(!drag)return;const dx=Math.max(0,e.clientX-x0),dy=Math.max(0,e.clientY-y0);
    if(dx+dy<6)return;sheet.style.transition='none';sheet.style.transform=dx>dy?'translateX('+dx+'px)':'translateY('+dy+'px)';});
  addEventListener('pointerup',e=>{if(!drag)return;drag=false;const dx=e.clientX-x0,dy=e.clientY-y0;
    sheet.style.transition='';if(dy>70||dx>90)closeSheet();else sheet.style.transform='';});
}
const ro=new ResizeObserver(()=>{if(S)drawPieces(false);});
ro.observe(board);ro.observe(boxes.me);ro.observe(boxes.opp);
let prevT=performance.now();
(function tick(now){const dt=Math.min(.5,(now-prevT)/1000);prevT=now;
  if(ticking&&!over){clock[S.turn]=Math.max(0,clock[S.turn]-dt);
    if(clock[S.turn]===0){over=S.turn==='w'?'Keres wins, time':'You win, time';ticking=false;clearTimeout(botT);busy=false;render();}
    drawClocks();}
  requestAnimationFrame(tick);})(prevT);
reset();
