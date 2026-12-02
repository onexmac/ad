// The player's own settings (3.3.9): Cube OS's Controls (its three levels, Disable Roll and Super Pro 2x Dots) and its Audio (the two
// levels, and sound on or off). The app keeps them in the browser's storage as each is set, as it always has. But a
// phone's browser may empty that storage by itself: Safari empties what a site's scripts have stored when the site has
// not been opened for a week, and a cookie a script writes lasts no longer. A cookie that comes with a response from
// the site's own server is left alone. So the settings are kept a second time, in one of those: the app sends them to
// its prefs route, and the answer sets the cookie. Opening, whatever the storage lacks is taken from the cookie and
// put back in the storage.
//
// The cookie: axis-cube-prefs = 3.sens.force.mom.roll.music.sfx.muted.lang.pro.day: its format's number, the settings
// (the levels 0 to 100, the switches 0 or 1, the language 0 English or 1 Spanish, Super Pro 0 off or 1 on), and the day
// the server wrote it (days since 1970), so that it is written again well before it runs out. A setting added later
// goes after the last one, and the format's number goes up (2: the language, 1 Dec; 3: Super Pro, 2 Dec). An older
// cookie is still read: format 1 as English, formats 1 and 2 with Super Pro off.
//
// Where there is no server (the labs, and the app as an artifact), the storage is all there is.

export const PREF_KEYS = { ctl: 'axis-cube-controls-2', aud: 'axis-cube-audio', mute: 'axis-cube-muted', lang: 'axis-cube-lang' };
export const PREF_COOKIE = 'axis-cube-prefs';
const FORMAT = 3, RENEW = 30, WAIT = 700;                // written again after RENEW days; sent WAIT ms after the last change
const level = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));

/** The settings a cookie's value (or what the app sends) holds, or null if it is not one. */
export function parsePrefs(text) {
  const f = String(text == null ? '' : text).split('.'), v = Number(f[0]), N = { 1: 8, 2: 9, 3: 10 }[v] || 0;   // (how many numbers before the day, by format)
  if (!N || f.length < N || f.length > N + 1 || f.some((x) => !/^\d{1,6}$/.test(x))) return null;
  const n = f.map(Number);
  return { sens: level(n[1]), force: level(n[2]), mom: level(n[3]), noRoll: n[4] === 1, music: level(n[5]), sfx: level(n[6]), muted: n[7] === 1, lang: v === 1 ? 'en' : n[8] === 1 ? 'es' : 'en', pro: v >= 3 && n[9] === 1, day: n[N] || 0 };
}

/** The settings as the cookie's value: digits and dots only. With a day, as the server writes it. */
export function packPrefs(p, day) {
  const out = [FORMAT, level(p.sens), level(p.force), level(p.mom), p.noRoll ? 1 : 0, level(p.music), level(p.sfx), p.muted ? 1 : 0, p.lang === 'es' ? 1 : 0, p.pro ? 1 : 0];
  if (day) out.push(Math.floor(day));
  return out.join('.');
}

function cookiePrefs() {
  try {
    const m = document.cookie.match(new RegExp('(?:^|;\\s*)' + PREF_COOKIE + '=([^;]*)'));
    return m ? parsePrefs(decodeURIComponent(m[1])) : null;
  } catch { return null; }
}
const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key, value) => { try { localStorage.setItem(key, value); } catch { /* no storage: kept for this visit */ } };

/** The language kept: 'es' or 'en'. For the scene, before it builds anything with words on it. */
export function keptLang() {
  const l = stored(PREF_KEYS.lang);
  if (l === 'es' || l === 'en') return l;
  const c = cookiePrefs();
  return c ? c.lang : 'en';
}
/** Sound off, as kept: for the page, which makes its sound before the room is built. */
export function keptMuted() {
  const m = stored(PREF_KEYS.mute);
  if (m !== null) return m === '1';
  const c = cookiePrefs();
  return !!(c && c.muted);
}

/**
 * The settings as kept, and how to keep them. url: the prefs route, or '' where there is none.
 * kept: { ctl, aud, muted }, each null if never set. keep(now): into the storage at once, and to the cookie a moment
 * after the last change. sync(now): once, opening: the cookie is written if it is missing, behind or getting old.
 */
export function makePrefs(url) {
  const cookie = cookiePrefs(), kept = { ctl: null, aud: null, muted: null, lang: keptLang() };
  let had = false;                                       // something was in the storage: the player has set something before
  const json = (key) => { try { const k = JSON.parse(stored(key) || 'null'); return k && typeof k === 'object' ? k : null; } catch { return null; } };
  kept.ctl = json(PREF_KEYS.ctl);
  if (kept.ctl) had = true;
  else if (cookie) { kept.ctl = { sens: cookie.sens, force: cookie.force, mom: cookie.mom, noRoll: cookie.noRoll, pro: cookie.pro }; store(PREF_KEYS.ctl, JSON.stringify(kept.ctl)); }
  kept.aud = json(PREF_KEYS.aud);
  if (kept.aud) had = true;
  else if (cookie) { kept.aud = { music: cookie.music, sfx: cookie.sfx }; store(PREF_KEYS.aud, JSON.stringify(kept.aud)); }
  const m = stored(PREF_KEYS.mute);
  if (m !== null) { kept.muted = m === '1'; had = true; }
  else if (cookie) { kept.muted = cookie.muted; store(PREF_KEYS.mute, cookie.muted ? '1' : '0'); }
  if (stored(PREF_KEYS.lang) === null && cookie && cookie.lang === 'es') store(PREF_KEYS.lang, 'es');

  const flat = (s) => ({ sens: s.ctl.sens, force: s.ctl.force, mom: s.ctl.mom, noRoll: s.ctl.noRoll, music: s.aud.music, sfx: s.aud.sfx, muted: s.muted, lang: s.lang || 'en', pro: !!s.ctl.pro });
  let timer = 0, waiting = null;
  const send = () => {
    clearTimeout(timer); timer = 0;
    if (!url || !waiting) return;
    const body = packPrefs(waiting); waiting = null;
    try { fetch(url, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => { /* next time */ }); } catch { /* next time */ }
  };
  const later = (s) => { if (!url) return; waiting = flat(s); clearTimeout(timer); timer = setTimeout(send, WAIT); };
  const leaving = () => { if (timer) send(); };          // the page goes before the moment is up: sent now
  const hidden = () => { if (document.visibilityState === 'hidden') leaving(); };
  if (url) { document.addEventListener('visibilitychange', hidden); window.addEventListener('pagehide', leaving); }
  return {
    kept, cookie,
    now: () => { if (timer) send(); },                  // (the page about to be taken down: what is waiting, sent)
    keep(s) {
      store(PREF_KEYS.ctl, JSON.stringify(s.ctl)); store(PREF_KEYS.aud, JSON.stringify(s.aud)); store(PREF_KEYS.mute, s.muted ? '1' : '0'); store(PREF_KEYS.lang, s.lang || 'en');
      had = true; later(s);
    },
    sync(s) {
      if (!url) return;
      if (!cookie) { if (had) later(s); return; }       // set before there was a cookie: kept there from now
      if (packPrefs(cookie) !== packPrefs(flat(s)) || Math.floor(Date.now() / 86400000) - cookie.day >= RENEW) later(s);
    },
    dispose() { leaving(); document.removeEventListener('visibilitychange', hidden); window.removeEventListener('pagehide', leaving); },
  };
}
