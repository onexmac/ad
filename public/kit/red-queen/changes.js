// The list of changes (docs/changelog.md in nerv): the version sits at the end of the puzzle box's label, and a tap on
// it opens every release, newest first: its number (the newest with its date) and Claude's line, the output. A tap on
// the line unfolds what Marcos said above it, in grey; another folds it. The sheet closes by a pull down from its top,
// a slide to the right, a push on past its end, Escape, or the Close key at its foot.
// The page carries its version on <html data-version>; the text comes from window.RQ_CHANGELOG in an artifact build,
// otherwise from the app's own changelog page, fetched the first time the list opens.
const ver = document.documentElement.dataset.version, key = document.getElementById('ver');
if (ver && key) {
  (key.querySelector('.v') || key).textContent = ver; key.hidden = false;
  const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const plain = s => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`(.+?)`/g, '$1').replace(/\[(.+?)\]\(.+?\)/g, '$1');
  function parseLog(md) {
    const out = []; let cur = null, first = null;
    const close = () => { if (cur && !cur.claude.length && first) cur.claude.push(first) };
    for (const l of md.split('\n')) {
      let m = /^## (\d+\.\d+\.\d+) · (.+)$/.exec(l);
      if (m) { close(); cur = {ver: m[1], date: m[2], said: [], claude: []}; first = null; out.push(cur); continue }
      if (/^## /.test(l)) { close(); cur = null; continue }
      if (!cur) continue;
      if ((m = /^\*\*Claude:\*\*\s*(.*)$/.exec(l))) cur.claude.push(m[1]);
      else if ((m = /^Asked by Marcos,? (.*?): "(.*)"\s*$/.exec(l))) cur.said.push({text: m[2], bug: false});
      else if ((m = /^- \*\*Bug fix\.\*\* Marcos,? (.*?): "(.*)"\s*$/.exec(l))) cur.said.push({text: m[2], bug: true});
      else if (!first && (m = /^- (.*)$/.exec(l))) first = m[1];
    }
    close(); return out;
  }
  const host = document.getElementById('rs') || document.body;
  const dim = document.createElement('div');
  dim.className = 'log-dim'; dim.setAttribute('aria-hidden', 'true');
  dim.innerHTML = '<div class="log" role="dialog" aria-modal="true" aria-label="Changes" inert><div class="log-scroll"><header class="log-head"><b>Changes</b><span>Red Queen · log</span></header><div class="log-list"><p class="log-note">Loading…</p></div></div><div class="log-foot"><button class="k log-close" type="button">Close</button></div></div>';
  host.append(dim);
  const sheet = dim.firstChild, sc = sheet.querySelector('.log-scroll'), list = sheet.querySelector('.log-list');
  let loaded = false;
  const fill = md => {
    list.innerHTML = parseLog(md).map((e, i) => {
      const line = esc(e.claude.map(plain).join(' ')), said = e.said.map(q => `<p class="said"><b>${q.bug ? 'Input · bug' : 'Input'}</b>${esc(q.text)}</p>`).join('');
      return `<article class="rel"><h3><span class="num">${e.ver}</span>${i ? '' : `<span class="when">${esc(e.date)}</span>`}</h3>` +
        (said ? `<div class="fold"><div>${said}</div></div><button type="button" class="line" aria-expanded="false"><b>Output</b>${line}</button>` : `<p class="line">${line}</p>`) + '</article>';
    }).join('');
  };
  const load = () => {
    if (loaded) return; loaded = true;
    if (window.RQ_CHANGELOG) return fill(window.RQ_CHANGELOG);
    fetch('changelog').then(r => r.ok ? r.text() : Promise.reject(r.status)).then(fill, () => { loaded = false; list.innerHTML = '<p class="log-note">The list didn’t load.</p>' });
  };
  const open = () => { load(); dim.classList.add('open'); dim.setAttribute('aria-hidden', 'false'); sheet.inert = false };
  const shut = () => { dim.classList.remove('open'); dim.setAttribute('aria-hidden', 'true'); sheet.inert = true; key.focus({preventScroll: true}) };
  key.addEventListener('click', open);
  dim.addEventListener('click', e => { if (e.target === dim) shut() });
  sheet.querySelector('.log-close').addEventListener('click', shut);
  list.addEventListener('click', e => {
    const b = e.target.closest('button.line'); if (!b) return;
    const on = b.closest('.rel').classList.toggle('on'); b.setAttribute('aria-expanded', on);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && dim.classList.contains('open')) { e.preventDefault(); shut() } });
  // pull down from its top, slide right, or push on past its end: it follows the finger and closes past a mark
  let g = null;
  const settle = () => { sheet.style.transition = ''; sheet.style.translate = '' };
  sheet.addEventListener('touchstart', e => {
    if (g) { if (g.mode && g.mode !== 'scroll') settle(); g = null; return }
    const t = e.touches[0];
    g = {id: t.identifier, x: t.clientX, y: t.clientY, top: sc.scrollTop <= 0, end: sc.scrollTop >= sc.scrollHeight - sc.clientHeight - 1, mode: '', d: 0};
  }, {passive: true});
  sheet.addEventListener('touchmove', e => {
    if (!g) return; const t = [...e.touches].find(x => x.identifier === g.id); if (!t) return;
    const dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.mode) { if (Math.hypot(dx, dy) < 8) return; g.mode = dx > Math.abs(dy) ? 'side' : g.top && dy > 0 ? 'down' : g.end && dy < 0 ? 'past' : 'scroll' }
    if (g.mode === 'scroll') return;
    if (e.cancelable) e.preventDefault(); else { g.mode = 'scroll'; settle(); return }
    g.d = Math.max(0, g.mode === 'side' ? dx : g.mode === 'down' ? dy : -dy);
    sheet.style.transition = 'none';
    sheet.style.translate = g.mode === 'side' ? `${g.d}px 0` : g.mode === 'down' ? `0 ${g.d * .7}px` : `0 ${-Math.min(48, g.d * .25)}px`;
  }, {passive: false});
  const end = e => {
    if (!g || ![...e.changedTouches].some(x => x.identifier === g.id)) return;
    const go = e.type === 'touchend' && g.mode && g.mode !== 'scroll' && g.d > (g.mode === 'past' ? 110 : 80);
    settle(); if (go) shut(); g = null;
  };
  sheet.addEventListener('touchend', end); sheet.addEventListener('touchcancel', end);
}
