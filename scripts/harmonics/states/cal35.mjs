// Cal35's states for the harmonics audit (scripts/harmonics/audit.mjs): a line being written, a result picked,
// the long-press menu, the link banner, Calcbot's pages (more keys, the tape), the search sheet with its hits, the history,
// a snap folder, and an AD presupuesto with three versions (its tag strip).
// The hoja labs (hoja-m, hoja-ml, hoja-d, hoja-dl) open on the presupuesto's spreadsheet: a cell picked, a number
// typed over it, a formula being written by taps, every page of the swipr, ⋮ and its menu, the pages being edited,
// a text cell with the keyboard's field, a range with its instant figures (phone); a cell, a formula, each popover
// and the inspector (desk).
async function sheet(page, check) {
  const wait = (ms) => page.waitForTimeout(ms);
  const desk = (await page.locator(".sh-desk").count()) > 0;
  const cell = async (r, c) => {
    const at = await page.evaluate(({ r, c }) => {
      const t = document.querySelector(".sh-table");
      const rows = [...t.querySelectorAll(".sh-body > .sh-row")];
      const el = rows[r]?.children[c];
      if (!el) return null;
      // scroll the table's own scroller, never with scrollIntoView (it would shift overflow: hidden boxes too)
      let sc = el.parentElement;
      while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowX + getComputedStyle(sc).overflowY)) sc = sc.parentElement;
      if (sc) {
        const v = sc.getBoundingClientRect(), e = el.getBoundingClientRect();
        sc.scrollLeft += e.left + e.width / 2 - (v.left + v.width / 2);
        sc.scrollTop += e.top + e.height / 2 - (v.top + v.height / 2);
      }
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    }, { r, c });
    if (at) await (desk ? page.mouse.click(at.x, at.y) : page.touchscreen.tap(at.x, at.y));
    await wait(250);
  };
  const tryClick = async (sel) => { const l = page.locator(sel).first(); if (await l.count()) { await l.click().catch(() => {}); await wait(450); return true; } return false; };
  if (desk) {
    await cell(2, 3);
    await check("hoja (desk): a cell picked");
    await page.keyboard.type("=");
    await cell(2, 2);
    await page.keyboard.type("/");
    await cell(3, 2);
    await check("hoja (desk): a formula being written");
    await page.keyboard.press("Escape");
    await wait(200);
    for (const [sel, name] of [[".sh-dtools button:has-text('fx')", "functions"], [".sh-dtools button.ad", "AD's figures"], ["[aria-label='Versiones']", "versions"]]) {
      if (await tryClick(sel)) { await check(`hoja (desk): ${name}`); await tryClick(".sh-pop .cal-close"); }
    }
    if (await tryClick(".sh-dtools button:has-text('Formato')")) { await cell(2, 3); await check("hoja (desk): the inspector"); }
    return;
  }
  const key = (k) => page.locator(`.cal-keys button[aria-label="${k}"]`).first().click().then(() => wait(90));
  await cell(1, 3);
  await check("hoja: a cell picked");
  await cell(1, 3);
  await key("1");
  await check("hoja: a number typed over a cell");
  await key("=");
  await key("=");
  await cell(1, 2);
  await key("÷");
  await cell(2, 2);
  await check("hoja: a formula being written");
  await tryClick(".sh-key.ok");
  // the swipr: every page in sight, by its dot (the dots' order is the page's: a lab's own edit may have moved them)
  const names = await page.locator(".sw-dots button").evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-label")));
  for (let i = 0; i < names.length; i++) {
    await page.locator(".sw-dots button").nth(i).click().catch(() => {});
    await wait(500);
    await check(`hoja: the swipr, ${names[i]}`);
  }
  await page.locator(".sw-dots button").first().click().catch(() => {});
  await wait(400);
  // ⋮, then the pages as tiles
  if (await tryClick(".sh-more")) {
    await check("hoja: ⋮, its menu");
    if (await tryClick(".sw-mi:has-text('Editar teclados')")) {
      await check("hoja: editing the swipr's pages");
      await page.locator(".sw-done").click({ force: true }).catch(() => {});
      await wait(400);
    }
  }
  await cell(3, 0);
  await cell(3, 0);
  await check("hoja: a text cell, its field");
  await tryClick(".sh-key.ok");
  const knob = page.locator(".sh-knob").first();
  await cell(1, 4);
  if (await knob.count()) {
    const k = await knob.boundingBox();
    await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2 + i * 14); await wait(16); }
    await page.mouse.up();
    await wait(300);
    await check("hoja: a range, its instant figures");
  }
}

