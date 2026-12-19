import {moves,apply,solved,reply,stuck,lost,attacked,attackLines,square,turn,rise,useTable} from './engine.js';
import * as log from './log.js';
import {puzzles,chapters,themes} from './levels.js';
import {landing,liftFor,squareAt,setTouch} from './drop.js';
import sprite from './sprites.js';
import {t,tt,paint as paintWords,words} from './lang.js';
// the chapters' and themes' names in Spanish, from the puzzles' own list
words(Object.fromEntries([...(chapters||[]),...Object.values(themes||{})].map(x=>[x.name,x.es])));
import * as snd from './sound.js';
import {haptic} from './haptic.js';

const $=id=>document.getElementById(id), board=$('board'), rs=$('rs');
// the render's numbers (sprites.js, written by setprep.py): where the squares sit on the tray picture, and how a sprite hangs from its foot
for(const [k,v] of Object.entries(sprite.css))rs.style.setProperty('--'+k,v);
const FOOT=.5;   // a foot stands on its square's centre
const asset=(t,red)=>red?'red-q':t.toLowerCase()===t?'black-'+t:t.toLowerCase();
const art=(key,angle='front')=>'pieces/'+key+'-'+angle+'.webp';
for(const k of ['p','r','n','b','red-q'])for(const f of ['front','left','right'])new Image().src=art(k,f);
for(const k of ['black-r','black-n','black-b','black-q'])new Image().src=art(k);

// what a player keeps: the best score per puzzle and where they were
const KEY='red-queen-v5';   // v5: the 200 puzzles (18 Dec); the old nine's scores sat at other numbers
const saved=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}})();
saved.best??={};saved.stars3??={};saved.marks??={};
// the secret chapter (Marcos, 19 Dec: "after a player unlocks all stars they unlock a secret extra 20 Bobby Fischer
// set"): out of the box until every puzzle before it has three stars; always there in the labs
const secretAt=puzzles.findIndex(q=>chapters?.[q.chapter]?.secret);
// a puzzle opens once the one before it is solved (Marcos, 19 Dec: "Puzzles remain locked until the previous one gets
// unlocked"). The labs show the locks and open them all the same, so any puzzle can be tried there
const locked=i=>i>0&&!saved.best[i-1];
const lab=()=>document.documentElement.hasAttribute('data-lab');
const shown=()=>secretAt<0||document.documentElement.hasAttribute('data-lab')||puzzles.slice(0,secretAt).every((_,i)=>(saved.stars3[i]||0)>=3)?puzzles.length:secretAt;
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(saved))}catch{}};

let index=Math.min(window.RQ_START??saved.at|0,shown()-1),p,state,count=0,selected=-1,gest=null,crowned=false,crownAt=-1,view='play',busy=false,eatTimer,taken='',ending=false,took=0,gave=0,history=[];
const isBlack=t=>/^[nbrq]$/.test(t), movable=t=>t&&t!=='.'&&t!=='#'&&t!=='_'&&!isBlack(t);
const rows=()=>p.rows||p.n;
// efficiency leans on material the way the stars do: seven parts material, three parts moves
// material is in points, as a chess player counts it (Marcos, 17 Dec: "material is how much it could have how much it end
// up having, those pieces aren't worth 2 points"): knight and bishop 3, rook 5, queen 9, a pawn 1, the pawn you are
// crowning left out. What you end with is your pieces still standing and the black ones you took; what you could have,
// the same at the end of the puzzle's best line (levels.js worth, or played out here with black's answers and the blocks).
const VAL={P:1,N:3,B:3,R:5,Q:9,'*':1,'@':1};
// every pawn and red queen is a point, less the one you crown (a puzzle may start with up to three pawns)
const haul=b=>{let v=-1;for(const t of b)if(VAL[t])v+=VAL[t];for(const t of p.start)if(isBlack(t))v+=VAL[t.toUpperCase()];for(const t of b)if(isBlack(t))v-=VAL[t.toUpperCase()];return v};
const could=()=>{if(p.worth!=null)return Math.max(p.worth,haul(state));let b=p.start;(p.line||[]).forEach(([f,t],k)=>{b=turn(b,f,t,p,k+1)});return Math.max(haul(b),haul(state))};
// a puzzle with nothing to keep or win scores its material in full (it read 0 of 0 and capped a perfect run at 30%)
const score=m=>{const c=could(),mat=c>0?haul(state)/c:1,quick=p.par/Math.max(m,p.par);return Math.max(1,Math.round(100*(.7*Math.min(1,mat)+.3*quick)))};
const pad=i=>String(i+1).padStart(puzzles.length>99?3:2,'0');

