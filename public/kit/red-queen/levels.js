// Red Queen's puzzles. A 4×4 tray with a ledge beneath it: the pawn starts in one of the ledge's pockets and the red
// square is the other (Marcos, 16 Dec: they "start always away ... below the 4x4"). '#' stone, '_' ledge wood,
// lowercase a black piece, '*' the pawn.
// Every puzzle is a forced win (Marcos, 17 Dec: "the puzzle should be independent from black logic, this puzzle is
// basically unsolvable if black was smarter"): white wins whatever black does, standing still included, checked on the
// whole game from the start (forced.mjs); forced is the moves it takes against black's best defence. Designed around
// themes (Marcos, 17 Dec: "design them by hand around themes"):
//   Double step: the pawn leaps the square the bishop watches; the bishop throws itself in the way, the rook is ready.
//   Clear the lane: your own knight and bishop stand in the pawn's file; the rook dives in when the knight steps off.
//   Corner the knight: a black knight dances between the pawn's squares; the rook herds it into a corner and takes it
//   before the pawn moves.
//   Poisoned rook: your rook hangs to the bishop from the start; leave it, bring the knight round, and the bishop can't
//   afford to take it.
//   Lurking rook: a black rook waits beside a stone to drop on the pawn's file once the pawn moves; walk it up anyway,
//   with a knight to throw in its way and the queen to take it at the end.
//   Closing time (rising blocks, Marcos, 17 Dec): a4 comes up as your 5th move lands, so the pawn has to clear the file
//   and climb past it with no move to spare; then b2 and b3 come up and shut the b-file, and the queen finds the long
//   way home, round by d3.
// Rating (Marcos, 17 Dec: "favor material saved vs moves"): take and lose are the black pieces taken and white pieces
// lost in the best material win, par its moves; fewest the fewest moves of any win; line the best win move by move
// (Eva plays from it at once while you are on it); worth the material that win ends with, in points (knight and bishop
// 3, rook 5, queen 9; your pieces standing and the black ones taken), which the result's material reads against.
const base={n:4,rows:5,hero:"P",forward:[0,-1]};
export const puzzles=[
 {...base,"name":"Double step","goal":17,"start":"...b......R.....*.__","take":1,"lose":0,"worth":8,"par":6,"fewest":6,"forced":6,"line":[[16,8],[10,9],[8,4],[4,0],[0,16],[16,17]]},
 {...base,"name":"Clear the lane","goal":17,"start":"..#.B.#.N..r..#.*.__","take":1,"lose":0,"worth":11,"par":10,"fewest":10,"forced":10,"line":[[8,1],[16,12],[1,8],[8,1],[4,9],[12,8],[8,4],[4,0],[0,12],[12,17]]},
 {...base,"name":"Corner the knight","goal":17,"start":"..R....#n.......*.__","take":1,"lose":0,"worth":8,"par":10,"fewest":10,"forced":10,"line":[[2,10],[10,9],[9,5],[5,17],[16,8],[8,4],[4,0],[17,5],[0,12],[12,17]]},
 {...base,"name":"Poisoned rook","goal":16,"start":"..b...#RN........*__","take":1,"lose":0,"worth":11,"par":9,"fewest":9,"forced":9,"line":[[8,14],[7,3],[14,5],[5,14],[17,9],[9,5],[5,1],[1,4],[4,16]]},
 {...base,"name":"Lurking rook","goal":17,"start":"....N....R#r....*.__","take":1,"lose":0,"worth":13,"par":10,"fewest":10,"forced":10,"line":[[4,13],[16,8],[9,5],[13,6],[6,0],[0,9],[8,4],[4,0],[0,12],[12,17]]},
 // No black at all (Marcos, 17 Dec: "rush hour kinda puzzles ... it needs a smart way to unlock"): the well packed with
 // white pieces and stones around one empty square. Each has a single shortest way through, and the hard part is the
 // way back: the queen needs a lane home that the climb has to leave open.
 {...base,"name":"Rush hour","goal":17,"start":"R#NBBR#B.B##B.#R*.__","take":0,"lose":0,"worth":33,"par":15,"fewest":15,"forced":15,"line":[[12,17],[16,8],[9,12],[5,13],[4,9],[0,4],[4,5],[8,4],[4,0],[0,8],[9,4],[12,9],[8,16],[17,12],[16,17]]},
 {...base,"name":"Rush hour","goal":16,"start":"#RNR#.##NRN#NR#R.*__","take":0,"lose":0,"worth":37,"par":17,"fewest":17,"forced":17,"line":[[12,5],[13,12],[17,13],[10,17],[9,10],[13,9],[12,13],[5,12],[9,5],[2,9],[1,2],[5,1],[1,5],[8,1],[5,8],[12,5],[8,16]]},
 {...base,"name":"Rush hour","goal":17,"start":".###RRRRN#NNRRRR*.__","take":0,"lose":0,"worth":49,"par":18,"fewest":18,"forced":18,"line":[[13,17],[12,13],[16,12],[17,16],[8,17],[12,8],[10,12],[6,10],[5,6],[4,5],[8,4],[4,0],[0,8],[5,4],[12,5],[8,12],[17,8],[12,17]]},
 {...base,"name":"Closing time","goal":17,"start":"....N...R.B.....*.__","rise":[[4,5],[13,6],[9,8]],"take":0,"lose":0,"worth":11,"par":8,"fewest":8,"forced":8,"line":[[8,9],[16,8],[4,2],[8,4],[4,0],[0,1],[1,11],[11,17]]}
];
