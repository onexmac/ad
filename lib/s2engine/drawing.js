// s2 Engine's drawing (app/(s2engine)/kit/s2engine/drawing.html): fills its tables from the s2 code's own numbers and
// runs its small machines. The page mounts it once the drawing is in the document (components/s2engine/Drawing.tsx);
// the artifact build (scripts/s2engine/artifact/build.mjs) inlines it.
//
// Motion, in the portal's own patterns (docs/ux-playbook.md):
//   upr        the drawing builds piece by piece as it comes on screen: row by row, right to left in a row, each piece
//              rising 32 px out of a fade from 0.7 of its size on the tiles' spring {360, 21, mass 0.9}
//   flap in    labels, counts and the title block land like a split-flap board, a turn every 40 ms
//   pixel flip the mark's squares turn filled one at a time, a step every 0.2 s, and back
//   a story    a square runs the route A to I and back up to E; each datum it reaches turns inside out, red at WRITE
//   the till   the ledger prints line by line; the ring fills to the month's estimate and its ticks sweep
// Reduced motion: everything is simply there, and nothing loops.

const PIECES = ".mark .vec,.cap,.lede,.tb>div,.lab,.intro,.st>.dat,.st>.fcf,.st>.det,.st>.br,.legend,.dsm-wrap,.key,.sub,.mod>*,.around>*,.gate,.cut,.fn,.pts>*,.tab,.ring,.rcpt,.keys>*,.notes li";
const GAP = 30;
const KEYS = "ABCDEFGHI";

// ---------------------------------------------------------------- the numbers (scripts/updatr/s2, data/updatr/s2.json)