// Stars (Marcos, 17 Dec: "if I can eat all the blacks and don't suffer any losses the better for me"): one for the red
// square; the second for material as good as the best win's, in points; the third for that within
// its moves too. A quick win that loses pieces, or leaves black's standing, stays at one star.
// material counts wherever a piece can be won or lost: black to take, or a rising block that crushes what stands on it
// (Marcos, 17 Dec: "There was some material lost here due to the blocks": the stars and efficiency counted the loss, the
// material line showed a dash)
const stakes=()=>/[nbrq]/.test(p.start)||!!(p.rise||[]).length||took>0||gave>0;
const starsFor=m=>haul(state)<could()?1:m>p.par?2:3;
let resultTimer;
function showResult(){
 const st=starsFor(count);
 [...$('stars').children].forEach((s,k)=>s.classList.toggle('on',k<st));$('stars').setAttribute('aria-label',tt(st+' of 3 stars',st+' de 3 estrellas'));
  $('rEaten').innerHTML=stakes()?`${haul(state)}<small> / ${could()}</small>`:'—';$('rMoves').innerHTML=`${count}<small> / ${p.par}</small>`;$('rEff').textContent=score(count)+'%';
 const H=$('result').firstElementChild.offsetHeight,shell=document.querySelector('.board-shell').getBoundingClientRect();
 // the card pushes the board up rather than cover it, as far as the room under the puzzle's label allows
 const room=shell.top-$('label').getBoundingClientRect().bottom-6,need=shell.bottom-($('bar').getBoundingClientRect().top-H)+10;
 rs.style.setProperty('--lift',Math.max(0,Math.min(room,need))+'px');
 $('bar').classList.add('open');$('result').style.height=H+'px';
}
function hideResult(){clearTimeout(resultTimer);$('bar').classList.remove('open');$('result').style.height='0px';rs.style.setProperty('--lift','0px')}
let holdGather=false;
const CROWN_HINT=4;   // how many puzzles show the red mark on the far rail
// the column the pawn is crowned in, on the puzzle's own line: the rail above that square is the one marked
// (Marcos, 17 Dec: "just the bar above the block")
// the tray a puzzle stands in: its pawns' pockets then the red square's (01, 021, 0231)
const trayKey=q=>[...q.start.slice(q.n*(q.rows-1))].map((t,k)=>t==='*'?k:'').join('')+q.goal%q.n;
function crownCol(q){let h=q.start.indexOf('*');for(const [f,t] of q.line||[]){if(f===h)h=t;if(h<q.n)return h%q.n}return -1}
function open(i){
 if(gest)cancelDrag(false);waiting=null;unflood();
 clearTimeout(eatTimer);hideResult();clearTimeout(evaTimer);evaText='';if(log.active())log.end('left');busy=false;taken='';ending=false;took=gave=0;history=[];lastAct=null;index=i;p=puzzles[i];state=p.start;count=0;selected=-1;crowned=false;saved.at=i;keep();
 board.style.gridTemplateColumns=`repeat(${p.n},minmax(0,1fr))`;
 // each puzzle has its own tray: the ledge's two pockets sit under the pawn's and the red square's columns
 const key=trayKey(p);$('trayDark').srcset=`board/dark-${key}.webp`;$('trayLight').src=`board/light-${key}.webp`;
 {const sh=board.parentElement.style;sh.setProperty('--tray-l',`url(board/light-${key}.webp)`);sh.setProperty('--tray-d',`url(board/dark-${key}.webp)`)}
 document.documentElement.dataset.tray=key;document.dispatchEvent(new CustomEvent('tray',{detail:key}));
 // the first puzzles stain the far rail red where the pawn is crowned, until the goal is learnt (Marcos, 17 Dec: "This
 // part ought to be red so player knows that's where the pawn needs to go ... the rest won't need them")
 const cc=i<CROWN_HINT?crownCol(p):-1;board.parentElement.classList.toggle('crown-hint',cc>=0);board.parentElement.style.setProperty('--cc',Math.max(0,cc));
 defend(i);
 $('label').textContent=t('Puzzle')+' '+pad(i)+(p.name?' · '+t(p.name):'');$('count').textContent=pad(i)+' / '+pad(shown()-1);
 render();
 if(holdGather)busy=true;else if(window.__rqIn)gather();else{busy=true;document.addEventListener('rq-reveal',()=>{if(p===puzzles[i])gather()},{once:true})}
}
function tally(){
 const done=solved(state,p);
 rs.classList.toggle('won',done&&view!=='home');rs.classList.toggle('at-home',view==='home');snd.setScene(view==='home'?'home':'play');snd.setSong(view==='home'?-1:index);
 if(view==='home'){
  const solvedN=puzzles.slice(0,shown()).filter((_,i)=>saved.best[i]).length;
  $('big').textContent=t('Puzzle box');$('small').textContent=tt(`${solvedN} of ${shown()} solved`,`${solvedN} de ${shown()} resueltos`);
 }else if(done){
  $('big').textContent=t('Solved');$('small').textContent=tt(`${count} moves · ${took} taken · ${gave} lost`,`${count} jugadas · ${took} capturadas · ${gave} perdidas`);
 }else{
  const out=ending||(!busy&&stuck(state,p)),gone=out&&lost(state);
  $('big').textContent=gone?t((taken[0]==='@'?'Queen':'Pawn')+(taken[1]==='k'?' kicked out':' taken')):out?t('No moves'):tt(count===1?'1 move':count+' moves',count===1?'1 jugada':count+' jugadas');const hero=Math.max(state.indexOf('*'),state.indexOf('@')),seen=!out&&!busy&&hero>=0&&attacked(state,p,hero);
  $('small').textContent=evaText&&!out?evaText:out?t('Setting up again'):seen?t((state[hero]==='@'?'Queen':'Pawn')+' under attack'):stakes()?tt(`Taken ${took} · lost ${gave}`,`Comidas ${took} · bajas ${gave}`):t('Fewest')+' '+p.par;
 }
 $('reset').disabled=view==='home';window.resetGlyph?.();
 $('reset').setAttribute('aria-label',t(atStart()?(index?'Back to the previous puzzle':'Back to the menu'):'Reset (slide left)'));
 $('undo').disabled=view==='home'||!history.length||busy||ending||done;
 $('eva').disabled=view==='home'||done;
 $('next').hidden=view==='home';$('mark').setAttribute('aria-pressed',!!saved.marks[index]);
 $('next').classList.toggle('go',done);
 
}
// the music's mood (sound.js mood): the tune lives on the pawn's way, wanders when the play is elsewhere, and darkens a
// little while a black piece eyes a square of that way or a block is cracking to burst (Marcos, 18 Dec)
let lastAct=null;
function way(b){
 const h=Math.max(b.indexOf('*'),b.indexOf('@'));if(h<0)return [];
 if(b[h]==='@')return [h,p.goal];
 const out=[h];for(let q=h-p.n;q>=0;q-=p.n)out.push(q);return out;
}
function feel(){
 if(view!=='play'||!p||solved(state,p)||lost(state)){snd.mood();return}
 if(state.includes('@')){snd.mood({queen:true});return}
 const path=way(state),seen=new Set();for(const l of attackLines(state,p))for(const q of l.squares)seen.add(q);
 const tense=path.some(q=>seen.has(q))||(p.rise||[]).some(([sq,at])=>at===count+1&&state[sq]!=='#');
 snd.mood({tense,away:!!lastAct&&!lastAct.some(q=>path.includes(q))});
}
function render(){
 feel();
 const done=solved(state,p), options=selected<0||done?[]:moves(state,p,selected);
 board.innerHTML=[...state].map((t,i)=>{
  if(t==='_')return '<span class="cell off" aria-hidden="true"></span>';
  const goal=i===p.goal, wall=t==='#', red=t==='@', hero=t==='*'||red, kind=hero?(red?'Q':p.hero):t;
  // each square wears its name small in the lower-right corner, as a chess board does (Marcos, 17 Dec: "a small A1 in
  // the lower right corner like a chess board"); under the pieces, in the other square colour, drawn into the tray's tilt
  const cls=['cell'];
  const up=!wall&&(p.rise||[]).find(r=>r[0]===i&&r[1]>=count),left=up?up[1]-count:0;
  if(wall)cls.push('wall');if(goal)cls.push('goal');if(up)cls.push('riser');if(up&&left<=1)cls.push('due');if(Math.floor(i/p.n)===rows()-1||state[i+p.n]==='_')cls.push('ledge');if(i===selected)cls.push('selected');
  if(options.includes(i)){cls.push('legal');if(isBlack(t))cls.push('take');const next=apply(state,selected,i,p),r=!solved(next,p)&&reply(next,p);if(r&&(r.to===i||r.hero))cls.push('risk')}
  const promoting=red&&crowned&&i===crownAt;if(promoting)cls.push('promoting');
  const key=t!=='.'&&!wall?(promoting?'p':asset(kind,red)):'';
  const label=t==='.'?'empty':wall?'block':(hero&&!red?'your pawn':red?'red queen':(isBlack(t)?'black ':'')+({P:'pawn',R:'rook',B:'bishop',N:'knight',Q:'queen'})[kind.toUpperCase()]);
  return `<button type="button" class="${cls.join(' ')}" data-i="${i}" style="--c:${i%p.n};--r:${Math.floor(i/p.n)}" aria-label="${'ABCD'[i%p.n]}${rows()-Math.floor(i/p.n)}, ${label}${goal?', red square':''}${up&&left?`, a block rises in ${left} move${left>1?'s':''}`:''}">`
   +(wall?'':`<span class="coord${(i%p.n+Math.floor(i/p.n))%2?' on-dark':''}" aria-hidden="true">${'abcd'[i%p.n]}${rows()-Math.floor(i/p.n)}</span>`)
   +(up?'<span class="slot" aria-hidden="true"></span>':'')
   +(wall?'<span class="shade block"></span><span class="figure block"><i class="ft"></i><i class="tp"></i></span>':'')
   +(key?`<span class="shade"><img src="shadows/${key}.webp" alt="" draggable="false" onerror="this.parentNode.remove()"></span><span class="figure"><img src="${art(key)}" alt="" draggable="false"><i class="ft"></i><i class="tp"></i></span>`:'')
   +(hero&&!done&&t==='*'?'<span class="hero-dot"></span>':'')+'</button>';
 }).join('');
 const at=crowned?crownAt:-1;crowned=false;
 for(const r of [...rides]){bind(r);if(!r.els.length)rides.delete(r)}
 tally();
 if(at>=0)promote(at);
}
// the pawn that reaches the far edge floats up, spins faster and faster, tilted like a top, into a blur, and comes out of
// it the red queen: one piece, its picture swapped at the height of the spin (Marcos, 16 Dec: "float shake him into a red
// queen"; 17 Dec: "Red queen transformation should spin blur into a red queen"). The spin and the blur are --spin and
// --blur on the figure (style.css), which scene3d turns into the 3D piece's turn and its trail.
const PROMOTE=1300;
function promote(i){
 const c=board.children[i],fig=c?.querySelector('.figure'),img=fig?.querySelector('img'),sh=c?.querySelector('.shade img');if(!fig)return;
 snd.promote(PROMOTE*.6/1000);
 if(reduce.matches){img.src=art('red-q');if(sh)sh.src='shadows/red-q.webp';c.classList.remove('promoting');return}
 // it starts once the pawn has landed: until then the square's own pawn is hidden under the one coming down onto it,
 // its spin held at the start (style.css), so it never shows up already in the air (Marcos, 17 Dec: "There's a flicker
 // before the red queen transformation happens")
 // She takes the pawn's place at the height of the spin, read off the spin itself, never off a timer: a late frame used
 // to swap them after the blur had cleared, and the pawn blinked into a queen in plain sight (Marcos, 17 Dec: "There's
 // a tiny flicker between pawn and queen")
 const go=()=>{if(!c.isConnected)return;if(c.classList.contains('landing-piece')){requestAnimationFrame(go);return}
  let swapped=false;
  const swap=()=>{if(swapped||!c.isConnected)return;swapped=true;img.src=art('red-q');if(sh)sh.src='shadows/red-q.webp';fig.classList.add('flash')};
  const watch=()=>{if(swapped||!c.isConnected||!c.classList.contains('promoting'))return;
   if((parseFloat(getComputedStyle(fig).getPropertyValue('--spin'))||0)>=2.4)swap();else requestAnimationFrame(watch)};
  requestAnimationFrame(watch);
  // and the spin ends when its animation does, not on a clock beside it
  const end=()=>{clearTimeout(late);fig.removeEventListener('animationend',onEnd);swap();c.classList.remove('promoting');fig.classList.remove('flash')};
  const onEnd=e=>{if(e.animationName==='promote')end()};
  fig.addEventListener('animationend',onEnd);const late=setTimeout(end,PROMOTE+600)};
 go();
}
// the win (Marcos, 17 Dec: "Once it reaches the red square it should fade in grow by square flap flap flap a red hue to
// cover the whole board in red, the og red square becomes light that shines into the red queen, she should also do a spin
// wiggle hop as celebration"): a red stain flaps in square by square, ring by ring out from the red square; the red
// square turns to light (in scene3d a lamp at its foot lights her from below, by the layer's --glow); she hops, spins
// and wiggles on it. The stain lives in a layer of its own under the board, so a redraw of the board leaves it be.
const CELEBRATE=1400;
function celebrate(){
 snd.fanfare();
 const fl=$('flood'),g=p.goal,n=p.n,R=rows(),gr=Math.floor(g/n),gc=g%n;
 fl.style.gridTemplateColumns=`repeat(${n},minmax(0,1fr))`;fl.style.gridTemplateRows=`repeat(${R},minmax(0,1fr))`;
 fl.innerHTML=Array.from({length:n*R},(_,i)=>{const d=Math.max(Math.abs(Math.floor(i/n)-gr),Math.abs(i%n-gc));
  const dr=Math.floor(i/n)-gr,dc=i%n-gc,sw=((Math.atan2(dr,dc)/(2*Math.PI))%1+1)%1;
  const fd=i===g?0:Math.round(180+(d-1)*240+160*sw);   // scene3d's shader: a ring every 240 ms, its squares around it in 160board.children[i]?.style.setProperty('--fd',`${fd}ms`);
  return `<i class="${i===g?'g':''}" style="--fd:${fd}ms"></i>`}).join('');
 // the 3D tray's own red renders flap in from this moment, ring by ring out from the red square
 Object.assign(fl.dataset,{t0:performance.now()-(reduce.matches?5e3:0),gc,gr});
 fl.classList.add('on');board.parentElement.classList.add('flooded');
 if(reduce.matches)return;
 const go=()=>{const c=board.children[g];if(!c||c.classList.contains('landing-piece')){requestAnimationFrame(go);return}
  c.classList.add('celebrate');setTimeout(()=>c.classList.remove('celebrate'),CELEBRATE)};
 setTimeout(go,220);
}
function unflood(){const fl=$('flood');fl.classList.remove('on','leave');fl.innerHTML='';board.parentElement.classList.remove('flooded');board.querySelector('.celebrate')?.classList.remove('celebrate')}
function attempt(from,to){
 if(busy||solved(state,p)||!moves(state,p,from).includes(to)){selected=-1;render();return false}
 clearTimeout(evaTimer);evaText='';
 if(!log.active())log.begin(index+1,state);
 history.push({state,count,took,gave});
 const before=state[from],victim=state[to],ghost=isBlack(victim)?lift(to):null,a=board.children[from],v=board.children[to];
 const dx=v.offsetLeft-a.offsetLeft,dy=v.offsetTop-a.offsetTop;
 if(isBlack(victim))took++;
 let yours=`${before==='*'?'P':before==='@'?'Q':before}${square(from,p)}-${square(to,p)}${isBlack(victim)?' takes '+victim:''}`;
 lastAct=[from,to];state=apply(state,from,to,p);count++;selected=-1;
 crowned=before==='*'&&state[to]==='@';crownAt=crowned?to:-1;if(crowned)yours+=', promotes';
 if(solved(state,p)){
  const s=score(count),st=starsFor(count);
  if(s>(saved.best[index]||0))saved.best[index]=s;if(st>(saved.stars3[index]||0))saved.stars3[index]=st;keep();
  log.turn({n:count,you:yours,board:state});
  log.end('won',{stars:st,moves:count,taken:took,lost:gave,par:p.par,best:{take:p.take,lose:p.lose}});
  // the card rises once the queen has settled on the red square
  celebrate();
  resultTimer=setTimeout(showResult,reduce.matches?0:crowned?PROMOTE+250:1900);
 }else{
  const answer=()=>{const r=reply(state,p,true),go=r&&!r.none?r:null;
   log.turn({n:count,you:yours,black:go?{move:`${state[go.from]}${square(go.from,p)}-${square(go.to,p)}${go.quiet?'':' takes '+state[go.to]}`,why:go.why,weighed:go.options}:{move:'stays',why:r?.why,weighed:r?.options},board:go?go.b:state});
   if(go){busy=true;eatTimer=setTimeout(()=>eat(go),reduce.matches?0:wait?120:crowned?PROMOTE+320:330)}else if(wait){busy=false;render();deadEnd()}};
  const wait=!ready();
  // the blocks due at this move come up first, kicking what stands on them; then black answers
  const up=rise(state,p,count);
  if(up.b!==state){busy=true;eatTimer=setTimeout(()=>{raise(up);if(lost(state)){busy=false;tally();deadEnd();return}busy=wait;whenReady(answer);if(!busy){tally();deadEnd()}},reduce.matches?0:crowned?PROMOTE+260:300)}
  else{if(wait)busy=true;whenReady(answer)}
 }
 render();kick(ghost,dx,dy,.06);snd.down();if(isBlack(victim))snd.kick(.12);if(!busy)deadEnd();return true;
}
// black's answer: the sentry slides onto the piece it takes, or, with nothing to take, to where it does the most harm.
// Whatever is taken, by either side, is knocked off the board the way it was hit, tumbling out past the rail
// (Marcos, 16 Dec, for the pawn; 17 Dec: "let's kick any piece out with a similar animation as with the pawn").
function eat(r,then){
 const a=board.children[r.from],v=board.children[r.to],ms=reduce.matches?0:300;
 const dx=v.offsetLeft-a.offsetLeft,dy=v.offsetTop-a.offsetTop;
 for(const el of a.querySelectorAll('.figure,.shade')){el.style.setProperty('--mx',dx+'px');el.style.setProperty('--my',dy+'px');el.classList.add('going')}
 if(!r.quiet){if(r.hero)taken=state[r.to];else gave++;kick(lift(r.to),dx,dy,.2);if(r.hero)haptic(25)}
 snd.brush(ms/1000);snd.down(true,ms/1000);if(!r.quiet)snd.kick(ms/1000+.1);
 // a quiet move is a threat: once it lands, its line to your piece lights up
 eatTimer=setTimeout(()=>{state=r.b;lastAct=[r.from,r.to];if(!then)busy=false;render();if(r.quiet)showThreat(r.to);if(then)eatTimer=setTimeout(then,reduce.matches?0:110);else deadEnd()},r.hero&&!reduce.matches?ms+700:ms+20);
}
// the taken piece leaves its square as a copy in a layer of its own over the board, so the board can redraw under it
function lift(i){
 const c=board.children[i],fig=c?.querySelector('.figure');if(!fig||reduce.matches)return null;
 const g=document.createElement('span');g.className='cell ghost';
 Object.assign(g.style,{left:c.offsetLeft+'px',top:c.offsetTop+'px',width:c.offsetWidth+'px',height:c.offsetHeight+'px'});
 for(const e of c.querySelectorAll('.shade,.figure')){g.append(e.cloneNode(true));e.style.opacity=0}
 $('kicks').append(g);return g;
}
function kick(g,dx,dy,delay){
 if(!g)return;
 const len=Math.hypot(dx,dy)||1,far=board.offsetWidth*.9;
 g.style.setProperty('--kx',dx/len*far+'px');g.style.setProperty('--ky',dy/len*far*.7+'px');
 g.style.setProperty('--kr',(dx>=0?1:-1)*(200+Math.random()*80|0)+'deg');g.style.setProperty('--kd',delay+'s');
 g.classList.add('kicked');setTimeout(()=>g.remove(),(delay+.75)*1000);
}
// a block comes up out of its slot (scene3d grows it from the floor by --up) and tosses whatever stood there up and off
// the board, past the far rail
function raise(up){
 let heroes=[...state].filter(t=>t==='*'||t==='@').length;const out=up.kicked.map(i=>{const t=state[i];if(t==='*'||t==='@'){if(heroes-->1)gave++;else taken=t+'k'}else if(/[RBNQ]/.test(t))gave++;else took++;return lift(i)});
 state=up.b;render();
 for(const g of out)kick(g,(Math.random()-.5)*.6,-1,.04);
 haptic(out.length?25:12);snd.rise();if(out.length)snd.kick(.1);
 for(const [sq,at] of p.rise)if(at===count){
  const c=board.children[sq];if(!c||reduce.matches)continue;c.classList.add('rising');const t0=performance.now();
  // up past its height and back, as it bursts out of the slot
  const f=now=>{const k=Math.min(1,(now-t0)/520),v=k<.62?1.1*(1-Math.pow(1-k/.62,3)):1.1-.1*Math.sin((k-.62)/.38*Math.PI/2);
   c.style.setProperty('--up',v.toFixed(3));if(k<1&&c.isConnected)requestAnimationFrame(f);else{c.style.removeProperty('--up');c.classList.remove('rising')}};
  c.style.setProperty('--up','0');requestAnimationFrame(f);
 }
}
// A dead end resigns itself (Marcos, 16 Dec): with no move left the pawn tips over on its square, as a king is laid
// down; then the board sets up again, every piece floating in from the edge, swaying, back to where it started.
// A pawn knocked off the board goes straight to the setting up.
function deadEnd(){
 if(solved(state,p)||!stuck(state,p))return;
 busy=ending=true;tally();snd.resign();log.end(lost(state)?'pawn taken':'no moves');
 const hero=Math.max(state.indexOf('*'),state.indexOf('@')),c=hero>=0?board.children[hero]:null;
 if(c)c.classList.add('resign');
 eatTimer=setTimeout(reload,reduce.matches?400:c?1500:taken[1]==='k'?1400:500);
}
function reload(){
 if(gest)cancelDrag(false);waiting=null;unflood();
 clearTimeout(eatTimer);hideResult();clearTimeout(evaTimer);evaText='';if(log.active())log.end('reset');state=p.start;count=0;took=gave=0;history=[];selected=-1;crowned=false;taken='';ending=false;
 render();
 gather();
}
// the pieces come in from beyond the rim and set the puzzle up: on a reset, and as a puzzle starts, the first one
// once the loading screen lifts (Marcos, 17 Dec: "pieces come from outside to form the puzzle once it starts")
function gather(after=0){
 snd.gather();
 if(reduce.matches){busy=false;return}
 busy=true;
 const bw=board.offsetWidth,bh=board.offsetHeight;let k=0;
 for(const c of board.children){
  if(!c.querySelector('.figure')||c.classList.contains('wall'))continue;
  // out from the middle of the tray, past its rim, on the side the piece is nearest
  const x=c.offsetLeft+c.offsetWidth/2-bw/2,y=c.offsetTop+c.offsetHeight/2-bh/2,l=Math.hypot(x,y)||1;
  c.style.setProperty('--ax',x/l*bw*.75+'px');c.style.setProperty('--ay',y/l*bh*.75+'px');
  c.style.setProperty('--ad',after+k++*55+'ms');c.style.setProperty('--as',(k%2?1:-1)*7+'deg');
  c.classList.add('arrive');
 }
 eatTimer=setTimeout(()=>{for(const c of board.querySelectorAll('.arrive'))c.classList.remove('arrive');busy=false;tally()},after+1100+k*55);
}
function tap(i){
 if(busy||solved(state,p))return;
 const t=state[i];
 if(t==='#'||t==='_')return;
 if(isBlack(t)){if(selected>=0&&moves(state,p,selected).includes(i)){snd.brush(.22);attempt(selected,i)}else showThreat(i);return}
 if(i===selected){selected=-1;render();return}
 if(t!=='.'){selected=i;render()}
 else if(selected>=0){if(moves(state,p,selected).includes(i))snd.brush(.22);attempt(selected,i)}
}
let threatTimer;
function showThreat(i){
 board.querySelectorAll('.threatened').forEach(c=>c.classList.remove('threatened'));
 for(const line of attackLines(state,p))if(line.from===i)for(const t of line.squares)board.children[t]?.classList.add('threatened');
 clearTimeout(threatTimer);threatTimer=setTimeout(()=>board.querySelectorAll('.threatened').forEach(c=>c.classList.remove('threatened')),1400);
}

