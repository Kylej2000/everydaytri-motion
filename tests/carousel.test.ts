import {existsSync, readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {safe, video} from '../src/brand/tokens';
import {CAROUSELS} from '../src/carousel/carousels';
import {FORMAT_NAMES, FORMATS} from '../src/carousel/format';
import {headSize} from '../src/carousel/Frame';
import {slideSchema} from '../src/carousel/schema';

const root = path.resolve(import.meta.dirname, '..');
const workflow = readFileSync(path.join(root, '.github/workflows/carousel.yml'), 'utf8');

describe('carousel shapes', () => {
  it('are the sizes Instagram and TikTok ask for', () => {
    expect([FORMATS.feed.width, FORMATS.feed.height]).toEqual([1080, 1350]);
    expect([FORMATS.story.width, FORMATS.story.height]).toEqual([1080, 1920]);
  });

  it('keep words out from under TikTok’s buttons', () => {
    const f = FORMATS.story;
    expect(f.top).toBeGreaterThanOrEqual(safe.top);
    expect(f.foot + 24).toBeLessThanOrEqual(video.height - safe.bottom);
    expect(f.rail).toBeLessThanOrEqual(video.width - safe.right);
  });
});

describe.each(Object.entries(CAROUSELS))('carousel %s', (name, {slides}) => {
  it('has a file of the same name and can be made from a phone', () => {
    expect(existsSync(path.join(root, 'carousels', `${name}.json`))).toBe(true);
    expect(/options:\n((?:\s+- \w+\n)+)/.exec(workflow)![1]).toContain(`- ${name}\n`);
  });

  it('has headlines that stay large in both shapes', () => {
    for (const format of FORMAT_NAMES) {
      const f = FORMATS[format];
      for (const s of slides) {
        const blocks = s.layout === 'claims' ? s.claims : [(f.tall && s.linesTall) || s.lines];
        for (const b of blocks) expect(headSize(b, 110, f.right - f.left), b.join(' ')).toBeGreaterThanOrEqual(80);
      }
    }
  });

  it('shows only real pictures of the product', () => {
    for (const s of slides) {
      if (s.layout !== 'product') continue;
      for (const p of [s.laptop.picture, s.phone.picture]) expect(existsSync(path.join(root, 'public/product', `${p}.webp`)), p).toBe(true);
    }
  });
});

describe('carousel files', () => {
  it('are all registered', () => {
    expect(readdirSync(path.join(root, 'carousels')).map((f) => f.replace('.json', '')).sort()).toEqual(Object.keys(CAROUSELS).sort());
  });

  it('refuse a layout that does not exist and two accents in a line', () => {
    expect(slideSchema.safeParse({layout: 'poster', lines: ['Hello']}).success).toBe(false);
    expect(slideSchema.safeParse({layout: 'athletes', lines: ['*One *two'], lead: 'Hello.'}).success).toBe(false);
  });

  it('do not re-render the videos', () => {
    const render = readFileSync(path.join(root, '.github/workflows/render.yml'), 'utf8');
    expect(render).toContain("- '!src/carousel/**'");
    expect(render).toContain("- '!scripts/carousel.ts'");
  });
});