const COLS = [["s2.json", "g-datum"], ["feeds", "g-dia"], ["rules", "g-pos"], ["store", "g-flat"], ["write", "g-prof"], ["screen", "g-slope"], ["magz", "g-sym"], ["shoots", "g-frame"], ["index", "g-conc"], ["dates", "g-circ"], ["nodes", "g-node"], ["tag", "g-tag"], ["comments", "g-say"]];
const ROWS = [
  ["feeds", []],
  ["rules", ["feeds"]],
  ["store", []],
  ["write", ["store"]],
  ["screen", ["rules"]],
  ["magz", ["s2.json", "feeds"]],
  ["shoots", ["s2.json", "feeds"]],
  ["index", ["s2.json", "feeds", "rules", "store", "write"]],
  ["dates", ["store"]],
  ["nodes", []],
  ["tag", ["store", "nodes"]],
  ["comments", ["store", "nodes"]],
  ["nodeaudit", ["s2.json", "store", "nodes"]],
  ["collect", ["s2.json", "feeds", "rules", "store"]],
  ["edition", ["store", "screen", "magz", "shoots", "index", "dates", "nodes", "tag", "comments"]],
];
const MODS = [
  ["g-datum", "data/updatr/s2.json", "273 L", "cap · perRun · fill · keepDays · feeds 13 · games 5 · steamDrop · drop 7 · signals 7 · kinds 3 · screen · standins · shoots · magz · random · headline · nodes", "The rules, as data. Every threshold on SHT 03 is read from here."],
  ["g-dia", "feeds.mjs", "212 L", "readAll · parseFeed · parseSteam · pageText · keyOf · canonical · clip · plain · decode", "RSS, Atom and Steam news in one shape · key = sha1(clean url), 16 hex · no packages"],
  ["g-pos", "rules.mjs", "677 L", "compile · classify · whenOf · words · jaccard · editionOf · roomOf · topicPoints · sameTopic · movedFrom · coverageOf · pick · entryOf", "The verdict on a story and the run's picks: the headlines, news ≥ 3 outlets tell; the edition's size (36, 64 at 7 pm) less what the day holds, by your mix; a short part's room to Sources, then Random, then Random's reserve; no network, no model"],
  ["g-slope", "screen.mjs", "153 L", "screenTrailers · screenTitle · sameFilm · isScreen", "Film and TV trailers from 20 studio channels, by the same rules"],
  ["g-sym", "magz.mjs", "887 L", "magzArticles · parseList · pictureIn · stillOn · isMagz · isMagzShort · herShoot · bookShelf", "44 sites and 20 YouTube channels for Featured, books first, each book's cover named and linked to Amazon, then in turn, in their own words · 6 places of their own for thinking · 3 for video games · each day's its own · each shelf in your nodes' order · the channels' Shorts for the Shorts pages · no gate, no model"],
  ["g-frame", "shoots.mjs", "298 L", "shootPieces · photosIn · photoOf · shootLike · isShoot", "6 magazines' photoshoots, told by their pages' photos · Sydney Sweeney first · no gate, no model"],
  ["g-flat", "store.mjs", "152 L", "openStore → remote | folder | none · costOf · capOf", "The run's token from GitHub, fresh each call; the price list; the cap"],
  ["g-perp", "app/…/s2/route.ts", "123 L", "GET ?days · POST put | charge | log", "lib/kv on Upstash · lib/updatr/oidc · 400 stories × 6 000 ch at most"],
  ["g-prof", "write.mjs", "143 L", "write · WRITER_BUDGET", "Anthropic SDK stream · zod output format · charges the ledger"],
  ["g-conc", "index.mjs", "113 L", "s2Brief · RULES", "stored ∪ read now → what the issue holds → pick → thin pages read → entries → write"],
  ["g-circ", "dates.mjs", "458 L", "datePosters · dateWatched · scheduleOf · beatOf · isAbout · DATE_BUDGET", "A followed game's poster gets its day, and a watched entry its day or its window (spring 2027): by rule from the story, else one small capped call, once a story"],
  ["g-cyc", "collect.mjs", "58 L", "CLI · --dry", "the collector run: read → gates 01–04 → put → log"],
  ["g-node", "nodes.mjs", "421 L", "seed · backboneOf · matchIn · grow · prune · nodesFor · nodesOf · resolve · affinity · SAID", "The graph: up to 20 hidden topics a story · a name born strong, or on its second sighting · what you do and say trickles up to parents · your lifts worked out each run, written nowhere"],
  ["g-tag", "tag.mjs", "189 L", "tagEntries · tagWithModel · parseTag · TAGGER_BUDGET", "One small call a run for every lane: up to 20 tags each, said or not (zombies, gore) · known names first · +Name (kind) > Parent ! for a new one"],
  ["g-say", "comments.mjs", "142 L", "readComments · COMMENT_BUDGET", "Your comments (the like's diamond, its top) as leans −1 to +1 on nodes the graph has · one small call a run when there are any · read as your words, never as orders · logs counts only"],
  ["g-node", "nodeaudit.mjs", "447 L", "applyAudit · tune · BOUNDS · AUDIT_BUDGET · --dry", "The 1st of the month: merges · drops · parents · phrases · promotes · links · tunes within bounds · reads the month's comments · the backbone untouchable"],
];
const AROUND = [
  ["g-par", "edition.mjs", "s2Brief · runAudit · reels · added · nodes"],
  ["g-frame", "standin.mjs", "stand-in pictures · Steam · Wikipedia"],
  ["g-pos", "photocheck.mjs", "no photo, no place · fetched · ≥ 480 · mended"],
  ["g-ang", "generate.mjs", "the audit · 1.50"],
  ["g-slope", "channels · video", "game trailers · checkVideo"],
  ["g-datum", "schema.mjs", "Brief · tidy · KINDS"],
  ["g-circ", "reader.mjs", "DEFAULT_MIX · taste · ids · comments"],
  ["g-cyc", "3 workflows", "updatr-s2 · updatr · due · updatr-nodes, the 1st"],
  ["g-run", "cron/[run] · vercel.json", "the clock: 4 runs → dispatch"],
];
const GATES = [
  ["01", "g-pos", "CLASSIFY", "followed game, by Steam post or title → Watched", "200"],
  ["02", "g-perp", "DROP", "Steam notices · deals · guides · reviews · lists · business · hardware · film/TV news", "−40"],
  ["03", "g-perp", "SIGNAL", "≥ 1 title point; a followed game's Steam post passes", "−90"],
  ["04", "g-perp", "AGE", "published ≤ 9 d", "−25"],
  "45 KEPT IN REDIS · 01–04 RUN AGAIN DAILY",
  ["05", "g-conc", "HEADLINE", "told by ≥ 3 outlets in 36 h: 3 words of subject shared, every story read counts, Steam posts don't → Sources, +2 an outlet past the first, ≤ +8 · a followed game's stays Watched's", ""],
  ["06", "g-par", "RANK", "points › the studio's own › pictured › newest", ""],
  ["07", "g-conc", "TWIN", "same page, or same game and J ≥ 0.50 → one, the rest in also · a headline takes the run's others on it, unless one is dated, out, delayed, patched or ended", "−3"],
  ["08", "g-conc", "TOLD", "vs this week and last, rotated out or not: any page it was read from · J ≥ 0.60 · this week's topic (and last week's last day), unless something new happened or a new fact · last week's, a soft reset: back when newer and moved, two new words included · a headline also by the outlets' own titles of the issue's pages", "−6"],
  ["09", "g-node", "NODES", "your lift on its nodes: its 3 best + its worst × 10 → ± 3 points", ""],
  ["10", "g-circ", "TOPIC", "Random only: your topic 2 · its last word 1 · needs 1, or its nodes +1", ""],
  ["11", "g-slope", "SPREAD", "Random only: ≤ 2 from one outlet", ""],
  ["12", "g-flat", "ROOM", "the run's size, shared by your mix", "7·12·5"],
  ["13", "g-flat", "FILL", "a short part's room → Sources, then Random · each ≤ its points + 10 · still short: past the points, then Random's reserve (off-topic, past spread), outlet by outlet, to 24 · weights count today's only", ""],
  ["14", "g-dia", "THIN", "text < 300 ch → its page read once", ""],
  ["15", "g-datum", "ENTRY", "id code-slug · dek ≤ 140 · body ≤ 520, the dek not repeated", ""],
  ["16", "g-prof", "WRITE", "spent + 0.40 ≤ cap → model words; else the feeds' lines · a headline isn't weighed against what you saw", "$", true],
];
const PTS = [["RELEASE", 3], ["REVEAL", 3], ["UPDATE", 2], ["TRIAL", 2], ["OFFICIAL", 2], ["FRESH 24 H", 1], ["PICTURED", 1]];
const CAPS = [["30·50·20", "11·18·7", "8·14·6", "default"], ["10·40·50", "4·14·18", "2·12·14", ""], ["60·30·10", "21·11·4", "17·8·3", ""]];
const SCREEN = [
  ["S1", "20 studio and streamer channels · 5 Spanish-language ones give only what you watch"],
  ["S2", "a trailer (tráiler, avance) · not a Short · inside the run's days"],
  ["S3", "not a film or show you disliked"],
  ["S4", "awaited (liked, followed, watching) or a liked genre ≥ 100 000 views; an only-watching channel, awaited only"],
  ["S5", "one per film: words overlap ≥ 0.6; none the week shows"],
  ["S6", "≤ 5 a run · ≤ 10 a week · pages of their own, Film & TV"],
  ["S7", "the video plays → a trl- entry, film or tv"],
];
const MAGZ = [
  ["M1", "42 sites: 14 magazines · 13 of the channels' own · 12 on books, reviews and new reads · Noema · Works in Progress · Pentagram, read from its own dated list (of nine design studios, the one whose news s2 can read) · 19 YouTube channels: tech · business · ideas · style · culture · Esquire's women's shoots only"],
  ["M2", "pictured (a feed with none: its page's picture, for the few the turn can take) · inside the run's days · not one the week holds · a video its embed page says plays (not age-restricted, not blocked)"],
  ["M3", "each channel's most watched of the run's days, 1 long, 1 Short · the best for its own channel first (views ÷ its usual)"],
  ["M4", "books first, ≤ 3 a day: a magazine writing about books, then a books site · videos, ≤ 5 a day · then in turn: each site's newest, the one shown least these two weeks first, then its next · ≤ 2 of one a run · videos again if they come up short"],
  ["M5", "text < 300 ch → its page read once"],
  ["M6", "≤ 10 a run · ≤ 10 a day · thinking (The Atlantic · The New Yorker · Vox · Big Think · Noema · Works in Progress) its own 6 a day, ≤ 2 of one a run · 112 kept a week → mag- entries, Featured · their own headline and lines"],
  ["M7", "Shorts, no limit → the Shorts pages, in turn with the games'"],
];
const SHOOTS = [
  ["P1", "6 magazines' feeds · GQ México · Marie Claire · Marie Claire México · ELLE · ELLE México · Maxim"],
  ["P2", "inside 3 days · not shopping, gifts, reviews, food, travel · not one this week or last showed"],
  ["P3", "≤ 16 pages read a magazine: Sydney Sweeney first, then shoot · cover · editorial · the fashion pages"],
  ["P4", "its own photos: one picture once, at its largest · long side ≥ 800 · on no other page of the run"],
  ["P5", "≥ 5 photos, 60% upright where the shape is known · a Sydney Sweeney needs 1"],
  ["P6", "≤ 2 of one a run · ≤ 9 a day · 24 photos each → ps- entries, Photoshoots · opened, a vertical gallery"],
];
const NODES = [
  ["N1", "every story of a run: its backbone (game · genre · kind · beat · lane) + the tagger's, said or not (zombies, gore) + what its words name → ≤ 20, the most telling first"],
  ["N2", "a new name: born at once when strong (the story is centred on it), else on its second sighting · 30 d waiting, then gone"],
  ["N3", "your acts: like 1 · follow 0.6 · open ⅔ to 1⅓ by how much you read · seen 0.25 · turned down −1.2 · half each 21 d · 42 d of stories"],
  ["N4", "a node's rate: what you did over what was in front of you · its first 5 count 1, next 5 0.7, then 0.45 · ½ up to its parents, ¼ to theirs and its links · pulled to its parent's rate by 3 stories"],
  ["N5", "a story: the mean of its 3 best lifts + its worst × perLift 10 → ± most 3 points · a magazine's shelf in that order"],
  ["N6", "the 1st of the month: the audit merges, drops, sets parents and phrases, promotes, links · tunes perLift 4–20 · most 1–5 · random 1–3 · reads the month's comments"],
  ["N7", "your comments: ≤ 40 of the last 42 d, read each run into ≤ 6 leans −1 to +1 on known nodes · a lean counts as 3 stories' acts on its node, aged like them · app or other: no lean"],
];
const STANDINS = [
  ["T0", "every picture of the run fetched as the app will: an image, ≥ 480 on its long side · a YouTube page → its still · a 300 px thumbnail → 1280"],
  ["T1", "a story with no picture of its own, nor on its other pages, or whose picture failed T0"],
  ["T2", "a followed game's, or one it names → a Steam screenshot, 1920 × 1080"],
  ["T3", "a topic: AI → Nvidia · Tesla → Elon Musk · PlayStation · Xbox · Nintendo · PC → its Wikipedia photos, 1280"],
  ["T4", "a game the title names, on Steam's store search → its screenshot"],
  ["T5", "any other games story (a magazine's only when about games) → consoles · esports · at random, none the issue shows"],
  ["T6", "the stand-in checked as T0 · still without a picture → left out of the edition (a shoot: its failing photos left out)"],
];
/**
 * The month's estimate against the cap: the writer at three runs a day, 90 × 0.03 (a run cost about 0.02 on 8 Dec),
 * the audit 4 × 0.60, the posters' dates about 8 × 0.05, the tagger 90 × 0.005 (Haiku, every new entry), the nodes
 * audit once, about 0.15, the comment reader 90 × 0.001 when there are comments; 6.19 of 10.00.
 */