// dragging: the lifted piece hangs from its foot, drawn lift px above the finger; the square under the foot is the drop
const footAt=(b,i)=>[b.left+(i%p.n+.5)*b.width/p.n,b.top+(Math.floor(i/p.n)+FOOT)*b.height/rows()];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function place(g,x,y,sway=0){g.el.style.transform=`translate3d(${x}px,${y}px,0)`;g.el.style.setProperty('--sway',sway+'deg')}
function marks(){for(const c of board.children){c.classList.remove('drop-target','drop-blocked','lift-origin','crew');c.style.removeProperty('--nudge-x');c.style.removeProperty('--nudge-y');c.style.removeProperty('--nudge-r')}}
function drag(g,x,y){
 const b=g.bounds,lift=liftFor(b,p.n),res=landing(b,p.n,rows(),state,g.legal,x,y,g.from,g.x,g.y),fy=y-lift;
 const v=Math.max(-14,Math.min(14,(x-(g.lastX??x))*1.2));g.bank=(g.bank||0)*.62+v*.38;g.lastX=x;
 place(g,x,fy,g.bank);{const n=performance.now();if(g.lt)snd.slide(Math.hypot(x-(g.lx??x),y-(g.ly??y))/Math.max(8,n-g.lt),Math.sign((g.ly??y)-y));g.lt=n}g.lx=x;g.ly=y;g.lift=lift;
 const face=g.bank>3.7?'right':g.bank<-3.7?'left':'front';
 if(g.face!==face&&!g.key.startsWith('black')){g.face=face;g.el.querySelector('img').src=art(g.key,face)}
 marks();board.children[g.from]?.classList.add('lift-origin');
 // a push that has given rides the finger: back along it and the crew comes back with you; far enough back, off to the
 // side or on to another square, it lets go. One still straining lets go as soon as the finger leaves its square.
 if(g.crew){const [t,off]=along(g,x,y),w=b.width/p.n,away=res.target!==g.armedAt;
  if(g.give){if(t<.3||off>w*.75||(res.target>=0&&away)){g.cool=g.armedAt;disband(g)}else g.ride.goal=t}
  else if(away){g.cool=g.armedAt;disband(g)}
  else if(g.train&&t>=BREAK)give(g)}
 const hr=g.train&&[...rides].find(o=>o.hand===g);if(hr)hand(g,hr);else g.el.classList.remove('sliding');
 if(res.target!==g.shown){clearTimeout(g.hold);g.still=null}
 if(res.target!==g.cool)g.cool=-2;
 g.shown=res.target;
 if(res.target>=0)board.children[res.target].classList.add('drop-target');
 else if(res.aim>=0&&res.aim!==g.from)board.children[res.aim]?.classList.add('drop-blocked');
 // resting on a square for a moment starts the strain; a square only a push can reach starts it at once
 if(res.target>=0&&!g.crew&&g.pushes.includes(res.target)&&g.cool!==res.target)prime(g,true);
 else if(res.target>=0&&!g.crew&&(!g.still||Math.hypot(x-g.still[0],y-g.still[1])>8)){g.still=[x,y];clearTimeout(g.hold);g.hold=setTimeout(()=>prime(g),120)}
 if(g.crew){showCrew(g);if(g.give)return}
 // neighbours lean away from the piece passing over them; a called crew leans into the push instead
 if(g.crew){showCrew(g,g.t??1);return}
 const w=b.width/p.n,[tx,ty]=res.aim>=0?footAt(b,res.aim):[x,fy];
 for(let i=0;i<state.length;i++){
  if(i===g.from||!movable(state[i])||g.crew?.some(([f])=>f===i))continue;
  const [px,py]=footAt(b,i),dx=px-tx,dy=py-ty,d=Math.hypot(dx,dy);if(d>w*1.4)continue;
  const s=(1-d/(w*1.4))*Math.min(w*.08,6),dir=d>5?dx/d:.5,c=board.children[i];
  c.style.setProperty('--nudge-x',s*dir+'px');c.style.setProperty('--nudge-y',(d>5?dy/d*s:s*.3)+'px');c.style.setProperty('--nudge-r',s*dir*.8+'deg');
 }
}
// Push (Marcos, 17 Dec: "if I hold up and keep pushing a piece ... all that can be affected will be affected. Pushing up
// a rook should push with him all other rooks or queens ... Counts as all independent moves but user doesn't have to
// tap tap tap all of them"): hold a drag still on its square for a beat and the line in front of it moves with it:
// each piece of yours standing next in line that can make the same move, rooks and queens on a straight push, bishops
// and queens on a diagonal, knights on the same jump, up to the first square that isn't one. A piece of yours
// elsewhere on the board stays put, even one that could make the move (Marcos, 17 Dec: "Is dragging another
// independent rook with the drag shortcut. Bug"). The pawn moves alone. Each is its own move, black answering each,
// played front first so a piece ahead clears the way for the one behind.
const HOLD=450;
const kinds=(t,dx,dy)=>{const straight=!dx||!dy,diag=Math.abs(dx)===Math.abs(dy),jump=Math.abs(dx*dy)===2;
 return t==='R'||t==='@'||t==='Q'?(straight?'RQ@':diag?'BQ@':''):t==='B'?(diag?'BQ@':''):t==='N'?(jump?'N':''):''};
