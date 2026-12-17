// The move log (Marcos, 17 Dec: "log the moves. So we can review and I can understand why you moved or why you
// didn't"). Every attempt, from its first move to how it ended, is one document in the artifact's database, games/<id>:
// your moves, black's answer with the reason it gave and the moves it weighed, the board after each turn. Claude reads
// them from the chat. Nothing is kept when the page runs outside Claude.
let db=null,cur=null,chain=Promise.resolve();
(async()=>{try{db=await window.claude?.use?.('db')||null}catch{db=null}})();
export const active=()=>!!cur;
export function begin(puzzle,start){
  cur={id:'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),puzzle,start,at:new Date().toISOString(),result:'playing',turns:[]};
}
export function turn(entry){if(!cur)return;cur.turns.push(entry);save()}
export function end(result,extra={}){if(!cur)return;Object.assign(cur,{result,...extra,ended:new Date().toISOString()});save();cur=null}
function save(){
  if(!db||!cur)return;
  const id=cur.id,doc=JSON.parse(JSON.stringify(cur));
  chain=chain.then(()=>db.doc('games/'+id).set(doc)).catch(()=>{});
}
