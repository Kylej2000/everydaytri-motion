import {cross, along, unit, type V} from '../story/form/v';
import {egg, limb, strand, type Solid} from '../story/form/sculpt';

/** Her hair, in head space. `down` is which way is down, so loose hair hangs when she looks at a table. */
export type HairStyle = 'loose' | 'tail' | 'tucked';
const H = (x: number, y: number, z: number): V => [x / 1000, y / 1000, z / 1000];

/** Fine grooves that divide a mass of hair the way a brush does */
const comb = (lines: readonly (readonly V[])[], r = 0.0021): Solid[] => lines.flatMap((pts) => strand(pts, r, 0.003).map((s) => ({...s, carve: true, melt: 0.0035})));

/** A flat ribbon of hair through three points */
const ribbon = (a: V, b: V, c: V, r: readonly [number, number, number], melt = 0.014): Solid[] => [limb(a, b, r[0], r[1], melt), limb(b, c, r[1], r[2], melt)];

export type HairShape = {readonly solids: Solid[]; readonly cuts: {at: V; out: V}[]; /** Where the tail is held */ readonly band: V | null};
export const hairSolids = (style: HairStyle, down: V, swing: V = [0, 0, 0]): HairShape => {
  const S = (s: number, x: number, y: number, z: number) => H(x, y, z * s);
  // Parted on her left. The dome is fuller on her right.
  const dome = egg(H(-20, 49, 1), [[1, 0, 0], 0.1045], [[0, 1, 0], 0.0965], [[0, 0, 1], 0.0845], 0.02);
  const parting = comb([[H(82, 104, -24), H(58, 128, -23), H(18, 142, -20), H(-24, 141, -14)]], 0.0034);
  if (style === 'loose') {
    const wide = unit(cross([0, 0, 1], down));
    const fall = (s: 1 | -1): Solid[] => {
      const from = S(s, -14, 34, 70);
      const mid = along(from, [down, 0.05], [swing, 0.35]);
      const low = along(from, [down, 0.1], [swing, 0.8], [[0, 0, 1], -0.006 * s]);
      return [
        egg(mid, [down, 0.083], [wide, 0.056], [[0, 0, 1], 0.0225], 0.03),
        // Ends of different lengths, turned in a little
        ...[[-34, 0.05, 15], [-12, 0.062, 17], [12, 0.052, 17], [32, 0.06, 14]].map(([x, l, r], i) => limb(along(low, [wide, x! / 1000], [down, -0.025]), along(low, [wide, x! / 1150], [down, l!], [[0, 0, 1], s * (i % 2 ? 0.006 : -0.004)], [swing, 0.3]), r! / 1000, 0.0055, 0.016)),
      ];
    };
    const nape = along(H(-62, 30, 0), [down, 0.05], [swing, 0.4]);
    const foot = along(H(-58, 30, 0), [down, 0.106], [swing, 0.85]);
    // The window her face looks out of
    const window: Solid[] = [
      {...egg(H(86, 20, -3), [[1, 0, 0], 0.066], [[0, 1, 0], 0.078], [[0, 0, 1], 0.063], 0.012), carve: true},
      {...egg(H(74, -62, 0), [[1, 0, 0], 0.07], [[0, 1, 0], 0.08], [[0, 0, 1], 0.0575], 0.012), carve: true},
    ];
    return {
      solids: [
        dome, ...fall(1), ...fall(-1),
        egg(nape, [down, 0.088], [unit(cross(down, [0, 0, 1])), 0.05], [[0, 0, 1], 0.072], 0.035), ...[-52, -27, 0, 27, 52].map((z, i) => limb(along(foot, [[0, 0, 1], z / 1000], [down, -0.03], [[1, 0, 0], -0.014 + Math.abs(z) / 4000]), along(foot, [[0, 0, 1], z / 1100], [down, 0.04 + (i % 2) * 0.012], [[1, 0, 0], -0.006], [swing, 0.3]), 0.021, 0.006, 0.018)),
        ...window, ...parting,
        // The heavy side sweeps across her forehead and back over her cheekbone
        limb(H(44, 110, 4), H(38, 78, 58), 0.02, 0.02, 0.02), ...ribbon(H(74, 104, -14), H(75, 84, 30), H(52, 42, 67), [0.011, 0.0145, 0.014]), ...ribbon(H(52, 42, 68), along(H(48, 8, 76), [swing, 0.4]), along(H(34, -44, 74), [swing, 0.9]), [0.013, 0.012, 0.007]),
        // Her left is tucked back towards the ear
        ...ribbon(H(70, 104, -26), H(66, 78, -52), H(26, 36, -79), [0.009, 0.0105, 0.012]),
      ],
      cuts: [],
      band: null,
    };
  }
  // Drawn back to one place, smooth over the head
  const line = {at: H(47, 62, 0), out: unit([0.9, -0.42, 0])};
  const knot = style === 'tucked' ? H(-108, 2, 0) : H(-110, 46, 0);
  const back = ([1, -1] as const).flatMap((s) => [[58, 92, 42], [40, 76, 66], [18, 112, 56], [-10, 84, 80], [-20, 126, 40]].map(([x, y, z]) => [S(s, x!, y!, z! + 4), S(s, (x! - 90) / 2, (y! + knot[1] * 1000) / 2 + 8, z! * 0.96 + 6), along(knot, [[0, 0, 1], s * 0.022], [[1, 0, 0], 0.01])]));
  const solids: Solid[] = [
    {...dome, cut: line},
    ...([1, -1] as const).flatMap((s) => [limb(S(s, 26, 52, 64), S(s, -40, 30, 64), 0.0165, 0.02, 0.022), limb(S(s, -40, 30, 62), along(knot, [[1, 0, 0], 0.02]), 0.022, 0.022, 0.03)]),
    egg(H(-62, 6, 0), [[1, 0, 0], 0.046], [[0, 1, 0], 0.05], [[0, 0, 1], 0.06], 0.03),
    ...comb(back), ...parting,
    ...ribbon(H(66, 106, -14), H(70, 88, 32), H(36, 62, 70), [0.009, 0.0115, 0.0125]), ...ribbon(H(62, 106, -26), H(58, 86, -50), H(24, 58, -74), [0.008, 0.01, 0.011]),
    // A few hairs that never stay put
    ...strand([H(66, 86, 48), H(72, 56, 66), along(H(62, 26, 73), [swing, 0.4]), along(H(56, -2, 71), [swing, 0.9])], [0.0032, 0.0036, 0.003, 0.001], 0.003),
    ...strand([H(56, 84, -56), H(58, 52, -71), along(H(50, 26, -75), [swing, 0.4])], [0.003, 0.003, 0.001], 0.003),
  ];
  if (style === 'tucked') {
    const c = along(knot, [[1, 0, 0], -0.014]);
    solids.push(egg(c, [[1, 0, 0], 0.03], [[0, 1, 0], 0.033], [[0, 0, 1], 0.038], 0.008), ...comb([0, 1, 2].map((i) => Array.from({length: 9}, (_, k): V => { const a = k * 0.78 + i * 2.1; const r = 0.036 - k * 0.0032; return along(c, [[1, 0, 0], -0.029 + (k < 3 ? 0.014 - k * 0.006 : 0)], [[0, 1, 0], Math.cos(a) * r * 0.9], [[0, 0, 1], Math.sin(a) * r]); })), 0.0024));
    return {solids, cuts: [], band: null};
  }
  const root = along(knot, [[1, 0, 0], -0.02]);
  const arc = along(root, [[1, 0, 0], -0.036], [[0, 1, 0], 0.006], [swing, 0.25]);
  const mid = along(arc, [down, 0.06], [[1, 0, 0], -0.008], [swing, 0.6]);
  const low = along(mid, [down, 0.062], [[1, 0, 0], 0.006], [swing, 0.9]);
  const tip = along(low, [down, 0.05], [[1, 0, 0], 0.018], [swing, 1.1]);
  const flat = {flat: {dir: [0, 0, 1] as V, by: 1.25}};
  solids.push(limb(along(knot, [[1, 0, 0], 0.01]), root, 0.02, 0.0135, 0.01), limb(root, arc, 0.0135, 0.021, 0.012, flat), limb(arc, mid, 0.021, 0.0245, 0.014, flat), limb(mid, low, 0.0245, 0.019, 0.014, flat), limb(low, tip, 0.019, 0.003, 0.014, flat));
  solids.push(...comb(([1, -1, 0.1] as const).map((s) => [along(root, [[0, 0, 1], s * 0.014]), along(arc, [[0, 0, 1], s * 0.022], [[1, 0, 0], -0.014]), along(mid, [[0, 0, 1], s * 0.026], [[1, 0, 0], -0.014]), along(low, [[0, 0, 1], s * 0.02], [[1, 0, 0], -0.012]), tip])));
  return {solids, cuts: [], band: knot};
};

/** A scrunchie round the tail */
export const scrunchie = (at: V): Solid[] => Array.from({length: 11}, (_, i) => {
  const a = (i / 11) * Math.PI * 2;
  const r = 0.0185 + (i % 2) * 0.0025;
  const c = along(at, [[1, 0, 0], -0.02], [[0, 1, 0], Math.cos(a) * r], [[0, 0, 1], Math.sin(a) * r]);
  return limb(c, along(c, [[0, 1, 0], Math.cos(a) * 0.004], [[0, 0, 1], Math.sin(a) * 0.004]), 0.0088, 0.0088, 0.006);
});