// the moves of a push, in the order they're played. When the dragged piece can make its move now, it goes first and the
// rest follow front first. When one of yours stands in its way (Marcos, 17 Dec: "Rook is not pushing his next rook
// up"), the line moves as a train: the piece in front goes first, and the dragged one steps into the square it left.
function crew(from,to){
 const n=p.n,dx=to%n-from%n,dy=Math.floor(to/n)-Math.floor(from/n),join=kinds(state[from],dx,dy);if(!join)return null;
 const ahead=i=>i%n*dx+Math.floor(i/n)*dy,who=[];
 for(let x=from%n+dx,y=Math.floor(from/n)+dy;x>=0&&x<n&&y>=0&&y<rows();x+=dx,y+=dy){const i=y*n+x;if(!join.includes(state[i]))break;who.push(i)}
 const free=moves(state,p,from).includes(to),order=free?who:[...who,from];
 order.sort((a,b)=>ahead(b)-ahead(a)||(a===from?-1:b===from?1:0));
 let sim=free?apply(state,from,to,p):state;const out=free?[[from,to]]:[];
 for(const f of order){const x=f%n+dx,y=Math.floor(f/n)+dy,t=y*n+x;if(x<0||x>=n||y<0||y>=rows())continue;
  if(moves(sim,p,f).includes(t)){out.push([f,t]);sim=apply(sim,f,t,p)}}
 return out.some(([f])=>f===from)?out:null;
}
// squares the dragged piece can reach only by pushing the piece in front of it along: one step (one jump for a knight)
function pushOnly(from){
 const t=state[from],n=p.n,x=from%n,y=Math.floor(from/n),out=[];
 const steps=t==='N'?[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]]:[[0,-1],[0,1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
 for(const [dx,dy] of steps){const a=x+dx,c=y+dy;if(a<0||a>=n||c<0||c>=rows())continue;const to=c*n+a;
  if(!movable(state[to])||!kinds(t,dx,dy).includes(state[to]))continue;if(crew(from,to))out.push(to)}
 return out;
}
// What a push will really do, worked out when it is called: each move in turn with black's answer to it. All of yours
// show at once and black's answers play after, so the push keeps the longest run that ends the same either way; a
// piece whose move black would spoil stays home and doesn't pretend to come along.
function forecast(plan,from){
 let s=state;const seq=[];
 for(const [f,t] of plan){
  if(!movable(s[f])||!moves(s,p,f).includes(t))break;
  const w=apply(s,f,t,p);if(solved(w,p))break;
  const r=reply(w,p,true),go=r&&!r.none?r:null;
  s=go?go.b:w;seq.push({from:f,to:t,r,go,after:s});
  if(go?.hero)break;
 }
 const need=seq.findIndex(m=>m.from===from)+1;if(!need)return null;
 for(let m=seq.length;m>=need;m--){
  let d=state;for(let i=0;i<m;i++)d=apply(d,seq[i].from,seq[i].to,p);
  for(let i=0;i<m;i++){const go=seq[i].go;if(go)d=apply(d,go.from,go.to)}
  if(d===seq[m-1].after)return m>1?seq.slice(0,m):null;
 }
 return null;
}
// The crew has weight (Marcos, 17 Dec: "add some friction and tension so it feels like it's starting to give in for the
// push and then it does. Momentum yes. But no spring bounce"). Held on its square, the push first strains: the pieces
// in line creep a few px, harder the longer you hold; then they give and ride the finger. They follow it on a
// critically damped spring, so they carry momentum and catch up, but they never pass where they're headed, and come
// home the same way. Driven frame by frame, not by CSS transitions, so a frame never jumps.
const W_TENSE=16,W_GIVE=19,CREEP=.16,STRAIN=650,BREAK=.85;
const rides=new Set();let rideFrame=0;
function ride(pairs){
 const b=board.getBoundingClientRect(),cells=pairs.map(([f,to])=>{const [fx,fy]=footAt(b,f),[tx,ty]=footAt(b,to);return [f,tx-fx,ty-fy,state[f]]});
 const r={cells,els:[],p:0,v:0,goal:0,w:W_TENSE,tense:null,done:null,last:performance.now()};bind(r);
 const els=r.els;
 for(const o of rides)if(o.els.some(([e])=>els.some(([x])=>x===e))){r.p=o.p;r.v=o.v;rides.delete(o)}
 rides.add(r);if(!rideFrame)rideFrame=requestAnimationFrame(rideTick);return r;
}
// the pieces a ride moves, found again on the board as it is drawn now: a redraw mid-slide carries the slide on
function bind(r){
 r.els=[];for(const [f,dx,dy,t] of r.cells){const c=board.children[f];if(!c||state[f]!==t)continue;
  for(const el of c.querySelectorAll('.figure,.shade')){el.classList.add('pushed');r.els.push([el,dx,dy])}}
 paintRide(r);
}
function paintRide(r){for(const [el,dx,dy] of r.els)el.style.translate=`${dx*r.p}px ${dy*r.p}px`}
function endRide(r){rides.delete(r);for(const [el] of r.els){el.style.translate='';el.classList.remove('pushed')}}
function rideTick(now){
 rideFrame=0;
 for(const r of [...rides]){
  if(!r.els.length||!r.els[0][0].isConnected){rides.delete(r);continue}
  const dt=Math.min(.05,(now-r.last)/1000);r.last=now;
  if(r.tense)r.goal=r.tense(now);
  if(reduce.matches){r.p=r.goal;r.v=0}
  else for(let n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;n--;){
   const x=r.p-r.goal;r.v+=(-r.w*r.w*x-2*r.w*r.v)*h;const np=r.p+r.v*h;
   if((np-r.goal)*x<0){r.p=r.goal;r.v=0}else r.p=np}
  paintRide(r);if(r.hand&&gest===r.hand)hand(r.hand,r);
  if(r.done&&Math.abs(r.p-r.goal)<.004&&Math.abs(r.v)<.08){r.p=r.goal;paintRide(r);const d=r.done;r.done=null;rides.delete(r);d(r)}
 }
 if(rides.size)rideFrame=requestAnimationFrame(rideTick);
}
// what a push will be, worked out once the finger rests on a square; the strain starts
function prime(g,train=false){
 if(gest!==g||g.shown<0||g.crew)return;
 if(!ready()){clearTimeout(g.hold);g.hold=setTimeout(()=>prime(g,train),120);return}
 const seq=forecast(crew(g.from,g.shown)||[],g.from);if(!seq)return;
 g.armedAt=g.shown;g.seq=seq;g.crew=seq.filter(m=>m.from!==g.from).map(m=>[m.from,m.to]);g.train=train;g.give=false;
 const [ox,oy]=footAt(g.bounds,g.from),[tx,ty]=footAt(g.bounds,g.shown);g.vec=[tx-ox,ty-oy];
 // the strain: the line gives a little, more the longer you hold and, pushing a line, the harder you push; it breaks
 // after STRAIN ms, or once the finger has pushed BREAK of the way
 const r=g.ride=ride(g.crew),t0=performance.now();r.w=W_TENSE;if(train)r.hand=g;
 r.tense=now=>{const k=Math.min(1,(now-t0)/STRAIN);let s=CREEP*k*k;
  if(train&&g.lx!=null)s=Math.max(s,CREEP*Math.min(1,along(g,g.lx,g.ly)[0]/BREAK)**2);return s};
 clearTimeout(g.hold);g.hold=setTimeout(()=>give(g),STRAIN);
}
// the strain breaks: the crew lets go and rides the finger
// Pushing a line, the piece in your hand leans on the one in front: it can't run ahead of the line, only press into it
// a little, so it moves when the line moves. Once the line gives it comes down off your finger onto the board and
// slides with it, right behind the piece it pushes, so letting go sets it down where it already is (Marcos, 17 Dec:
// "The rook glitches when I let it go after a push": it hung a lift above its square and dropped back on release).
function hand(g,r){
 const now=performance.now(),dt=Math.min(.05,(now-(r.hl??now))/1000);r.hl=now;
 const down=g.give&&g.ride===r?1:0;r.hq??=0;r.hv??=0;
 for(let n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;n--;){const x=r.hq-down;r.hv+=(-400*x-40*r.hv)*h;const nq=r.hq+r.hv*h;r.hq=(nq-down)*x<0?down:nq;if(r.hq===down)r.hv=0}
 const [vx,vy]=g.vec,l=vx*vx+vy*vy||1,t=((g.lx-g.x)*vx+(g.ly-g.y)*vy)/l,k=t>r.p?(t-r.p)*-.75:0;
 const ax=g.lx+k*vx,ay=g.ly-g.lift+k*vy,[ox,oy]=footAt(g.bounds,g.from),bx=ox+r.p*vx,by=oy+r.p*vy,q=r.hq;
 place(g,ax+(bx-ax)*q,ay+(by-ay)*q,g.bank*(1-q));g.el.classList.toggle('sliding',q>.5);
}
function give(g){
 if(gest!==g||!g.crew||g.give)return;
 g.give=true;haptic(12);const r=g.ride;r.tense=null;r.w=W_GIVE;r.goal=g.lx==null?1:along(g,g.lx,g.ly)[0];
 showCrew(g);
}
// how far along its push the finger has gone since it took the piece: 0 where it took it, 1 a whole push on
function along(g,x,y){const [vx,vy]=g.vec,l=vx*vx+vy*vy||1,dx=x-g.x,dy=y-g.y;
 const t=(dx*vx+dy*vy)/l,off=Math.abs(dx*vy-dy*vx)/Math.sqrt(l);return [Math.max(0,Math.min(1,t)),off]}
function showCrew(g){
 if(!g.give)return;
 for(const [f,to] of g.crew){board.children[to]?.classList.add('drop-target');board.children[f]?.classList.add('crew')}
}
// letting go of a push, or pulling back from it: the crew comes home, carried, without a bounce
function disband(g){
 const r=g.ride;g.crew=null;g.seq=null;g.ride=null;g.give=false;g.armedAt=-1;clearTimeout(g.hold);g.still=null;
 if(r){r.tense=null;r.w=W_GIVE;r.goal=0;r.done=endRide}
}
// a push let go on its square: each piece of it is its own move, with its own turn in the log; the crew finishes its
// slide, then black answers the moves in the order they were played
function commit(g){
 const seq=g.seq,b=g.bounds,r=g.ride;g.crew=null;clearTimeout(evaTimer);evaText='';
 if(!log.active())log.begin(index+1,state);
 const start=state;let given=gave;const kicks=[];
 for(const m of seq){
  history.push({state,count,took,gave:given});
  const before=state[m.from],victim=state[m.to];
  if(isBlack(victim)){took++;const [fx,fy]=footAt(b,m.from),[tx,ty]=footAt(b,m.to);kicks.push([m.to,tx-fx,ty-fy])}
  const yours=`${before==='@'?'Q':before}${square(m.from,p)}-${square(m.to,p)}${isBlack(victim)?' takes '+victim:''}`;
  state=apply(state,m.from,m.to,p);count++;
  const go=m.go,rr=m.r;
  log.turn({n:count,you:yours,black:go?{move:`${state[go.from]}${square(go.from,p)}-${square(go.to,p)}${go.quiet?'':' takes '+state[go.to]}`,why:go.why,weighed:go.options}:{move:'stays',why:rr?.why,weighed:rr?.options},board:go?go.b:state});
  if(go&&!go.quiet&&!go.hero)given++;
  state=m.after;
 }
 let shown=start;for(const m of seq)shown=apply(shown,m.from,m.to,p);
 for(const [i,dx,dy] of kicks)kick(lift(i),dx,dy,.04);
 selected=-1;busy=true;board.children[g.from]?.classList.add('lift-origin');
 // the piece in hand goes down on its square as the crew ends its slide; the board is redrawn once both are there
 const el=g.el,[x,y]=footAt(b,g.armedAt);el.querySelector('img').src=art(g.key);el.classList.add('settle');el.style.setProperty('--settle-ms','170ms');place(g,x,y);
 let left=2;const both=()=>{if(--left)return;
  state=shown;render();el.remove();
  const blacks=seq.map(m=>m.go).filter(Boolean);
  const play=k=>{if(k>=blacks.length){busy=false;deadEnd();return}const go=blacks[k];eat({...go,b:apply(state,go.from,go.to)},()=>play(k+1))};
  eatTimer=setTimeout(()=>play(0),reduce.matches?0:blacks.length?200:0)};
 setTimeout(both,reduce.matches?0:180);
 if(r){r.tense=null;r.w=W_GIVE;r.goal=1;r.done=rr=>{for(const [e] of rr.els)e.classList.remove('pushed');both()};if(!rides.has(r)){rides.add(r);if(!rideFrame)rideFrame=requestAnimationFrame(rideTick)}}else both();
}
function settle(g,to,back=false){
 const el=g.el,[x,y]=footAt(g.bounds,to),dest=board.children[to];
 dest?.classList.add('landing-piece');el.querySelector('img').src=art(g.key);
 const ms=reduce.matches?0:back?240:160;
 el.classList.add('settle');el.style.setProperty('--settle-ms',ms+'ms');place(g,x,y);
 const done=()=>{el.remove();board.children[to]?.classList.remove('landing-piece')};
 ms?setTimeout(done,ms+24):done();
}
function cancelDrag(animate=true){const g=gest;snd.slideEnd();gest=null;clearTimeout(g?.hold);if(g?.crew)disband(g);marks();if(g?.el){animate?settle(g,g.from,true):g.el.remove()}}
// The drop goes where the highlight was (Marcos, 16 Dec: "the square ... is highlighted but when i let go it doesn't
// go there"): a finger leaving the glass reports a point a few px off its last move, and reading the drop again from
// that point could tip it to another square or none. What you see lit is where it lands, even when the system
// interrupts the gesture.
function drop(g){
 const target=g.shown??-1;clearTimeout(g.hold);
 if(target>=0&&g.crew&&g.give&&g.armedAt===target&&!busy){commit(g);return}
 if(g.crew)disband(g);
 snd.slideEnd();
 if(target>=0&&attempt(g.from,target))settle(g,target);
 else{selected=-1;render();settle(g,g.from,true);snd.back()}
}
board.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||gest||busy||view!=='play')return;const c=e.target.closest('.cell');if(!c)return;
 e.preventDefault();setTouch(e.pointerType!=='mouse');if(movable(state[+c.dataset.i])&&!solved(state,p)){snd.pick();haptic(4)}gest={id:e.pointerId,from:+c.dataset.i,x:e.clientX,y:e.clientY,dragging:false,bounds:board.getBoundingClientRect()};
 board.setPointerCapture(e.pointerId);
});
board.addEventListener('pointermove',e=>{
 if(!gest||gest.id!==e.pointerId||solved(state,p))return;
 const g=gest,t=state[g.from];
 if(!g.dragging&&movable(t)&&Math.hypot(e.clientX-g.x,e.clientY-g.y)>6){
  g.dragging=true;selected=g.from;g.pushes=t==='*'?[]:pushOnly(g.from);g.legal=[...moves(state,p,g.from),...g.pushes];render();
  g.key=asset(t==='@'?'Q':t==='*'?p.hero:t,t==='@');
  g.el=document.createElement('div');g.el.className='lifted';g.el.setAttribute('aria-hidden','true');
  g.el.style.setProperty('--cell',g.bounds.width/p.n+'px');for(const k of ['sw','sr','fx','fy'])g.el.style.setProperty('--'+k,sprite.css[k]);
  g.el.innerHTML=`<div class="spot"></div><div class="model"><img src="${art(g.key)}" alt="" draggable="false"><i class="ft"></i><i class="tp"></i></div>`;
  document.body.append(g.el);snd.hold();haptic(6);
 }
 if(g.dragging){e.preventDefault();drag(g,e.clientX,e.clientY)}
});
board.addEventListener('pointerup',e=>{
 if(!gest||gest.id!==e.pointerId)return;
 const g=gest;gest=null;marks();
 if(!g.dragging){if(squareAt(g.bounds,p.n,rows(),e.clientX,e.clientY)===g.from)tap(g.from);return}
 drop(g);
});
for(const ev of ['pointercancel','lostpointercapture'])board.addEventListener(ev,e=>{
 if(gest?.id!==e.pointerId)return;
 const g=gest;if(g.dragging&&g.el&&(g.shown??-1)>=0){gest=null;marks();drop(g)}else cancelDrag();
});
board.addEventListener('contextmenu',e=>e.preventDefault());
board.addEventListener('click',e=>{if(e.detail===0){const c=e.target.closest('.cell');if(c)tap(+c.dataset.i)}});

