export default async function (page, { touch, shot, wait }) {
  const tap = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
  const center = (k) => page.evaluate((k) => { const p = __G.btn[k]; return [p.x + p.w / 2, p.y + p.h / 2]; }, k);
  await tap(...(await center('play'))); await wait(1000); await shot(1);
  // swipe the first word with real input
  const pts = await page.evaluate(() => { const S = __G.S; const w = S.data.w.map((p) => p[0]).sort((a, b) => a.length - b.length)[0]; const idx = []; for (const ch of w) idx.push(S.letters.findIndex((c, j) => c === ch && !idx.includes(j))); return idx.map((i) => { const p = __G.letterPos(i); return [p.x, p.y]; }); });
  if (touch) { await page.touchscreen.touchStart(...pts[0]); for (const p of pts.slice(1)) { await page.touchscreen.touchMove(p[0], p[1]); await wait(60); } await shot(2); await page.touchscreen.touchEnd(); }
  else { await page.mouse.move(...pts[0]); await page.mouse.down(); for (const p of pts.slice(1)) { await page.mouse.move(p[0], p[1], { steps: 5 }); } await shot(2); await page.mouse.up(); }
  await wait(900); await shot(3);
  await page.evaluate(() => __G.startLevel(45)); await wait(2800); await page.evaluate(() => { const S = __G.S; S.data.w.slice(0, 3).forEach((p) => __G.submit(p[0])); __G.submit(S.data.b[0]); }); await wait(700); await shot(4);
  await page.evaluate(() => { const S = __G.S; S.data.w.forEach((p) => __G.submit(p[0])); }); await wait(1600); await shot(5);
}
