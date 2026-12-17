// Eva's hint runs here, off the page's thread, so the board keeps moving while it searches. Black answers her lines from
// the same solved game the page uses (useTable).
import {material} from './solve.js';
import {useTable} from './engine.js';
onmessage=e=>{const {start,p,table}=e.data;if(table)useTable(p.goal,table);let r=null;try{r=material(start,p,900000)}catch{}postMessage(r&&r.path.length?{move:r.path[0],left:r.moves,taken:r.taken,lost:r.lost}:{move:null})};
