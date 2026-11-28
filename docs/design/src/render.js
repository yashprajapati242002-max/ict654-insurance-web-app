// Render the design sources (SVG and HTML wireframes) to PNG in docs/design/.
// Run from the repo root: node docs/design/src/render.js   (needs Playwright + Chromium)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

(async () => {
  const src = __dirname;
  const out = path.resolve(src, '..');
  const only = process.argv.slice(2);
  const files = fs.readdirSync(src).filter((f) => /\.(svg|html)$/.test(f) && (!only.length || only.some((o) => f.includes(o))));
  const browser = await chromium.launch();
  for (const f of files) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    await page.goto('file://' + path.join(src, f));
    const el = f.endsWith('.svg') ? await page.$('svg') : await page.$('#frame');
    const png = path.join(out, f.replace(/\.(svg|html)$/, '.png'));
    await el.screenshot({ path: png });
    console.log('wrote', path.relative(process.cwd(), png));
    await page.close();
  }
  await browser.close();
})();
