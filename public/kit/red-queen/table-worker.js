// The puzzle's whole game, solved off the page's thread when it opens: black defends from it (forced.js, engine.js useTable).
import {table} from './forced.js';
onmessage=e=>{const {i,start,p}=e.data;let t=null;try{t=table(start,p,600000)}catch{}postMessage({i,t})};
