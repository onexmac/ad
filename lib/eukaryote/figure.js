// Figure 1 of the essay: the timeline, a single bar with continuous zoom and four tracks, Cube OS controls under it.
// Ported as it stood in Marcos's artifact; the page mounts it once the article is in the document.
// The patterns' ink and paper are read from the figure's own tokens (globals.css: --ci, --cp).

/** The narrow tables stack into label/value rows: each cell gets its column's heading as its label. */
export function labelStacks() {
  for (const c of document.querySelectorAll(".stack td:not([data-l])")) {
    let i = 0, p = c;
    while ((p = p.previousElementSibling)) i += p.colSpan;
    c.dataset.l = c.closest("table").rows[0].cells[i]?.textContent || "";
  }
}

export function mountFigure() {
const ed0 = document.getElementById("ed");
if (!ed0 || ed0.dataset.on) return;
ed0.dataset.on = "1";
const tok = getComputedStyle(ed0);
const EV=[
[13800,'Big Bang','Origen del universo observable.',1],
[13600,'Primeras estrellas','Unos 200 Ma después del Big Bang; forjan los primeros carbono, oxígeno y nitrógeno.',3],
[4568,'Nace el Sol','Con él, el sistema solar.',1],
[4540,'Se forma la Tierra','Acreción del planeta; poco después, el impacto que forma la Luna.',2],
[4400,'Océanos','Circones de Jack Hills: ya había corteza y agua líquida (Wilde et al. 2001).',3],
[4200,'LUCA','Último ancestro común universal, ~4.200 Ma (rango 4.090–4.330; Moody et al. 2024). ',1],
[2400,'Gran Oxidación','El oxígeno libre se acumula en la atmósfera. Punto de partida del reloj del oxígeno (sección 3).',2],
[1800,'Primera eucariota','Fósiles de ~1.650–1.750 Ma; los relojes moleculares ubican al ancestro común eucariota hacia 1.800–2.000 Ma. Ocurrió una sola vez.',1],
[575,'Ediacara','Primeros organismos multicelulares grandes.',3],
[538,'Explosión cámbrica','En pocas decenas de millones de años aparecen casi todos los planes corporales animales.',2],
[470,'Plantas en tierra','Las primeras plantas colonizan los continentes.',3],
[375,'Vertebrados en tierra','Los tetrápodos salen del agua.',3],
[252,'Gran extinción','Fin del Pérmico: desaparece cerca del 90% de las especies marinas.',3],
[230,'Dinosaurios','Dominarán los ecosistemas terrestres unos 160 Ma.',2],
[66,'Asteroide','Chicxulub: fin de los dinosaurios no avianos. Sobreviven las aves.',1],
[56,'Primates modernos','Aparecen los primates de linajes modernos.',3],
[7,'Humanos y chimpancés','Los linajes se separan hace unos 7–6 Ma.',2],
[3.3,'Herramientas de piedra','Lomekwi, Kenia: las más antiguas conocidas.',3],
[2.8,'Género Homo','Primeros fósiles atribuidos a Homo.',2],
[1,'Fuego','Uso controlado del fuego hacia 1 Ma (Wonderwerk); la evidencia temprana se discute.',3],
[0.3,'Homo sapiens','Jebel Irhoud, Marruecos: los fósiles más antiguos de nuestra especie.',1],
[0.07,'Salida de África','Dispersión principal hace unos 70.000–60.000 años.',2],
[0.012,'Agricultura','Creciente Fértil y otros centros independientes.',1],
[0.0052,'Escritura','Mesopotamia, hacia 3200 a. C.',2],
[0.00025,'Industria','Revolución industrial.',1]];
const TR=[
{n:'COSMOS',cl:[[13800,4568,'Antes del Sol','Nueve mil millones de años de universo antes de que exista el sistema solar.',1],[4568,0,'Sistema solar','De la formación del Sol a hoy.',3]]},
{n:'VIDA',cl:[[4540,4200,'Tierra sin vida','Unos 300 Ma entre la formación del planeta y el último ancestro común.',1],[4200,1800,'Solo procariotas','Unos 2.400 Ma de bacterias y arqueas sin ninguna célula compleja.',2],[1800,575,'Eucariotas unicelulares','La célula compleja ya existe, pero los organismos grandes tardan unos 1.200 Ma más.',3],[575,0,'Organismos grandes','Vida multicelular grande, de Ediacara a hoy.',4]]},
{n:'DOMINANTES',cl:[[230,66,'Dinosaurios','Unos 160 Ma de dominio en tierra firme.',2],[66,0,'Mamíferos','Los mamíferos ocupan los nichos de los dinosaurios.',4]]},
{n:'HUMANOS',cl:[[7,0.3,'Homininos','Del último ancestro común con el chimpancé a Homo sapiens.',1],[0.3,0.012,'Cazadores-recolectores','Casi toda la historia de nuestra especie.',2],[0.012,0.00025,'Agricultura y ciudades','De la primera siembra a la víspera de la industria.',3],[0.00025,0,'Industria','Los últimos 250 años.',4]]}];
const PR=[
{n:'Universo',s:13800,c:'El Sol y la Tierra se forman cuando han transcurrido dos tercios de la historia del universo.'},
{n:'La Tierra',s:4600,c:'La vida aparece 200 Ma después de los océanos. Siguen 2.400 Ma con procariotas como únicos organismos.'},
{n:'Vida visible',s:541,c:'Los últimos 541 Ma equivalen al 12 % de la historia de la Tierra.'},
{n:'Tras el asteroide',s:66,c:'Tras la extinción del Cretácico, los mamíferos ocupan los nichos de los dinosaurios.'},
{n:'Homininos',s:7,c:'Aparecen la marcha bípeda, las herramientas de piedra y el uso del fuego.'},
{n:'Homo sapiens',s:0.3,c:'El 96 % de la historia de la especie transcurre sin agricultura.'},
{n:'Civilización',s:0.012,c:'La agricultura, la escritura y la industria ocupan los últimos 12.000 años.'}];
const INK=tok.getPropertyValue('--ci').trim(),PAP=tok.getPropertyValue('--cp').trim(),FILL=['', 'url(#p1)','url(#p2)','url(#p3)',INK];
const DEFS=`<defs><pattern id="p1" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="${PAP}"/><rect width="2" height="2" fill="${INK}"/></pattern><pattern id="p2" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="${PAP}"/><path d="M-1 1L1 -1M0 6L6 0M5 7L7 5" stroke="${INK}" stroke-width="1.6"/></pattern><pattern id="p3" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${PAP}"/><rect width="2" height="2" fill="${INK}"/><rect x="2" y="2" width="2" height="2" fill="${INK}"/></pattern>`;
const $=id=>document.getElementById(id),svg=$('tls'),trk=$('trk'),cap=$('cap'),det=$('det'),ro=$('ro'),pre=$('pre'),pb=$('play'),mtr=$('mtr');
const H=306,LY=92,LH=44,MMY=278,MMH=22,G=12,MAX=13800,S0=MAX*1.06,S1=0.00005,STEP=Math.exp(Math.log(S0/S1)/19),CW=.6;
let V={e:0,s:1},W=0,IW=1,sel=null,cur=null,pI=0,anim=0,playing=false,pt=0,g=null,md=false;
const pts=new Map();
mtr.innerHTML='<i></i>'.repeat(20);const cells=[...mtr.children];
const lvl=s=>Math.min(20,Math.max(1,Math.round(Math.log(S0/s)/Math.log(STEP))+1));
const grp=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dec=(v,d)=>v.toFixed(d).replace('.',',');
function yrs(v){const y=v*1e6;return grp(y>=10000?Math.round(y/100)*100:Math.round(y))+' años'}
function fT(v){if(v<=0)return 'hoy';if(v>=100)return 'hace '+grp(Math.round(v))+' Ma';if(v>=1)return 'hace '+dec(v,v>=10?1:2).replace(/,?0+$/,'')+' Ma';return 'hace '+yrs(v)}
function fS(s){if(s>=100)return grp(Math.round(s))+' Ma';if(s>=1)return dec(s,1).replace(/,0$/,'')+' Ma';return yrs(s)}
function tl(v,st){if(v===0)return 'hoy';if(v>=1){const d=st>=1?0:Math.max(0,-Math.floor(Math.log10(st)));return (d?dec(v,d):grp(Math.round(v)))+' Ma'}return grp(Math.round(v*1e6))+' años'}
const X=t=>G+(V.e+V.s-t)/V.s*IW,T=x=>V.e+V.s-(x-G)/IW*V.s,U=x=>(x-G)/IW,tgt=s=>({s:s*1.06,e:-0.03*s*1.06});
function clamp(){V.s=Math.min(Math.max(V.s,0.00004),MAX*1.08);const lo=-0.03*V.s,hi=MAX+0.03*V.s-V.s;V.e=hi<lo?lo:Math.min(Math.max(V.e,lo),hi)}
function draw(){
W=trk.clientWidth;if(!W)return;IW=W-2*G;const nar=W<560,R=W-G;
let s=DEFS+`<clipPath id="cpv"><rect x="${G}" y="0" width="${IW}" height="${MMY-6}"/></clipPath></defs><g clip-path="url(#cpv)">`;
TR.forEach((tr,i)=>{s+=`<rect class="lbg" x="${G}" y="${LY+i*LH+14}" width="${IW}" height="26"/>`});
const raw=V.s*(nar?84:104)/IW,mag=10**Math.floor(Math.log10(raw));let st=mag*10;for(const m of [1,2,5]){if(m*mag>=raw){st=m*mag;break}}
const t0=V.e+V.s,t1=V.e;
for(let k=Math.ceil(Math.max(t1,0)/st);k<=Math.floor(t0/st);k++){const v=+(k*st).toPrecision(12),x=X(v),lb=tl(v,st);
s+=`<line class="tg" x1="${x}" x2="${x}" y1="31" y2="${MMY-6}"/><line class="tk" x1="${x}" x2="${x}" y1="20" y2="30"/>`;
if(x+4+lb.length*11*CW<R)s+=`<text class="rl" x="${x+4}" y="15">${lb}</text>`}
s+=`<line class="rb" x1="${G}" x2="${R}" y1="30" y2="30"/>`;
const x0w=X(0);if(x0w<=R)s+=`<line class="now" x1="${x0w}" x2="${x0w}" y1="20" y2="${MMY-6}"/>`;
const vis=EV.map((ev,i)=>({ev,i,x:X(ev[0])})).filter(o=>o.x>G-8&&o.x<R+8);
vis.forEach(o=>{s+=`<line class="mg" x1="${o.x}" x2="${o.x}" y1="87" y2="${MMY-6}"/>`});
TR.forEach((tr,i)=>{const y=LY+i*LH;
tr.cl.forEach((c,j)=>{const a=X(c[0]),b=X(c[1]);if(b<G-4||a>R+4)return;const va=Math.max(a,G-4),vb=Math.min(b,R+4),isS=sel&&sel.t==='c'&&sel.i===i&&sel.j===j;
s+=`<rect class="cl${isS?' sel':''}" fill="${FILL[c[4]]}" x="${va}" y="${y+15}" width="${Math.max(vb-va,2)}" height="24" rx="5" data-c="${i}-${j}"/>`;
const lx=Math.max(a,G)+8,room=Math.min(b,R)-lx-4,full=c[2]+' · '+fS(c[0]-c[1]),lb=room>full.length*12*CW+8?full:room>c[2].length*12*CW+8?c[2]:'';
if(lb){const tw=lb.length*12*CW;if(c[4]<4)s+=`<rect class="cc" x="${lx-4}" y="${y+19}" width="${tw+8}" height="16" rx="3"/>`;s+=`<text class="ct${c[4]===4?' inv':''}" x="${lx}" y="${y+31}">${esc(lb)}</text>`}});
s+=`<rect class="lhb" x="${G}" y="${y}" width="${tr.n.length*11*CW+12}" height="14"/><text class="ln" x="${G+6}" y="${y+11}">${tr.n}</text>`});
const occ=[[],[]],rows=[66,50];
vis.slice().sort((p,q)=>p.ev[3]-q.ev[3]||q.ev[0]-p.ev[0]).forEach(o=>{const lb=nar&&o.ev[1].length>14?o.ev[1].split(' ')[0]:o.ev[1],w=lb.length*12*CW+8,isS=sel&&sel.t==='e'&&sel.i===o.i;
let anc='middle',a=o.x-w/2,b=o.x+w/2,tx=o.x;if(a<G+2){anc='start';tx=Math.max(o.x-3,G+6);a=tx-4;b=a+w}else if(b>R-2){anc='end';tx=Math.min(o.x+3,R-6);b=tx+4;a=b-w}
const r=occ.findIndex(oc=>oc.every(([p,q])=>b+6<p||a-6>q));
if(r>-1){occ[r].push([a,b]);if(r===1)s+=`<line class="ld" x1="${o.x}" x2="${o.x}" y1="73" y2="${rows[1]+4}"/>`;
if(isS)s+=`<rect class="mls" x="${a}" y="${rows[r]-12}" width="${w}" height="16" rx="3"/>`;
s+=`<text class="ml${isS?' sel':''}" x="${tx}" y="${rows[r]}" text-anchor="${anc}" data-k="${o.i}">${esc(lb)}</text>`}});
vis.forEach(o=>{const x=o.x,isS=sel&&sel.t==='e'&&sel.i===o.i;s+=`<path class="mk${isS?' sel':''}" d="M${x} 74L${x+5} 80L${x} 86L${x-5} 80Z"/><circle class="hit" cx="${x}" cy="80" r="12" data-k="${o.i}"/>`});
if(cur!==null){const x=X(cur);if(x>=G&&x<=R){const lb=fT(cur),lw=lb.length*11*CW+14,bx=Math.min(Math.max(x-lw/2,G),R-lw);
s+=`<line class="cur" x1="${x}" x2="${x}" y1="20" y2="${MMY-6}"/><rect class="cb" x="${bx}" y="2" width="${lw}" height="18" rx="4"/><text class="cbt" x="${bx+lw/2}" y="15" text-anchor="middle">${esc(lb)}</text>`}}
s+='</g>';
if(t0<MAX-1e-9)s+=`<line class="fl" x1="${G}" x2="${G}" y1="2" y2="${MMY-6}"/>`;
if(t1>1e-12)s+=`<line class="fl" x1="${R}" x2="${R}" y1="2" y2="${MMY-6}"/>`;
const MX=t=>G+(MAX-t)/MAX*IW;s+=`<rect class="mm" x="${G}" y="${MMY}" width="${IW}" height="${MMH}" rx="6"/>`;
TR[1].cl.forEach(c=>{s+=`<rect class="mmc" fill="${FILL[c[4]]}" x="${MX(c[0])}" y="${MMY+7}" width="${Math.max(MX(c[1])-MX(c[0]),1)}" height="8"/>`});
let vx=MX(t0),vw=Math.max(MX(t1)-vx,8);if(vx+vw>R)vx=R-vw;if(vx<G)vx=G;
s+=`<rect class="mmv" x="${vx}" y="${MMY+2}" width="${vw}" height="${MMH-4}" rx="4"/>`;
svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=s;
ro.textContent='Ancho: '+fS(V.s);
const lv=lvl(V.s);cells.forEach((c,i)=>c.classList.toggle('f',i<lv));mtr.setAttribute('aria-valuenow',lv);mtr.setAttribute('aria-valuetext','Ancho visible: '+fS(V.s));
}
function chipsUpd(){pre.querySelectorAll('.os-key').forEach((b,i)=>b.classList.toggle('on',i===pI))}
function info(){
cap.textContent=pI>=0?`${PR[pI].n}. ${PR[pI].c}`+(pI?` Este tramo es el ${(()=>{const p=PR[pI].s/PR[pI-1].s*100;return p>=10?Math.round(p):dec(p,1)})()}% del anterior.`:''):'Vista libre. Elegí un tramo abajo o seguí explorando.';
if(sel&&sel.t==='e'){const ev=EV[sel.i];det.innerHTML=`<b>${esc(ev[1])}</b> · ${esc(fT(ev[0]))}. ${esc(ev[2])}`}
else if(sel&&sel.t==='c'){const c=TR[sel.i].cl[sel.j];det.innerHTML=`<b>${esc(c[2])}</b> · de ${esc(fT(c[0]))} a ${esc(fT(c[1]))}, ${esc(fS(c[0]-c[1]))}. ${esc(c[3])}`}
else det.textContent='Tocá un marcador o un tramo para ver el detalle.';
chipsUpd()}
function free(){if(pI!==-1){pI=-1;info()}}
function stopAnim(){if(anim)cancelAnimationFrame(anim);anim=0}
function stopPlay(){playing=false;clearTimeout(pt);pb.textContent='Reproducir';pb.classList.remove('on')}
function halt(){stopAnim();stopPlay()}
function go(to,dur){stopAnim();const e0=V.e,s0=V.s,ls0=Math.log(s0),ls1=Math.log(to.s),same=Math.abs(ls1-ls0)<1e-9;
let u=0,p=0;if(!same){u=1+(e0-to.e)/(s0-to.s);p=e0+s0-u*s0}
if(matchMedia('(prefers-reduced-motion: reduce)').matches)dur=0;const t0=performance.now();
const tick=now=>{const k=dur?Math.min(1,(now-t0)/dur):1,q=k<.5?4*k*k*k:1-(-2*k+2)**3/2;
if(same){V.e=e0+(to.e-e0)*q}else{V.s=Math.exp(ls0+(ls1-ls0)*q);V.e=p-V.s*(1-u)}
clamp();draw();anim=k<1?requestAnimationFrame(tick):0};anim=requestAnimationFrame(tick)}
function setP(i){pI=i;sel=null;cur=null;go(tgt(PR[i].s),1700);info();const b=pre.children[i];if(b){const r=b.offsetLeft-pre.clientWidth/2+b.offsetWidth/2;pre.scrollTo({left:r,behavior:'smooth'})}}
function zoomTo(s1,dur){const x0=X(0),a=cur!==null&&X(cur)>=G&&X(cur)<=W-G?cur:(x0<=W-G?0:V.e+V.s/2),u=U(X(a));s1=Math.min(Math.max(s1,0.00004),MAX*1.08);free();go({s:s1,e:a-s1*(1-u)},dur===undefined?420:dur)}
function play(){if(playing){stopPlay();return}playing=true;pb.textContent='Pausa';pb.classList.add('on');let i=pI>=0&&pI<PR.length-1?pI:0;
const step=()=>{if(!playing)return;setP(i);i++;if(i>=PR.length){pt=setTimeout(stopPlay,2800);return}pt=setTimeout(step,3600)};step()}
pre.innerHTML=PR.map((p,i)=>`<button type="button" class="os-key os-sm" data-p="${i}">${esc(p.n)}</button>`).join('');
pre.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){stopPlay();setP(+b.dataset.p)}});
pb.addEventListener('click',play);
$('zi').addEventListener('click',()=>{halt();zoomTo(V.s/STEP)});
$('zo').addEventListener('click',()=>{halt();zoomTo(V.s*STEP)});
const setL=e=>{const r=mtr.getBoundingClientRect(),n=Math.min(20,Math.max(1,Math.ceil((e.clientX-r.left)/r.width*20)));if(n!==lvl(V.s))zoomTo(S0/STEP**(n-1),260)};
mtr.addEventListener('pointerdown',e=>{halt();md=true;try{mtr.setPointerCapture(e.pointerId)}catch(_){}setL(e)});
mtr.addEventListener('pointermove',e=>{if(md)setL(e)});
mtr.addEventListener('pointerup',()=>{md=false});mtr.addEventListener('pointercancel',()=>{md=false});
mtr.addEventListener('keydown',e=>{const k=e.key;let d=0;if(k==='ArrowRight'||k==='ArrowUp')d=1;else if(k==='ArrowLeft'||k==='ArrowDown')d=-1;if(d){e.preventDefault();e.stopPropagation();halt();zoomTo(S0/STEP**(Math.min(20,Math.max(1,lvl(V.s)+d))-1),300)}});
const rx=e=>e.clientX-trk.getBoundingClientRect().left,ry=e=>e.clientY-trk.getBoundingClientRect().top;
function mmMove(x){const t=MAX-Math.min(Math.max(U(x),0),1)*MAX;V.e=t-V.s/2;clamp();free();draw()}
trk.addEventListener('pointerdown',e=>{halt();try{trk.setPointerCapture(e.pointerId)}catch(_){}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(pts.size===1){g={m:'pan',x:e.clientX,y:e.clientY,e:V.e,moved:false,tg:e.target.closest('[data-k],[data-c]')};if(ry(e)>=MMY-4){g.m='mm';mmMove(rx(e))}}
else if(pts.size===2){const [a,b]=[...pts.values()],r=trk.getBoundingClientRect(),cx=(a.x+b.x)/2-r.left;g={m:'pinch',d:Math.hypot(a.x-b.x,a.y-b.y)||1,s:V.s,p:T(cx),u:U(cx),moved:true}}});
trk.addEventListener('pointermove',e=>{const x=rx(e);
if(!pts.has(e.pointerId)){if(e.pointerType==='mouse'){cur=T(x);draw()}return}
pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!g)return;
if(g.m==='pan'){const dx=e.clientX-g.x;if(Math.abs(dx)>4||Math.abs(e.clientY-g.y)>4)g.moved=true;if(g.moved){trk.classList.add('drag');V.e=g.e+dx/IW*V.s;clamp();free()}if(e.pointerType==='mouse')cur=T(x);draw()}
else if(g.m==='pinch'&&pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y)||1;V.s=g.s*g.d/d;V.e=g.p-V.s*(1-g.u);clamp();free();draw()}
else if(g.m==='mm')mmMove(x)});
function end(e,tap){pts.delete(e.pointerId);trk.classList.remove('drag');
if(tap&&g&&g.m==='pan'&&!g.moved){if(g.tg){const k=g.tg.getAttribute('data-k'),c=g.tg.getAttribute('data-c');if(k!==null)sel={t:'e',i:+k};else{const q=c.split('-').map(Number);sel={t:'c',i:q[0],j:q[1]}}}else cur=T(rx(e));info();draw()}
if(!pts.size)g=null;else if(pts.size===1){const [q]=[...pts.values()];g={m:'pan',x:q.x,y:q.y,e:V.e,moved:true}}}
trk.addEventListener('pointerup',e=>end(e,true));
trk.addEventListener('pointercancel',e=>end(e,false));
trk.addEventListener('dblclick',e=>{e.preventDefault();halt();const x=rx(e),p=T(x),u=U(x),s1=Math.max(V.s/STEP,0.00004);free();go({s:s1,e:p-s1*(1-u)},380)});
trk.addEventListener('wheel',e=>{const x=rx(e);
if(e.ctrlKey||e.metaKey){e.preventDefault();halt();const p=T(x),u=U(x);V.s*=Math.exp(Math.max(-60,Math.min(60,e.deltaY))*0.012);V.e=p-V.s*(1-u);cur=p;clamp();free();draw()}
else if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.shiftKey){e.preventDefault();halt();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;V.e-=d/IW*V.s;clamp();free();draw()}},{passive:false});
$('ed').addEventListener('keydown',e=>{const k=e.key;
if(k==='+'||k==='='){e.preventDefault();halt();zoomTo(V.s/STEP)}else if(k==='-'||k==='_'){e.preventDefault();halt();zoomTo(V.s*STEP)}
else if(k==='ArrowLeft'||k==='ArrowRight'){if(e.target.closest('.os'))return;e.preventDefault();halt();V.e+=(k==='ArrowLeft'?.2:-.2)*V.s;clamp();free();draw()}
else if(k==='0'){e.preventDefault();stopPlay();setP(0)}});
document.querySelectorAll('.sx').forEach(sx=>{const el=sx.firstElementChild;const f=()=>{sx.classList.toggle('l',el.scrollLeft>1);sx.classList.toggle('r',el.scrollLeft+el.clientWidth<el.scrollWidth-1)};el.addEventListener('scroll',f,{passive:true});new ResizeObserver(f).observe(el);f()});
const rob=new ResizeObserver(()=>{if(trk.clientWidth!==W)draw()});rob.observe(trk);
V=tgt(MAX);info();draw();
if(document.fonts)document.fonts.ready.then(()=>{W=0;draw()});
}