export default async function states(page, check) {
  if (await page.locator(".sh-scroll, .sh-desk").count()) return sheet(page, check);
  const board = page.locator(".cal-board");
  const b = await board.boundingBox();
  const at = (x, y) => page.mouse.click(b.x + x, b.y + y);
  const key = (k) => page.locator(`.cal-keys button[aria-label="${k}"]`).first().click();
  const hold = async (sel) => {
    const r = await page.locator(sel).first().boundingBox();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(650);
    await page.mouse.up();
    await page.waitForTimeout(300);
  };
  await at(60, 60);
  for (const k of ["1", "+", "2"]) await key(k);
  await page.waitForTimeout(300);
  await check("line being written");
  await page.locator(".cal-num").first().click();
  await page.waitForTimeout(300);
  await check("first number being edited");
  await key("=");
  await page.waitForTimeout(300);
  await check("result picked");
  await key("×");
  await page.waitForTimeout(300);
  await check("linked line, its link at the corner");
  await key("2");
  await key("=");
  await page.waitForTimeout(300);
  await hold(".cal-res >> nth=0");
  await check("menu on a result");
  const link = page.locator(".cal-mi[aria-label='Vincular']");
  if (await link.count()) { await link.click(); await page.waitForTimeout(300); await check("link banner"); await page.locator(".cal-banner button").click(); }
  await hold(".cal-num >> nth=0");
  const slide = page.locator(".cal-mi[aria-label='Deslizar']");
  if (await slide.count()) { await slide.click(); await page.waitForTimeout(400); await check("slider under a number"); await page.mouse.click(5, 300); await page.waitForTimeout(300); }
  // Calcbot's keypad: slide left for more keys, right (twice) for the tape and its search bar
  const pad = await page.locator(".cal-pad").boundingBox();
  const swipe = async (dx) => {
    const y = pad.y + pad.height / 2, x0 = pad.x + pad.width / 2;
    await page.mouse.move(x0, y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) { await page.mouse.move(x0 + (dx * i) / 10, y); await page.waitForTimeout(16); }
    await page.mouse.up();
    await page.waitForTimeout(600);
  };
  await swipe(-200);
  await check("more keys");
  await swipe(200);
  await swipe(200);
  await check("the tape");
  await page.locator(".cal-tape-find input").fill("zz");
  await page.waitForTimeout(200);
  await check("the tape, nothing found");
  await page.locator(".cal-tape-find input").fill("");
  await swipe(-200);
  await page.locator(".cal-keys button[aria-label='Buscar en AD'], .cal-key.find").first().click().catch(() => {});
  await page.waitForTimeout(600);
  await check("search sheet");
  const put = page.locator(".cal-primary").first();
  if (await put.count()) { await put.click(); await page.waitForTimeout(900); await check("captures on the canvas"); }
  const cap = page.locator(".cal-cap").first();
  if (await cap.count()) { await hold(".cal-cap"); await check("menu on a capture"); await page.mouse.click(5, 5); }
  // an AD presupuesto opened from one of its numbers, then three versions of it, so its tag strip runs past the screen
  const dbl = async () => {
    await page.locator(".cal-cap").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const r = await page.locator(".cal-cap").first().boundingBox();
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
    await page.waitForTimeout(110);
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
    await page.waitForTimeout(1000);
  };
  if (!(await cap.count())) return;
  await page.waitForTimeout(400);
  await dbl();
  if (!(await page.locator(".cal-versions").count())) return;
  await check("a presupuesto");
  for (const n of [0, 1, 2]) {
    await page.locator(".cal-num").nth(n).click();
    await page.waitForTimeout(300);
    await key(String(n + 7));
    await page.waitForTimeout(700);
    if (n < 2) {
      await page.locator(".cal-back").click();
      await page.waitForTimeout(1500);
      await dbl();
      if (!(await page.locator(".cal-back").count())) return console.log("states: the presupuesto didn't open again");
    }
  }
  await check("a presupuesto, three versions");
  await page.locator(".cal-bud-more").click();
  await page.waitForTimeout(700);
  await check("versions menu");
}
