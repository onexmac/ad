// Cal35's states for the harmonics audit (scripts/harmonics/audit.mjs): a line being written, a result picked,
// the long-press menu, the link banner, Calcbot's pages (more keys, the tape), the search sheet with its hits, the history,
// a snap folder, and an AD presupuesto with three versions (its tag strip).
export default async function states(page, check) {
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