// home: the puzzle box
// 200 puzzles in ten chapters (Marcos, 18 Dec): each chapter opens with its number and name, and each theme is a row of
// four under its own name, the mix last
function shelf(){
 // bookmarked puzzles keep a shelf of their own at the top of the box (Marcos, 19 Dec: "bookmarked puzzles go into the
 // puzzle box"), the same tiles, carried there by their own copies
 const marks=Object.keys(saved.marks).map(Number).filter(i=>saved.marks[i]&&i<shown()).sort((a,b)=>a-b);
 $('box').innerHTML=(marks.length?`<div class="chap bm"><b data-t="Bookmarks">${t('Bookmarks')}</b><i></i></div>`+marks.map(i=>tileFor(puzzles[i],i,true)).join(''):'')+puzzles.slice(0,shown()).map((q,i)=>{
  const was=puzzles[i-1],ch=q.chapter!=null&&(!was||was.chapter!==q.chapter)?`<div class="chap"><span class="cn">${String(q.chapter+1).padStart(2,'0')}</span><b data-t="${chapters[q.chapter].name}">${t(chapters[q.chapter].name)}</b><i></i></div>`:'';
  const th=q.chapter!=null&&(!was||ch||(q.mix?!was.mix:was.theme!==q.theme||was.mix))?`<div class="th" data-t="${q.mix?'Mix':q.name}">${q.mix?t('Mix'):t(q.name)}</div>`:'';
  return ch+th+tileFor(q,i)}).join('');
}
function tileFor(q,i,bm=false){{
  const cells=[...q.start].map((t,j)=>`<i class="${j===q.goal?'g ':''}${t==='_'?'x':t==='#'?'w':(q.rise||[]).some(r=>r[0]===j)?'r'+(t==='*'?' h':isBlack(t)?' s':t!=='.'?' p':''):t==='*'?'h':isBlack(t)?'s':t!=='.'?'p':''}"></i>`).join('');
  const b=saved.best[i],st=saved.stars3[i]||0;
  const lk=locked(i)&&!b;
  return `<button class="tile${i===index?' current':''}${lk?' locked':''}${saved.marks[i]?' marked':''}${bm?' bm':''}" type="button" data-l="${i}"><span class="mini${i<CROWN_HINT&&crownCol(q)>=0?' crown':''}" style="--cc:${Math.max(0,crownCol(q))}"><span class="mini-grid">${cells}</span></span><b>${pad(i)}<small class="${b?'done':''}" aria-label="${lk?'locked':st?st+' stars':'not solved'}">${st?'★'.repeat(st)+'☆'.repeat(3-st):'—'}</small></b></button>`;
}}
function show(v){
 const from=$(view),to=$(v);if(v===view)return;
 from.classList.add('out');
 setTimeout(()=>{from.hidden=true;from.classList.remove('out');to.classList.add('out');to.hidden=false;view=v;tally();requestAnimationFrame(()=>requestAnimationFrame(()=>to.classList.remove('out')))},reduce.matches?0:200);
}
// the puzzle box scrolls as one page (Marcos, 17 Dec: "the whole title should move with the puzzles, this fake indented
// mask under the squiggle line looks awful"): the box runs from the frame's top, and the header rides its scroll, so
// header, title and puzzles go up together and off the top of the frame, with no cut between them.
// Pulled down, the header stuttered (Marcos, 17 Dec: "When swiping down on the menu the upper most header text
// stutters"): it was moved by script from the scroll, a frame behind, and iOS's bounce runs off the main thread. Now, as
// a finger or wheel starts on the box, the header is docked into the box at the very place it shows, so the box carries
// it natively, bounce and all; leaving, it is undocked where it shows and eases home. One header, moved between parents.
let undock=()=>{};
{const top=document.querySelector('.top'),home=$('home');let docked=false;
 const tall=()=>{if(!docked)rs.style.setProperty('--top-h',top.offsetHeight+'px')};tall();
 const dock=()=>{
  if(docked||view!=='home'||rs.classList.contains('flying'))return;
  const hr=top.getBoundingClientRect(),mr=home.getBoundingClientRect();docked=true;
  top.style.transition='none';top.style.translate='0px';top.classList.add('docked');
  Object.assign(top.style,{top:hr.top-mr.top-home.clientTop+home.scrollTop+'px',left:hr.left-mr.left-home.clientLeft+'px',width:hr.width+'px'});
  home.prepend(top);
 };
 undock=()=>{
  if(!docked)return;docked=false;top.classList.remove('docked');for(const k of ['top','left','width'])top.style[k]='';
  top.style.transition='none';top.style.translate=`0 ${-home.scrollTop}px`;rs.insertBefore(top,rs.firstElementChild);top.offsetHeight;
 };
 addEventListener('resize',()=>{undock();tall()});
 for(const ev of ['touchstart','pointerdown','wheel'])home.addEventListener(ev,dock,{passive:true,capture:true});
 home.addEventListener('scroll',()=>{if(view==='home'&&!docked){top.style.transition='none';top.style.translate=`0 ${-home.scrollTop}px`}},{passive:true});
 // leaving the box, the header comes home with the fade; coming back, it takes the box's scroll again
 const was=show;show=v=>{if(v===view)return;undock();top.style.transition='';top.style.translate=v==='home'?`0 ${-home.scrollTop}px`:'';was(v)}}
