// Cal35's states for the harmonics audit (scripts/harmonics/audit.mjs): a line being written, a result picked,
// the long-press menu, the link banner, the search sheet with its hits, the history, and a snap folder.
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
  await page.locator(".cal-keys button[aria-label='Buscar en BC'], .cal-key.find").first().click().catch(() => {});
  await page.waitForTimeout(600);
  await check("search sheet");
  const put = page.locator(".cal-primary").first();
  if (await put.count()) { await put.click(); await page.waitForTimeout(900); await check("captures on the canvas"); }
  const cap = page.locator(".cal-cap").first();
  if (await cap.count()) { await hold(".cal-cap"); await check("menu on a capture"); await page.mouse.click(5, 5); }
}
