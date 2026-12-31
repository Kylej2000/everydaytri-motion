/** Width of each Sora 800 capital in thousandths of the font size, read from the font file. */
const ADVANCE: Record<string, number> = {
  A: 790, B: 696, C: 802, D: 778, E: 592, F: 560, G: 833, H: 798, I: 338, J: 644, K: 777, L: 562, M: 988, N: 885, O: 864, P: 676, Q: 864, R: 740, S: 659, T: 626, U: 771, V: 750, W: 1080, X: 730, Y: 658, Z: 645,
  0: 769, 1: 430, 2: 636, 3: 638, 4: 682, 5: 651, 6: 696, 7: 618, 8: 677, 9: 696, ' ': 204, '.': 276, ',': 276, '!': 324, '?': 566, "'": 270, '&': 745, ':': 276, '-': 510, '–': 530, '×': 598, '/': 428,
};
const TRACKING = -55;

/** Width of a headline line as a multiple of its font size. */
export const headlineEm = (line: string) => [...line.replace('*', '').toUpperCase()].reduce((sum, ch) => sum + (ADVANCE[ch] ?? 800) + TRACKING, 0) / 1000;

/** The size asked for, or the largest one at which every line fits. Headlines are never clipped. */
export const fitHeadline = (lines: readonly string[], size: number, width: number) => Math.min(size, Math.floor(width / Math.max(...lines.map(headlineEm), 0.01)));