// the board and its tile are one thing (Marcos, 17 Dec: "When going back home the board should convert itself into the
// flat one that represents it and go into it. When coming back or opening the puzzle the pieces fly into the board"):
// going home, the board shrinks and flies into its tile in the box, handing over to the flat tile as it lands; coming
// back or opening a puzzle, it grows out of its tile into its place, empty, and the pieces fly in as it settles.
// Smoother (Marcos, 17 Dec: "Transition ought to be smoother. Between screens"): the heavy part (building the puzzle,
// shelving the pieces) is done first and the flight waits two frames for it to paint, so its first frames are never the
// ones that drop; a longer, softer ease, the same both ways; and the two boards cross for longer, one fading into the other.
const FLY=+new URLSearchParams(location.search).get('fly')||640;
// springs (Marcos, 17 Dec: "let's add a springy tap interaction (on tap and while going back, not when it gets put on
// the felt)"): out of its tile the board flies on an underdamped spring, past its place a touch and back, and tips
// down from overhead to the angle it is played at, past it a little and back (scene3d.js turns the camera by
// window.__rqTip, read on the same clock). Going back it is lifted first, a small pop up off the tray's place, then
// flies home and tips up on a critically damped spring: it comes down onto the felt and stays, no bounce.
const under=(w,z)=>{const d=w*Math.sqrt(1-z*z);return t=>1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t))};
const crit=w=>t=>1-(1+w*t)*Math.exp(-w*t);
const sstep=(a,b,t)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x)};
const OUT={move:under(14,.7),tip:under(12,.62),end:.8},HOME={pop:.13,move:crit(13),tip:crit(12),end:.79};
function fly(toHome,i){
 snd.fly();snd.setScene(toHome?'home':'play');snd.setSong(toHome?-1:index);
 const home=$('home'),play=$('play'),shell=document.querySelector('.board-shell'),top=document.querySelector('.top');
 undock();
 if(reduce.matches||busy&&!toHome){if(toHome){shelf();show('home')}else{if(i!==index)open(i);show('play')}return}
 clearTimeout(eatTimer);for(const c of board.querySelectorAll('.arrive'))c.classList.remove('arrive');
 if(toHome)shelf();
 home.hidden=false;play.hidden=false;home.classList.remove('out');play.classList.remove('out');
 const tile=(fromBm&&$('box').querySelector(`.tile.bm[data-l="${i}"]`))||$('box').querySelector(`.tile:not(.bm)[data-l="${i}"]`),mini=tile.querySelector('.mini');
 if(toHome){const r=tile.getBoundingClientRect(),h=home.getBoundingClientRect(),foot=h.bottom-120;
  if(r.bottom>foot)home.scrollTop+=r.bottom-foot;else if(r.top<h.top+60)home.scrollTop-=h.top+60-r.top}
 // out of its tile a puzzle always starts from its beginning: nothing of a game left half way, or won, is kept (Marcos,
 // 17 Dec: "if user completes a puzzle and goes to main it stays red, it should go back to the beginning. Don't save mid
 // states")
 else{holdGather=true;open(i);holdGather=false}
 // a won board takes its red home with it, fading as it flies, so it lands as the tile it is (style.css, .flood.leave)
 if(toHome){$('flood').classList.add('leave');if($('bar').classList.contains('open'))hideResult()}
 busy=true;tile.classList.add('hold');
 shell.style.transition='none';mini.style.transition='none';
 const A=shell.getBoundingClientRect(),B=mini.getBoundingClientRect(),sc=Math.min(B.width/A.width,B.height/A.height);
 const dx=B.left+B.width/2-A.left-A.width/2,dy=B.top+B.height/2-A.top-A.height/2;
 // the 3D board tips only once it stands in 3D; before that the flat render flies as it did
 const tips=document.documentElement.classList.contains('relit');
 const S=toHome?HOME:OUT,T=S.end*1000;
 // where the board is at a time t (s) since the flight began: how far along its way (0 at its place, 1 in its tile), its
 // tip, its pop, and the two boards' share of the picture
 const at=t=>{
  if(toHome){const u=Math.max(0,t-S.pop),m=S.move(u),pop=.035*Math.sin(Math.PI*Math.min(1,t/(S.pop*2)))*(1-sstep(0,S.pop*2,u));
   return{p:m,tip:S.tip(u),k:1+pop,op:1-sstep(T/1000-.34,T/1000-.04,t),mop:sstep(T/1000-.4,T/1000-.1,t)}}
  const m=S.move(t);return{p:1-m,tip:1-S.tip(t),k:1,op:sstep(0,.28,t),mop:1-sstep(0,.28,t)};
 };
 // the drawing and the board are one thing in flight (Marcos, 17 Dec: "the board and the drawing has to match in motion
 // and proportions so it feels like a natural transition"): the tile's drawing rides on the board, the same width, and
 // it is the tray's top seen from the angle the board is at: in an orthographic view its depth shortens by the sine of
 // the angle, and it sits above the tray's middle (the point the board turns about, halfway down its thickness) by
 // that height times the cosine. So wherever one hands over to the other, square lies on square. Its size is taken
 // unscaled, so a tile still pressed goes on from where it was
 const Bw=mini.offsetWidth||B.width,E=52*Math.PI/180,TW=4.28,UP=.04+.115;   // the tray 4.28 wide; its top .155 above its middle
 const put=t=>{const f=at(t),s=(1+(sc-1)*f.p)*f.k,m=A.width*s/Bw,a=E+(tips?f.tip:0)*(Math.PI/2-E),u=A.width*s*.9953/TW;
  shell.style.translate=`${dx*f.p}px ${dy*f.p}px`;shell.style.scale=s;
  mini.style.translate=`${-dx*(1-f.p)}px ${-dy*(1-f.p)-UP*Math.cos(a)*u}px`;mini.style.scale=`${m} ${m*Math.sin(a)}`;
  const o=window.__rqFlyOp;shell.style.opacity=o?o[0]:f.op;mini.style.opacity=o?o[1]:f.mop;shell.style.setProperty('--tip',tips?f.tip:0)};   // __rqFlyOp: a test's fixed share
 let t0=null;
 const clock=now=>window.__rqFlyT??(t0===null?0:Math.max(0,(now-t0)/1000));   // __rqFlyT: a test's clock
 window.__rqTip=tips?now=>at(clock(now)).tip:null;
 // the bar and the header's keys swap from one screen's to the other's by a fade, half way, never at once (Marcos, 18
 // Dec: "When coming back and forth the menu the ui flickers into the other one. Looks bad. Fade it")
 put(0);rs.classList.add('flying','swap',toHome?'pre-home':'pre-play');
 const swapAt=setTimeout(()=>{view=toHome?'home':'play';tally();rs.classList.remove('swap')},Math.round(T*.42));
 requestAnimationFrame(()=>requestAnimationFrame(now0=>{
  t0=now0;rs.classList.add(toHome?'to-home':'to-play');rs.classList.remove('pre-home','pre-play');
  undock();top.style.transition='';top.style.translate=toHome?`0 ${-home.scrollTop}px`:'';
  if(!toHome)gather(FLY*.5);
  const step=now=>{const t=clock(now);put(t);if(t*1000<T||window.__rqFlyT!=null)requestAnimationFrame(step);else done()};
  requestAnimationFrame(step);
  const done=()=>{
   window.__rqTip=null;clearTimeout(swapAt);rs.classList.remove('swap');
   (toHome?play:home).hidden=true;rs.classList.remove('flying','to-home','to-play');tile.classList.remove('hold');
   for(const e of [shell,mini]){e.style.transition='';e.style.translate='';e.style.scale='';e.style.opacity=''}shell.style.removeProperty('--tip');
   view=toHome?'home':'play';if(toHome)busy=false;tally();
  };
 }));
}
// a tile pressed gives under the finger and springs back when let go (Marcos, 17 Dec: "a springy tap interaction")
$('box').addEventListener('pointerdown',e=>{const t=e.target.closest('.tile');if(t)t.classList.add('press')});
for(const ev of ['pointerup','pointercancel','pointerleave'])$('box').addEventListener(ev,e=>{for(const t of $('box').querySelectorAll('.tile.press'))t.classList.remove('press')});
$('box').addEventListener('scroll',()=>{for(const t of $('box').querySelectorAll('.tile.press'))t.classList.remove('press')},{passive:true});
// a long press on a tile bookmarks it, or takes the bookmark off (Marcos, 19 Dec: "Long pressing puzzles on main
// bookmarks then and remove bookmark"): the ribbon drops or lifts, and the shelf at the top gains or gives up the tile
// with the pressed one held where it is (zero jerks)
let fromBm=false,holdT=0,held=false,hx=0,hy=0;
function setMark(i,on){
 if(on)saved.marks[i]=true;else delete saved.marks[i];keep();
 if(i===index){$('mark').setAttribute('aria-pressed',on);$('mark').classList.remove('pop');void $('mark').offsetWidth;$('mark').classList.add('pop')}
}
let tucking=null;const untuck=()=>{clearTimeout(holdT);if(tucking){for(const x of $('box').querySelectorAll(`.tile[data-l="${tucking}"]`))x.classList.remove('tuck');tucking=null}};
$('box').addEventListener('pointerdown',e=>{const t=e.target.closest('.tile');if(!t||t.classList.contains('locked')&&!lab())return;held=false;hx=e.clientX;hy=e.clientY;untuck();
 // a kept one starts to tuck its ribbon in as the press begins
 if(saved.marks[+t.dataset.l]){tucking=t.dataset.l;t.classList.add('tuck')}
 holdT=setTimeout(()=>{
  for(const x of $('box').querySelectorAll('.tile.tuck'))x.classList.remove('tuck');tucking=null;
  held=true;const i=+t.dataset.l,on=!saved.marks[i],home=$('home'),y0=t.getBoundingClientRect().top,bm=t.classList.contains('bm');
  setMark(i,on);haptic(on?[10,40,14]:12);snd.key(on?'on':'off');t.classList.remove('press');
  for(const x of $('box').querySelectorAll(`.tile[data-l="${i}"]`)){if(!on){x.classList.add('swoosh');setTimeout(()=>x.classList.remove('swoosh'),260)}x.classList.toggle('marked',on)}
  // the shelf changes once the ribbon has moved, the pressed tile held at its place on the screen
  setTimeout(()=>{shelf();const n=$('box').querySelector(`.tile${bm&&on?'.bm':':not(.bm)'}[data-l="${i}"]`);if(n){home.scrollTop+=n.getBoundingClientRect().top-y0;n.classList.add('mark-tick')}},on?380:220);
 },480)});
