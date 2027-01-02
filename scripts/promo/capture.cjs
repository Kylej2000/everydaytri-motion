/* eslint-disable no-undef, @typescript-eslint/no-require-imports -- plain Node: Playwright is installed for the machine, not for this project */
/**
 * Photographs the public pages of everydaytri.com for the promotional films and
 * saves them in public/product. Nothing is drawn or edited: what the films show
 * is what the site shows. Run it again when the site changes, then look at the
 * stills. It needs Playwright and network access to everydaytri.com.
 *
 *   node scripts/promo/capture.cjs                    takes every picture again
 *   node scripts/promo/capture.cjs calendar-laptop    saves only the one named
 */
const {chromium} = require('playwright');
const {execFileSync} = require('node:child_process');
const {mkdtempSync, writeFileSync} = require('node:fs');
const {tmpdir} = require('node:os');
const path = require('node:path');

const SITE = 'https://everydaytri.com';
const OUT = path.join(__dirname, '../../public/product');
const TMP = mkdtempSync(path.join(tmpdir(), 'product-'));
/** The picture of the member area that the site itself publishes */
const MEMBER_CALENDAR = '/__l5e/assets-v1/f0d1d0cd-d975-4172-8acd-1e59864faa13/member-calendar-preview.png';

const only = process.argv[2];
const keep = (file, name, crop) => (only && only !== name ? undefined : execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', file, ...(crop ? ['-vf', `crop=iw:min(ih-${crop[0]}\\,${crop[1]}):0:${crop[0]}`] : []), '-quality', '92', path.join(OUT, `${name}.webp`)]));

(async () => {
  const browser = await chromium.launch(process.env.HTTPS_PROXY ? {proxy: {server: process.env.HTTPS_PROXY}} : {});
  const visitor = async (options) => {
    const page = await (await browser.newContext({locale: 'en-GB', ...options})).newPage();
    await page.goto(SITE);
    await page.getByRole('button', {name: 'Reject all'}).click({timeout: 8000}).catch(() => undefined);
    return page;
  };
  /** Opens a page and scrolls through it once, so everything that loads on sight has loaded */
  const open = async (page, url) => {
    await page.goto(SITE + url);
    await page.waitForTimeout(3000);
    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < height; y += 600) {
      await page.evaluate((to) => scrollTo(0, to), y);
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(600);
  };
  const shoot = async (page, name, options = {}) => {
    const file = path.join(TMP, `${name}.png`);
    await page.screenshot({path: file, ...options});
    return file;
  };

  const phone = await visitor({viewport: {width: 393, height: 852}, deviceScaleFactor: 3, isMobile: true, hasTouch: true});
  await open(phone, '/');
  keep(await shoot(phone, 'home-phone', {fullPage: true}), 'home-phone', [0, 3600]);
  await open(phone, '/plans');
  keep(await shoot(phone, 'plans-phone', {fullPage: true}), 'plans-phone', [0, 6600]);
  await open(phone, '/how-it-works');
  // From "Set your race date" to the end of the sample training week
  const top = await phone.evaluate(() => [...document.querySelectorAll('h2, h3')].find((e) => e.textContent.trim() === 'Open My Training').getBoundingClientRect().top + scrollY - 60);
  keep(await shoot(phone, 'how-phone', {fullPage: true}), 'how-phone', [Math.round(top) * 3, 7600]);
  await phone.getByText('Introductory sustained efforts').last().click();
  await phone.waitForTimeout(1500);
  keep(await shoot(phone, 'workout-phone'), 'workout-phone');

  const close = await visitor({viewport: {width: 393, height: 852}, deviceScaleFactor: 4, isMobile: true, hasTouch: true});
  await open(close, '/how-it-works');
  for (const [name, title] of [['session-swim', 'Technique and 50 m control'], ['session-bike', 'Progressive aerobic ride'], ['session-run', 'Steady five-minute repeats']]) {
    const card = close.getByText(title).last().locator('xpath=ancestor::button[1]');
    const file = path.join(TMP, `${name}.png`);
    await card.screenshot({path: file});
    keep(file, name);
  }

  const laptop = await visitor({viewport: {width: 1280, height: 820}, deviceScaleFactor: 2});
  await open(laptop, '/');
  keep(await shoot(laptop, 'home-laptop'), 'home-laptop');
  // The sample training week, Monday to Sunday, in the shape of a laptop screen and sharp enough for a close-up
  const sharp = await visitor({viewport: {width: 1280, height: 820}, deviceScaleFactor: 3});
  await open(sharp, '/how-it-works');
  const week = await sharp.evaluate(() => [...document.querySelectorAll('h2, h3')].find((e) => e.textContent.trim() === 'See your training calendar').getBoundingClientRect().top + scrollY - 70);
  keep(await shoot(sharp, 'calendar-laptop', {fullPage: true, clip: {x: 0, y: week, width: 1280, height: 820}}), 'calendar-laptop');
  const member = path.join(TMP, 'member-calendar.png');
  writeFileSync(member, await (await laptop.request.get(SITE + MEMBER_CALENDAR)).body());
  keep(member, 'member-calendar');
  await browser.close();
})();
