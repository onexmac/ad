const $=id=>document.getElementById(id);
const stage=$('stage'),thumb=$('thumb'),nm=$('nm'),btns=[...document.querySelectorAll('#pick button')];
const frames={},keys=btns.map(b=>b.dataset.v);
let cur=null;
function show(v,first){
  if(!keys.includes(v))v=keys[0];
  if(v===cur)return;cur=v;
  if(!frames[v]){const f=document.createElement('iframe');f.title='Gambit '+NAMES[v];f.srcdoc=PAGES[v];stage.appendChild(f);frames[v]=f;}
  for(const k in frames)frames[k].classList.toggle('on',k===v);
  if(first)thumb.style.transition='none';
  thumb.style.transform='translateX('+keys.indexOf(v)*32+'px)';
  if(first)requestAnimationFrame(()=>requestAnimationFrame(()=>{thumb.style.transition='';}));
  btns.forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));
  nm.textContent=NAMES[v];
  try{localStorage.setItem('gambit-ui',v);}catch(e){}
  try{history.replaceState(null,'','#'+v);}catch(e){}
}
btns.forEach(b=>b.addEventListener('click',()=>show(b.dataset.v)));
let start=(location.hash||'').slice(1);
if(!keys.includes(start)){try{start=localStorage.getItem('gambit-ui')||'';}catch(e){start='';}}
show(start,true);