$('box').addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-hx,e.clientY-hy)>8)untuck()},{passive:true});
for(const ev of ['pointerup','pointercancel'])$('box').addEventListener(ev,untuck);
$('box').addEventListener('scroll',untuck,{passive:true});
$('box').addEventListener('contextmenu',e=>{if(e.target.closest('.tile'))e.preventDefault()});
$('box').addEventListener('click',e=>{const t=e.target.closest('.tile');if(!t||rs.classList.contains('flying'))return;
 if(held){held=false;return}
 fromBm=t.classList.contains('bm');
 // a locked one shakes no, a small wobble on a spring, and stays shut
 if(t.classList.contains('locked')&&!lab()){t.classList.remove('nope');void t.offsetWidth;t.classList.add('nope');haptic([8,60,8]);snd.key('nope');return}
 fly(false,+t.dataset.l)});
$('homeKey').onclick=()=>{if(rs.classList.contains('flying'))return;if(view==='home')fly(false,index);else fly(true,index)};
// reset (Marcos, 17 Dec): always a slide to confirm ("Reset requires slide always, even when going back to the menu");
// at the start, where there is nothing to reset, the slide goes back a puzzle (the menu from the first). A keyboard press, or Repeat on the win card, acts straight away.
function atStart(){return !history.length&&!count&&!ending}
function back(){if(index>0)open(index-1);else fly(true,index)}
$('reset').onclick=e=>{if(view!=='play'||ending)return;if($('bar').classList.contains('open')){snd.key('close');return reload()}if(e.detail===0)atStart()?back():reload()};
{
 // Adelante's SolicitarSlider, in plain DOM: the key stretches (width = 48 + pull) and never past the well: pulled on,
 // it squishes; ticks at each quarter; red from half way, where letting go resets (Marcos: "around half way is enough")
 const key=$('reset'),slide=$('slide'),g={on:false},K=48,TAP=4,NUDGE=32,ARMED=1600,TAPPED=1100;   // a tap folds back on its own soon (Marcos, 17 Dec: "don't leave it there if the user just tapped")
 // how far it may grow: shorter, and never over the line of text beside it (Marcos, 17 Dec: "when it grows it cannot
 // overlap previous text"): from the slide's right end to 10 px past the end of the longer of the two lines
 let room=110;
 const measure=()=>{const r=document.createRange(),end=Math.max(...['big','small'].map(id=>{const e=$(id);r.selectNodeContents(e);return Math.min(e.getBoundingClientRect().right,r.getBoundingClientRect().right)}));
  room=Math.round(Math.max(56,Math.min(120,slide.getBoundingClientRect().right-54-end-10)))};
 const reach=()=>room;
 const SQ='';
 const EASE={drag:'',back:',width .38s cubic-bezier(.3,1.3,.5,1)'+SQ,pop:',width .26s cubic-bezier(.3,1.8,.5,1)'+SQ,slam:',width .18s cubic-bezier(.4,0,.2,1)'+SQ};
 // squishy (Marcos, 17 Dec, with a drawing: "that's how I expect it to behave"): at the well's end the key keeps its
 // length, pinned at both ends, and pushed on its left end flares, up and down, the way a soft hose spreads against a
 // wall: full height at the wall, easing back into the band along a concave curve. One element: the key grows taller
 // and is cut to that shape (clip-path), so the icon keeps its place and shape. Let go and the flare springs back.
 const R=8;
 const flareShape=(w,F)=>{const H=K+2*F,L=Math.min(w*.5,34+F*2.4),rl=Math.min(R+F*.4,(H)/2),cy=F;
  return `path('M ${w-R} ${cy} Q ${w} ${cy} ${w} ${cy+R} L ${w} ${cy+K-R} Q ${w} ${cy+K} ${w-R} ${cy+K} L ${L} ${cy+K} C ${L*.42} ${cy+K} ${L*.34} ${H} ${rl} ${H} Q 0 ${H} 0 ${H-rl} L 0 ${rl} Q 0 0 ${rl} 0 C ${L*.34} 0 ${L*.42} ${cy} ${L} ${cy} Z')`};
 let F=0,flareRaf=0;
 const setFlare=f=>{F=f;const w=key.offsetWidth;
  if(Math.abs(f)<.2){key.style.clipPath='';key.style.height='';key.style.top='';return}
  key.style.height=K+2*f+'px';key.style.top=3-f+'px';key.style.clipPath=flareShape(w,f)};
 const relax=()=>{cancelAnimationFrame(flareRaf);const f0=F,t0=performance.now();if(!f0)return;
  const tick=t=>{const s=(t-t0)/1000,f=f0*Math.exp(-s/.11)*Math.cos(s*2*Math.PI/.3);setFlare(Math.max(-3,f));if(s<.7)flareRaf=requestAnimationFrame(tick);else setFlare(0)};
  flareRaf=requestAnimationFrame(tick)};
 const knob=(s,how)=>{const m=reach(),over=Math.max(0,s-m);
  key.style.transition='background .2s,color .2s,box-shadow .2s'+EASE[how];
  key.style.width=K+Math.min(s,m)+'px';
  if(how==='drag'){cancelAnimationFrame(flareRaf);setFlare(over?20*(1-Math.exp(-over/110)):0)}else relax();
  slide.style.setProperty('--fill',Math.max(0,Math.min(1,s/m)));slide.classList.toggle('ready',s>=m*.5)};
 let foldT=0;
 const fold=(wait=380)=>{clearTimeout(foldT);knob(0,'back');slide.classList.remove('ready');setTimeout(()=>{if(!g.on&&!g.armed){slide.classList.remove('active','done');key.style.width='';setFlare(0)}},wait)};
 const arm=()=>{clearTimeout(foldT);g.armed=true;slide.style.setProperty('--T',reach()+'px');slide.classList.add('active')};
 const disarm=()=>{g.armed=false;fold()};
 document.addEventListener('pointerdown',e=>{if(g.armed&&!slide.contains(e.target))disarm()},true);
 key.addEventListener('pointerdown',e=>{
  if($('bar').classList.contains('open')||view!=='play'||ending||key.disabled||!e.isPrimary||slide.classList.contains('done'))return;
  e.preventDefault();
  measure();slide.querySelector('.track span').textContent=t(atStart()?(index?'‹ Previous':'‹ Menu'):'‹ Reset');
  key.setPointerCapture(e.pointerId);Object.assign(g,{on:true,id:e.pointerId,x:e.clientX,s:0,tick:0});arm();knob(0,'drag');haptic(4);snd.key('tap');
 });
 key.addEventListener('pointermove',e=>{if(!g.on||e.pointerId!==g.id)return;g.s=Math.max(0,g.x-e.clientX);knob(g.s,'drag');
  const t=Math.floor(Math.min(1,g.s/reach())*4);if(t!==g.tick&&t>0){haptic(t===4?10:3);if(t>g.tick)snd.notch(t);g.tick=t}});
 const up=e=>{
  if(!g.on||e.pointerId!==g.id)return;g.on=false;
  if(g.s<TAP){knob(NUDGE,'pop');setTimeout(()=>{if(!g.on)knob(0,'back')},180);foldT=setTimeout(disarm,TAPPED)}   // a tap arms it, with the hint
  else if(g.s>=reach()*.5){g.armed=false;knob(reach(),'slam');slide.classList.add('ready','done');haptic(12);snd.slam();const home=atStart();setTimeout(()=>{home?back():reload();fold(420)},480)}
  else{knob(0,'back');slide.classList.remove('ready');foldT=setTimeout(disarm,ARMED)}
 };
 key.addEventListener('pointerup',up);key.addEventListener('pointercancel',up);
 window.resetGlyph=()=>slide.classList.toggle('start',atStart()&&view==='play');
}
// Eva (Marcos, 17 Dec: "shows me the next step in the puzzle from the current one"): the first move of your best line
// from here (the most material, then the fewest moves), worked out off the page's thread and shown on the board.
let evaWorker=null,evaText='',evaTimer;
// black's best defence: each puzzle's whole game, solved once off the page's thread as it opens (table-worker.js); until
// it arrives (a second or two on a phone) black plays on its own reading
// two builders (18 Dec, with the 200: the biggest take seconds on a phone): one for the puzzle on the board, and one that
// builds the next puzzle's while this one is played, so opening it rarely waits. A builder still on a puzzle you left is
// stopped, and only the tables of this puzzle and the next are kept
const tables=[],asked=new Set(),builders=[];
const black=i=>!!puzzles[i]&&/[nbrq]/.test(puzzles[i].start);
function build(i,slot){
 const w=builders[slot];if(w?.i===i)return;
 if(w?.i!=null){w.worker.terminate();asked.delete(w.i);builders[slot]=null}
 asked.add(i);
 try{const worker=builders[slot]?.worker||new Worker(new URL('./table-worker.js',import.meta.url),{type:'module'});
  const me=builders[slot]={worker,i};worker.onmessage=m=>{me.i=null;tookTable(m.data.i,m.data.t)};worker.postMessage({i,start:puzzles[i].start,p:puzzles[i]})}
 catch{import('./forced.js').then(({table})=>setTimeout(()=>tookTable(i,table(puzzles[i].start,puzzles[i],600000)),0))}
}
function ahead(i){const j=i+1;if(black(j)&&tables[j]===undefined&&!asked.has(j))build(j,1)}
function tookTable(i,t){asked.delete(i);if(i!==index&&i!==index+1)return;tables[i]=t||false;if(index!==i)return;ahead(i);if(t)useTable(puzzles[i].goal,t);const go=waiting;waiting=null;go?.()}
// black answers only once it knows its best defence (the table, built while the puzzle before was played, or as it opens): a move
// made before then waits for it, so a quick first move never meets a weaker black
let waiting=null;
const ready=()=>!/[nbrq]/.test(p.start)||tables[index]!==undefined;
function whenReady(fn){if(ready())fn();else waiting=fn}
function defend(i){
 const q=puzzles[i];useTable(-1,null);
 tables.forEach((_,k)=>{if(k!==i&&k!==i+1)delete tables[k]});
 builders.forEach((w,slot)=>{if(w?.i!=null&&w.i!==i&&w.i!==i+1){w.worker.terminate();asked.delete(w.i);builders[slot]=null}});
 if(!black(i)){ahead(i);return}
 if(tables[i]!==undefined){if(tables[i])useTable(q.goal,tables[i]);ahead(i);return}
 if(!asked.has(i))build(i,0);
}
function onLine(at){
 if(!p.line)return null;let b=p.start;
 for(let k=0;k<p.line.length;k++){if(b===at&&k===count)return {move:p.line[k],left:p.line.length-k};b=turn(b,p.line[k][0],p.line[k][1],p,k+1)}
 return null;
}
$('eva').onclick=async()=>{
 if(view!=='play'||busy||ending||solved(state,p)||$('eva').classList.contains('busy'))return;snd.eva();
 const at=state,puzzle=index;$('eva').classList.add('busy');evaText=t('Eva is looking…');tally();
 // on the puzzle's own best line the answer is already known: no waiting
 const known=onLine(at);
 const answer=known||await new Promise(res=>{
  try{evaWorker??=new Worker(new URL('./hint-worker.js',import.meta.url),{type:'module'});evaWorker.onmessage=m=>res(m.data);evaWorker.onerror=()=>res(null);evaWorker.postMessage({start:at,p:{...p,count0:count},table:tables[index]||null})}
  catch{import('./solve.js').then(({material})=>{const r=material(at,{...p,count0:count},900000);res(r&&r.path.length?{move:r.path[0],left:r.moves}:{move:null})})}
 });
 $('eva').classList.remove('busy');
 if(state!==at||index!==puzzle){evaText='';tally();return}
 clearTimeout(evaTimer);
 if(!answer||!answer.move){evaText=t('Eva · no way through · undo');tally();evaTimer=setTimeout(()=>{evaText='';tally()},3200);return}
 const [f,to]=answer.move,pc=state[f]==='*'?'P':state[f]==='@'?'Q':state[f];
 evaText=`Eva · ${pc}${square(f,p)}→${square(to,p)} · `+tt(`${answer.left} left`,`faltan ${answer.left}`);
 if(!log.active())log.begin(index+1,state);log.turn({n:count,eva:`${pc}${square(f,p)}-${square(to,p)}`,left:answer.left});
 // and plays it (Marcos, 17 Dec: "pressing Eva button should do the move"): the two squares light, then the piece goes
 render();board.children[f]?.classList.add('hint-from');board.children[to]?.classList.add('hint-to');busy=true;
 evaTimer=setTimeout(()=>{busy=false;board.querySelectorAll('.hint-from,.hint-to').forEach(c=>c.classList.remove('hint-from','hint-to'));if(state===at&&index===puzzle)attempt(f,to);evaText='';tally()},reduce.matches?0:420);
};
$('next').onclick=()=>{snd.key('open');open((index+1)%shown())};
$('mark').onclick=()=>{const on=!saved.marks[index];setMark(index,on);haptic(on?[10,40,14]:12);snd.key(on?'on':'off')};
// back one move: yours and black's answer to it (Marcos, 17 Dec)
$('undo').onclick=()=>{
 if(view!=='play'||busy||ending||!history.length||solved(state,p))return;snd.undo();
 const h=history.pop();state=h.state;count=h.count;took=h.took;gave=h.gave;selected=-1;crowned=false;
 log.turn({n:count+1,undo:true,board:state});render();
};
// a change of language rewrites what is up now (lang.js)
addEventListener('rq-lang',()=>{if(p)$('label').textContent=t('Puzzle')+' '+pad(index)+(p.name?' · '+t(p.name):'');tally();if($('bar').classList.contains('open'))showResult()});
paintWords();
open(index);