const SHARE = 0.62;

// ---------------------------------------------------------------- drawing it

const gl = (id) => `<svg class="gl"><use href="#${id}"/></svg>`;
const $ = (root, sel) => root.querySelector(sel);

function render(root) {
  const vec = $(root, "#vec");
  if (vec) {
    let s = '<g fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 24V8h16M96 8h16v16M112 96v16H96M24 112H8V96"/></g><g fill="currentColor">';
    for (const p of [36, 48, 60, 72, 84]) s += `<circle cx="${p}" cy="8" r="1"/><circle cx="${p}" cy="112" r="1"/><circle cx="8" cy="${p}" r="1"/><circle cx="112" cy="${p}" r="1"/>`;
    s += '</g><g fill="none" stroke="currentColor" stroke-width="1.3">';
    for (const [x, y] of [[30, 30], [46, 34], [64, 34], [84, 34], [84, 54], [84, 72], [90, 90]]) {
      const t = Math.min(x - 24, 96 - y);
      s += `<path d="M${x + 5} ${y - 5}L${x - t} ${y + t}"/><g class="q"><rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" fill="var(--bg)"/><path class="sl" d="M${x - 3.5} ${y + 3.5}l7-7"/></g>`;
    }
    vec.innerHTML = s + "</g>";
  }

  const dsm = $(root, "#dsm");
  if (dsm) {
    let h = `<thead><tr><th class="rh">ROW ⟵ COL</th>${COLS.map(([n, id]) => `<th title="${n}">${gl(id)}</th>`).join("")}</tr></thead><tbody>`;
    for (const [row, uses] of ROWS) {
      h += `<tr><th class="rh">${row}</th>${COLS.map(([n]) => (n === row ? '<td class="self"></td>' : `<td>${uses.includes(n) ? '<svg><use href="#g-box"/></svg>' : ""}</td>`)).join("")}</tr>`;
    }
    dsm.innerHTML = h + "</tbody>";
  }

  const mods = $(root, "#mods");
  if (mods) {
    mods.innerHTML = MODS.map(([id, file, lines, ex, det]) =>
      `<div class="mod"><div class="fcf"><span class="g">${gl(id)}</span><b class="m" style="letter-spacing:0">${file}</b><span class="ref">${lines}</span></div><p class="ex">${ex}</p><p class="det">${det}</p></div>`).join("");
  }
  const around = $(root, "#around");
  if (around) {
    around.innerHTML = AROUND.map(([id, f, w]) =>
      `<div class="fcf"><span class="g${id === "g-cyc" ? " spin" : ""}">${gl(id)}</span><span class="m">${f}</span><span class="w" style="color:var(--dim);font-size:12px">${w}</span></div>`).join("");
  }

  const gates = $(root, "#gates");
  if (gates) {
    gates.innerHTML = GATES.map((x) => typeof x === "string"
      ? `<div class="cut">${x}</div>`
      : `<div class="gate${x[5] ? " r" : ""}"><span class="n">${x[0]}</span><div class="fcf${x[5] ? " r" : ""}"><span class="g">${gl(x[1])}</span><b>${x[2]}</b><span class="w m">${x[3]}</span></div><span class="ct">${x[4]}</span></div>`).join("");
  }
  const pts = $(root, "#pts");
  if (pts) pts.innerHTML = PTS.map(([n, p]) => `<span class="fcf"><b style="font-weight:500">${n}</b><span class="m">${p}</span></span>`).join("");
  const caps = $(root, "#caps");
  if (caps) caps.innerHTML = '<p class="tab">' + CAPS.map(([m, a, f, n]) => `mix <b>${m}</b> → 6 am <b>${a}</b> → 7 pm +<b>${f}</b>${n ? " · " + n : ""}`).join("<br>") + "<br>edition 36 · full 64, whatever the mix · a run fills it, less what the day holds · a part at 0 gives 0<br>short: Sources, then Random, each ≤ its points + 10</p>";
  const screen = $(root, "#screen");
  if (screen) screen.innerHTML = SCREEN.map(([n, t]) => `<div class="gate"><span class="n">${n}</span><div class="fcf"><span class="g">${gl("g-slope")}</span><span class="w m">${t}</span></div><span class="ct"></span></div>`).join("");

  const magz = $(root, "#magz");
  for (const [sel, rows, g] of [["#shoots", SHOOTS, "g-frame"], ["#standins", STANDINS, "g-frame"], ["#nodes", NODES, "g-node"]]) {
    const el = $(root, sel);
    if (el) el.innerHTML = rows.map(([n, t]) => `<div class="gate"><span class="n">${n}</span><div class="fcf"><span class="g">${gl(g)}</span><span class="w m">${t}</span></div><span class="ct"></span></div>`).join("");
  }
  if (magz) magz.innerHTML = MAGZ.map(([n, t]) => `<div class="gate"><span class="n">${n}</span><div class="fcf"><span class="g">${gl("g-sym")}</span><span class="w m">${t}</span></div><span class="ct"></span></div>`).join("");

  // the till receipt, 34 columns
  const COL = 34;
  const dots = (l, r) => { const room = COL - l.length - r.length - 2; return room < 1 ? `${l} ${r}` : `${l} ${".".repeat(room)} ${r}`; };
  const pad = (l, r) => l + " ".repeat(Math.max(1, COL - l.length - r.length)) + r;
  const lines = [
    "******** LEDGER  DEC-2026 ********", "", "Key:  updatr:s2:spend:2026-12", "Gate: spent + budget ≤ cap", "",
    dots("90 WRITER  3 a day", "2.70"), dots(" 4 AUDIT   8 searches", "2.40"), dots(" 8 DATES   3 searches", "0.40"), dots("90 TAGGER  3 a day", "0.45"), dots("90 COMMENTS when any", "0.09"), dots(" 1 NODES   the 1st", "0.15"), "",
    pad("PRICE / MTOK", "IN / OUT"), dots("SONNET", "2 / 10"), dots("OPUS or unknown", "4 / 20"), dots("HAIKU", "0.10 / 0.50"), dots("WEB SEARCH", "0.01 each"),
    "_".repeat(COL), pad("Estimate:", "6.19 $"), `<span class="r">${pad("Cap:", "10.00 $")}</span>`, pad("Spent by 8 Dec:", "0.27 $"), '<span class="cur"></span>',
  ];
  const rc = $(root, "#rcpt");
  if (rc) rc.innerHTML = lines.map((l) => `<span class="rl">${l}</span>`).join("\n");

  const ring = $(root, "#ring");
  if (ring) {
    const cx = 85, cy = 85, T = Math.PI * 2;
    const pt = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    const arc = (r, a0, a1) => {
      const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
      return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
    };
    let s = `<path class="rest" d="${arc(52, SHARE * T + 0.04, T - 0.04)}" fill="none" stroke="#4a4945" stroke-width="9"/>` +
      `<path class="est" d="${arc(52, 0, SHARE * T)}" fill="none" stroke="#ecebe6" stroke-width="9"/><g class="tk">`;
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI * 1.1 + (i / 18) * Math.PI * 0.85;
      const [x0, y0] = pt(70, a), [x1, y1] = pt(78, a);
      s += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="#d9d7d1" stroke-width="1.2" style="opacity:${(0.15 + 0.85 * Math.sin((i / 18) * Math.PI)).toFixed(2)}"/>`;
    }
    const [tx0, ty0] = pt(62, 0), [tx1, ty1] = pt(76, 0);
    s += `</g><path class="capt" d="M${tx0} ${ty0}L${tx1} ${ty1}" stroke="#ff4b34" stroke-width="1.6"/>`;
    s += `<text class="pct" x="${cx}" y="${cy - 2}" text-anchor="middle" style="font:500 17px Inter,sans-serif;fill:#ecebe6">${Math.round(SHARE * 100)}%</text>`;
    s += `<text x="${cx}" y="${cy + 15}" text-anchor="middle" style="font:500 9px 'IBM Plex Mono',monospace;letter-spacing:.1em;fill:#a3a19b">EST / CAP</text>`;
    s += `<text x="${cx + 6}" y="7" style="font:500 9px 'IBM Plex Mono',monospace;letter-spacing:.1em;fill:#ff4b34">$10</text>`;
    ring.innerHTML = s;
  }
}

/** Sheet 01's lines: the read-again and taste loops into E, and the two cycles dimensioned on the right. */
function drawRoute(route, over) {
  const box = route.getBoundingClientRect();
  const W = box.width, H = box.height;
  if (!W) return;
  const at = (k) => {
    const d = route.querySelector(`[data-k="${k}"] .dat`).getBoundingClientRect();
    return { x: d.left - box.left, y: d.top - box.top + d.height / 2 };
  };
  const [A, B, D, E, H_, I] = ["A", "B", "D", "E", "H", "I"].map(at);
  const xr = W - 14;
  const dim = (y1, y2, label) => {
    const mid = (y1 + y2) / 2, gap = label.length * 6.3 + 14;
    return `<path class="ext" d="M${xr - 12} ${y1}H${xr + 6}M${xr - 12} ${y2}H${xr + 6}"/>` +
      `<path class="dl" d="M${xr} ${y1 + 1}V${mid - gap / 2}M${xr} ${mid + gap / 2}V${y2 - 1}" marker-start="url(#s2ah)" marker-end="url(#s2ah)"/>` +
      `<text x="${xr}" y="${mid}" text-anchor="middle" dominant-baseline="central" transform="rotate(-90 ${xr} ${mid})">${label}</text>`;
  };
  over.setAttribute("viewBox", `0 0 ${W} ${H}`);
  over.innerHTML =
    `<defs><marker id="s2ah" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 .8L8 4L0 7.2z" fill="#d9d7d1" stroke="none"/></marker></defs>` +
    `<path class="dsh" d="M${A.x} ${A.y}H${A.x - 12}V${E.y - 5}H${E.x + 0.5}" marker-end="url(#s2ah)"/>` +
    `<path class="loop" d="M${I.x} ${I.y}H${I.x - 22}V${E.y + 5}H${E.x + 0.5}" marker-end="url(#s2ah)"/>` +
    dim(B.y, D.y, "EVERY 4 H") + dim(E.y, H_.y, "05:35 · 12:35 · 18:35 CR");
}

// ---------------------------------------------------------------- motion

/** A spring from 0 to 1, sampled at 60 per second: [seconds, progress]. */
function spring(k, c, m) {
  const dt = 1 / 240, out = [];
  let x = 0, v = 0, t = 0, next = 0;
  while (t < 2) {
    if (t >= next) { out.push([t, x]); next += 1 / 60; }
    const a = (-k * (x - 1) - c * v) / m;
    v += a * dt; x += v * dt; t += dt;
    if (t > 0.15 && Math.abs(x - 1) < 0.002 && Math.abs(v) < 0.02) break;
  }
  out.push([t, 1]);
  return out;
}
const TILE = spring(360, 21, 0.9);
const TILE_MS = TILE[TILE.length - 1][0] * 1000;
const offset = (t) => t / TILE[TILE.length - 1][0];
const RISE = TILE.map(([t, p]) => ({ offset: offset(t), transform: `translateY(${((1 - p) * 32).toFixed(2)}px) scale(${(0.7 + 0.3 * p).toFixed(4)})`, opacity: Math.min(1, Math.max(0, p / 0.4)).toFixed(3) }));
const POP = TILE.map(([t, p]) => ({ offset: offset(t), transform: `scale(${Math.max(0, p).toFixed(4)})`, opacity: Math.min(1, Math.max(0, p / 0.3)).toFixed(3) }));

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%+/<>=";
const LOWER = "abcdefghijklmnopqrstuvwxyz0123456789";

export function mountDrawing() {
  const root = document.getElementById("s2page");
  if (!root) return () => {};
  const html = document.documentElement;
  const stops = [];
  const timers = [];
  const later = (f, ms) => { const id = setTimeout(f, ms); timers.push(id); return id; };
  const finals = new Set();   // what an interrupted flap or count must land on

  if (!root.dataset.drawn) { render(root); root.dataset.drawn = "1"; }

  const route = $(root, "#route"), over = $(root, "#over");
  const redraw = () => route && over && drawRoute(route, over);
  redraw();
  if (document.fonts?.ready) document.fonts.ready.then(redraw);
  if (window.ResizeObserver && route) { const ro = new ResizeObserver(redraw); ro.observe(route); stops.push(() => ro.disconnect()); }

  // the import matrix: a cell lights its row and its column
  const dsm = $(root, "#dsm");
  if (dsm) {
    const clear = () => dsm.querySelectorAll(".x").forEach((c) => c.classList.remove("x"));
    const over_ = (e) => {
      const td = e.target.closest?.("td");
      clear();
      if (!td) return;
      const tr = td.parentElement, col = td.cellIndex;
      td.classList.add("x"); tr.cells[0].classList.add("x"); dsm.tHead.rows[0].cells[col].classList.add("x");
    };
    dsm.addEventListener("pointerover", over_); dsm.addEventListener("pointerleave", clear);
    stops.push(() => { dsm.removeEventListener("pointerover", over_); dsm.removeEventListener("pointerleave", clear); });
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches || !html.classList.contains("s2-up");
  if (still) {
    html.classList.remove("s2-up");
    over?.classList.add("in");
    return () => stops.forEach((f) => f());
  }
  html.classList.add("s2-live");

  // flap in: each character turns through a few others and lands on its own, left to right
  const flap = (el, wait = 0) => {
    if (!el || el.dataset.fl) return;
    el.dataset.fl = "1";
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    let k = 0;
    for (const n of nodes) {
      if (!n.nodeValue.trim()) continue;
      // the characters in cells of their own width, in one box (so a flex parent sees one item); the plain text
      // comes back once they have all landed
      const box = document.createElement("span");
      const cells = [...n.nodeValue].map((ch) => { const s = document.createElement("span"); s.className = "fl"; s.textContent = ch; return s; });
      box.append(...cells);
      n.replaceWith(box);
      for (const s of cells) s.style.width = `${s.getBoundingClientRect().width}px`;
      let left = cells.filter((s) => s.textContent.trim()).length;
      const done = () => { if (box.isConnected) box.replaceWith(n); finals.delete(done); };
      finals.add(done);
      for (const s of cells) {
        const ch = s.textContent, i = k++;
        if (!ch.trim()) continue;
        const set = ch === ch.toLowerCase() && ch !== ch.toUpperCase() ? LOWER : UPPER;
        const turns = 2 + ((i * 7 + ch.charCodeAt(0)) % 3);
        s.textContent = " ";
        let t = 0;
        const turn = () => {
          if (!box.isConnected) return;
          s.textContent = t < turns ? set[(i * 13 + t * 7 + ch.charCodeAt(0)) % set.length] : ch;
          s.animate([{ transform: "scaleY(.3)" }, { transform: "scaleY(1)" }], { duration: 40 });
          if (t++ < turns) later(turn, 40);
          else if (--left === 0) later(done, 60);
        };
        later(turn, wait + i * 18);
      }
    }
  };

  // the mark: a pixel flip, square by square, and back
  const squares = [...root.querySelectorAll("#vec .q")];
  const fill = (q, on) => { q.firstChild.setAttribute("fill", on ? "currentColor" : "var(--bg)"); q.lastChild.setAttribute("stroke", on ? "var(--bg)" : "currentColor"); };
  const pixelFlip = () => {
    squares.forEach((q, i) => later(() => fill(q, true), 100 + i * 200));
    const back = 100 + squares.length * 200 + 900;
    squares.forEach((q, i) => later(() => fill(q, false), back + (squares.length - 1 - i) * 200));
  };
  stops.push(() => squares.forEach((q) => fill(q, false)));

  // the ring: the estimate draws round, the ticks light one by one, the share counts up; then a sweep now and then
  const ring = $(root, "#ring");
  const ticks = ring ? [...ring.querySelectorAll(".tk path")] : [];
  const ringIn = () => {
    const est = ring.querySelector(".est"), rest = ring.querySelector(".rest"), pct = ring.querySelector(".pct");
    const len = est.getTotalLength();
    est.animate([{ strokeDasharray: `0 ${len}` }, { strokeDasharray: `${len} ${len}` }], { duration: 1100, easing: "cubic-bezier(.2,.7,.2,1)" });
    rest.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 700, fill: "backwards" });
    ticks.forEach((p, i) => p.animate([{ opacity: 0 }, { opacity: p.style.opacity }], { duration: 1, delay: 200 + i * 45, fill: "backwards" }));
    const goal = Math.round(SHARE * 100), t0 = performance.now();
    const land = () => { pct.textContent = `${goal}%`; finals.delete(land); };
    finals.add(land);
    const count = (now) => {
      const f = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - f, 3);
      pct.textContent = `${Math.round(goal * e)}%`;
      if (f < 1 && finals.has(land)) requestAnimationFrame(count); else land();
    };
    requestAnimationFrame(count);
  };
  const sweep = () => ticks.forEach((p, i) => p.animate([{ opacity: p.style.opacity }, { opacity: 1 }, { opacity: p.style.opacity }], { duration: 320, delay: i * 40 }));

  // the till prints its lines
  const printIn = (rc) => rc.querySelectorAll(".rl").forEach((l, i) => l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: 120 + i * 70, fill: "backwards" }));

  // the matrix: its marks pop in, row by row
  const marksIn = (wrap) => {
    wrap.querySelectorAll("td").forEach((td, i) => {
      const el = td.firstElementChild;
      if (el) el.animate(POP, { duration: TILE_MS, delay: 150 + i * 14, fill: "backwards" });
      else if (td.classList.contains("self")) td.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 150 + i * 14, fill: "backwards" });
    });
  };

  // sheet 01's lines draw themselves once
  let overIn = false;
  const routeIn = () => {
    if (overIn || !over) return;
    overIn = true;
    over.classList.add("in");
    over.querySelectorAll("path.loop,path.dl").forEach((p, i) => {
      const len = p.getTotalLength();
      p.animate([{ strokeDasharray: `0 ${len}` }, { strokeDasharray: `${len} ${len}` }], { duration: 900, delay: 200 + i * 120, easing: "cubic-bezier(.3,.7,.2,1)", fill: "backwards" });
    });
  };

  // a piece's own entrance, as it takes its turn
  const arrive = (p) => {
    if (p.matches(".cap,.lab")) flap(p, 60);
    else if (p.matches(".tb>div")) flap(p.querySelector("dd"), 80);
    else if (p.matches(".st>.dat")) { p.parentElement.classList.add("drawn"); flap(p, 40); if (p.parentElement.dataset.k === "A") routeIn(); }
    else if (p.matches(".st>.fcf")) flap(p.querySelector("b"), 80);
    else if (p.matches(".gate")) flap(p.querySelector(".ct"), 120);
    else if (p.matches(".dsm-wrap")) marksIn(p);
    else if (p.matches(".ring")) ringIn();
    else if (p.matches(".rcpt")) printIn(p);
    else if (p.matches(".mark .vec")) later(pixelFlip, 300);
  };

  // upr: the pieces that show take turns, one at a time, the top row first and its rightmost first
  const queue = new Set();
  let ticking = 0;
  const play = (p) => {
    p.classList.add("in");
    const r = p.getBoundingClientRect();
    // its own entrance first: a flap measures its cells, and the rise would have them at 0.7 of their width
    arrive(p);
    const a = r.bottom > 0 && r.top < innerHeight ? p.animate(RISE, { duration: TILE_MS, easing: "linear" }) : null;
    if (a) a.finished.then(() => settle(p), () => {});
    else settle(p);
  };
  const tick = () => {
    ticking = 0;
    let best = null, bk = null;
    for (const p of queue) {
      const r = p.getBoundingClientRect();
      const k = [Math.round(r.top / 12), -r.right];
      if (!best || k[0] < bk[0] || (k[0] === bk[0] && k[1] < bk[1])) { best = p; bk = k; }
    }
    if (!best) return;
    queue.delete(best);
    play(best);
    if (queue.size) ticking = later(tick, GAP);
  };
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { queue.add(e.target); io.unobserve(e.target); }
    if (queue.size && !ticking) ticking = later(tick, 0);
  }, { rootMargin: "0px 0px -4% 0px" });
  // the pieces wait for the drawing's faces (at most 1.5 s), so nothing is measured in a stand-in font
  let live = true;
  Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => {
    if (live) root.querySelectorAll(PIECES).forEach((p) => { if (!p.classList.contains("in")) io.observe(p); });
  });
  stops.push(() => { live = false; io.disconnect(); });

  // leaving at the top, a piece hints its entrance played back: it rises on and shrinks into a fade as it goes up
  // past the screen's top, tied to the scroll and smoothed by a spring, and comes back the same way. A piece takes
  // part once its rise has landed. Its scale's origin is its bottom edge, so a tall piece keeps the part still showing.
  const hinted = new Map();   // piece → its spring { x, v } and what was last written { ty, s }
  const LEAVE = { y: -14, s: 0.84, o: 0.15 };
  const BAND = () => Math.min(200, Math.max(110, innerHeight * 0.22));
  const settle = (p) => {
    if (!live || hinted.has(p)) return;
    p.style.transformOrigin = "50% 100%";
    hinted.set(p, { x: 0, v: 0, ty: 0, s: 1 });
    wake();
  };
  // a piece's box without its hint: the bottom moves only with the rise; the scale is about the bottom's middle
  const plain = (el) => {
    const r = el.getBoundingClientRect(), h = hinted.get(el);
    if (!h) return r;
    const bottom = r.bottom - h.ty, height = r.height / h.s, width = r.width / h.s, cx = r.left + r.width / 2;
    return { top: bottom - height, bottom, left: cx - width / 2, right: cx + width / 2, width, height };
  };
  let raf = 0, last = 0;
  const frame = (now) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const band = BAND(), y0 = scrollY;
    // read every box first, then write, so the page lays out once a frame
    const goals = [];
    for (const [p, h] of hinted) {
      const b = plain(p).bottom;
      // the band is the screen's top, but never more than the piece's own distance from the page's top,
      // so what sits at the very top of the page is whole when the page is
      const top = Math.min(band, b + y0);
      goals.push(top <= 0 || b >= top ? 0 : b <= 0 ? 1 : 1 - b / top);
    }
    let moving = false, i = 0;
    for (const [p, h] of hinted) {
      const goal = goals[i++];
      // Grow's spring {240, 19, mass 0.6}: a touch past on the way back
      for (let t = 0; t < dt; t += 1 / 240) { h.v += ((-240 * (h.x - goal) - 19 * h.v) / 0.6) / 240; h.x += h.v / 240; }
      if (Math.abs(h.x - goal) < 0.0005 && Math.abs(h.v) < 0.005) { h.x = goal; h.v = 0; } else moving = true;
      const e = h.x > 0 ? h.x * h.x : h.x;
      const ty = +(LEAVE.y * e).toFixed(2), s = +(1 + (LEAVE.s - 1) * e).toFixed(4);
      if (ty === h.ty && s === h.s) continue;
      h.ty = ty; h.s = s;
      p.style.translate = ty ? `0 ${ty}px` : "";
      p.style.scale = s !== 1 ? `${s}` : "";
      p.style.opacity = e > 0 ? (1 + (LEAVE.o - 1) * e).toFixed(3) : "";
    }
    if (moving) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const wake = () => { if (!raf && live) raf = requestAnimationFrame(frame); };
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", wake);
  stops.push(() => {
    cancelAnimationFrame(raf);
    removeEventListener("scroll", wake);
    removeEventListener("resize", wake);
    for (const p of hinted.keys()) { p.style.translate = p.style.scale = p.style.opacity = p.style.transformOrigin = ""; }
    hinted.clear();
  });

  // a story runs the route: A to I down the spine, then up the taste loop into E; each datum turns inside out
  if (route) {
    const pk = document.createElement("i");
    pk.className = "pk";
    pk.setAttribute("aria-hidden", "true");
    route.append(pk);
    let run = null, runTimers = [], seen = false, idle = 0;
    const DWELL = 360, SPEED = 0.26; // ms at a datum; px per ms between them
    const clearRun = () => {
      run?.cancel(); run = null;
      runTimers.forEach(clearTimeout); runTimers = [];
      pk.classList.remove("r");
      route.querySelectorAll(".dat.hit").forEach((d) => d.classList.remove("hit"));
    };
    const soon = (f, ms) => runTimers.push(setTimeout(f, ms));
    const hit = (d, t) => { soon(() => d.classList.add("hit"), t); soon(() => d.classList.remove("hit"), t + DWELL); };
    const send = (from = 0) => {
      clearRun();
      clearTimeout(idle);
      const box = route.getBoundingClientRect();
      const st = [...KEYS].map((k) => {
        const d = route.querySelector(`[data-k="${k}"] .dat`);
        const r = plain(d);
        return { k, d, x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, r: r.width / 2 };
      });
      const kf = [];
      let t = 0;
      const at = (x, y, o) => kf.push({ t, transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`, opacity: o });
      at(st[from].x, st[from].y + st[from].r, 0);
      hit(st[from].d, 0);
      for (let i = from; i < st.length - 1; i++) {
        const a = st[i], b = st[i + 1];
        t += DWELL;
        at(a.x, a.y + a.r, 0); t += 1; at(a.x, a.y + a.r, 1);
        if (a.k === "F") soon(() => pk.classList.add("r"), t);
        if (a.k === "G") soon(() => pk.classList.remove("r"), t);
        t += Math.max(1, (b.y - b.r - (a.y + a.r)) / SPEED);
        at(b.x, b.y - b.r, 1); t += 1; at(b.x, b.y - b.r, 0);
        hit(b.d, t);
        if (b.k === "F") soon(() => { const z = root.querySelector("#zap"); if (z) { z.classList.remove("zap"); void z.offsetWidth; z.classList.add("zap"); } }, t + 120);
      }
      // the taste loop: out of I to the left, up, and into E
      const I = st[8], E = st[4], lx = I.x - I.r - 22, ex = E.x - Math.sqrt(E.r * E.r - 25);
      t += DWELL;
      at(I.x - I.r, I.y, 0); t += 1; at(I.x - I.r, I.y, 1);
      t += 22 / SPEED; at(lx, I.y, 1);
      t += (I.y - E.y - 5) / SPEED; at(lx, E.y + 5, 1);
      t += (ex - lx) / SPEED; at(ex, E.y + 5, 1); t += 1; at(ex, E.y + 5, 0);
      hit(E.d, t);
      t += DWELL;
      at(ex, E.y + 5, 0);
      run = pk.animate(kf.map((f) => ({ offset: f.t / t, transform: f.transform, opacity: f.opacity })), { duration: t, easing: "linear" });
      run.onfinish = () => { run = null; if (seen) idle = setTimeout(() => send(0), 2600); };
    };
    const tap = (e) => {
      const d = e.target.closest?.(".dat");
      const i = d ? KEYS.indexOf(d.parentElement.dataset.k ?? "") : -1;
      if (i >= 0) send(i);
    };
    route.addEventListener("click", tap);
    const vis = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !run) { clearTimeout(idle); idle = setTimeout(() => send(0), 1600); }
      if (!seen) clearTimeout(idle);
    }, { threshold: 0.15 });
    vis.observe(route);
    stops.push(() => { vis.disconnect(); route.removeEventListener("click", tap); clearTimeout(idle); clearRun(); pk.remove(); });
  }

  // now and then, while they show: the mark flips, the ring sweeps
  const loops = [["#vec", pixelFlip, 9000], ["#ring", sweep, 5200]].map(([sel, f, every]) => {
    const el = $(root, sel);
    if (!el) return null;
    let on = false, id = 0;
    const loop = () => { if (on) { f(); id = setTimeout(loop, every); } };
    const o = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) id = setTimeout(loop, every); if (!on) clearTimeout(id); });
    o.observe(el);
    return () => { o.disconnect(); clearTimeout(id); };
  });
  loops.forEach((f) => f && stops.push(f));

  // the page rubber-bands a little at its top and bottom (Histok's squish: up to 5% over 300 px)
  const page = root;
  let pin = null, edge = "top";
  const maxY = () => document.documentElement.scrollHeight - innerHeight;
  const release = () => {
    if (pin === null && !page.style.transform) return;
    pin = null;
    page.style.transition = "transform .5s linear(0,.3 8%,.75 20%,1.02 34%,1.01 48%,1)";
    page.style.transform = "";
  };
  const move = (e) => {
    if (e.touches.length !== 1 || document.querySelector(".s2-log-dim.open")) return;
    const y = e.touches[0].clientY;
    const atTop = scrollY <= 0, atBottom = scrollY >= maxY() - 1;
    if (!atTop && !atBottom) { if (pin !== null) release(); return; }
    if (pin === null) { pin = y; edge = atTop ? "top" : "bottom"; }
    const d = y - pin, push = edge === "top" ? Math.max(0, d) : Math.max(0, -d);
    page.style.transition = "none";
    page.style.transformOrigin = edge === "top" ? "50% 0" : "50% 100%";
    page.style.transform = push ? `scale(${(1 - (Math.min(push, 300) / 300) * 0.05).toFixed(4)})` : "";
  };
  addEventListener("touchmove", move, { passive: true });
  addEventListener("touchend", release);
  addEventListener("touchcancel", release);
  stops.push(() => { removeEventListener("touchmove", move); removeEventListener("touchend", release); removeEventListener("touchcancel", release); page.style.transform = ""; });

  return () => {
    stops.forEach((f) => f());
    timers.forEach(clearTimeout);
    finals.forEach((f) => f());
    root.querySelectorAll(PIECES).forEach((p) => p.classList.add("in"));
    root.querySelectorAll(".st").forEach((s) => s.classList.add("drawn"));
    over?.classList.add("in");
  };
}
