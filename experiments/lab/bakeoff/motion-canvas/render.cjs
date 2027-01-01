// Motion Canvas has no command-line render, so this opens its editor in a headless browser and presses RENDER.
const {chromium} = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1600, height: 1000}});
  page.on('pageerror', (e) => console.log('page error', e.message));
  page.on('console', (m) => m.type() === 'error' && console.log('console', m.text()));
  await page.goto(process.argv[2] ?? 'http://localhost:9000/');
  const button = page.locator('#render');
  await button.waitFor({timeout: 20000});
  const started = Date.now();
  await button.click();
  await page.waitForTimeout(1500);
  for (let i = 0; i < 100; i++) {
    if (((await button.textContent()) ?? '').trim().toUpperCase().startsWith('RENDER')) break;
    await page.waitForTimeout(500);
  }
  console.log(`rendered in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  await page.screenshot({path: process.argv[3] ?? 'editor.png'});
  await browser.close();
})();
