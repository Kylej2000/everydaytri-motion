import {BackSide, Mesh, ShaderMaterial, SphereGeometry} from 'three';
import {NOISE} from './glsl';
import {AIR, ink, world} from './paint';

export type Sky = {
  /** Colours from the horizon up */
  readonly low: string;
  readonly mid: string;
  readonly high: string;
  readonly glow: string;
  /** Radius of the sun's disc in degrees. 0 hides it. */
  readonly disc?: number;
  readonly discColor?: string;
  /** Bands of cloud: 0 is clear */
  readonly cloud?: number;
  readonly cloudLit?: string;
  readonly cloudShade?: string;
  /** How wide the glow spreads, 1 is normal */
  readonly spread?: number;
  readonly drift?: number;
};

/** A painted sky: three colours of air, the sun's glow, and long brushed bands of cloud lit from below */
export const makeSky = (s: Sky) => {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      ...world,
      uLow: {value: ink(s.low)}, uMid: {value: ink(s.mid)}, uHigh: {value: ink(s.high)}, uGlowC: {value: ink(s.glow)},
      uDisc: {value: s.disc ?? 0}, uDiscC: {value: ink(s.discColor ?? '#FFF3DC')},
      uCloud: {value: s.cloud ?? 0}, uLit: {value: ink(s.cloudLit ?? s.glow)}, uShadeC: {value: ink(s.cloudShade ?? s.mid)},
      uSpread: {value: s.spread ?? 1}, uDrift: {value: s.drift ?? 0.004},
    },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
precision highp float; varying vec3 vD;
uniform vec3 uLow, uMid, uHigh, uGlowC, uDiscC, uLit, uShadeC; uniform float uDisc, uCloud, uSpread, uDrift;
${NOISE}
${AIR}
void main(){
  vec3 d = normalize(vD); float h = max(d.y, 0.);
  float speck = hash12(floor(gl_FragCoord.xy / 1.35) + uTick * 17.) - .5;
  vec2 r2 = normalize(d.xz + 1e-5);
  float w = (fbm3(vec3(r2 * 4., h * 9.)) - .5) * .09;
  float k = h + w * smoothstep(0., .2, h) + speck * .03;
  vec3 c = mix(uLow, uMid, smoothstep(0., .22, k)); c = mix(c, uHigh, smoothstep(.16, .78, k));
  float a = acos(clamp(dot(d, uSun), -1., 1.)) * 57.2958;
  float g = exp(-a / (13. * uSpread)) * .9 + exp(-a / (42. * uSpread)) * .38;
  c = mix(c, uGlowC, clamp(g + speck * .05, 0., 1.));
  if (uCloud > 0.) {
    vec3 p = vec3(r2 * 2.2 + uTime * uDrift, pow(h, .75) * 11.);
    float n = fbm3(p * vec3(1., 1., 1.9) + 3.) * .68 + fbm3(p * vec3(3.2, 3.2, 7.) + 21.) * .32;
    float band = smoothstep(.5 - uCloud * .12, .68, n + speck * .06) * smoothstep(.01, .09, h) * (1. - smoothstep(.55, .95, h));
    float edge = smoothstep(.72, .5, n);
    vec3 cc = mix(uShadeC, uLit, clamp(edge * .6 + g * .9 + speck * .1, 0., 1.));
    c = mix(c, cc, band * .85);
  }
  if (uDisc > 0.) { float r = a + speck * .25; c = mix(c, uDiscC, 1. - smoothstep(uDisc - .12, uDisc + .12, r)); }
  gl_FragColor = vec4(c, 1.);
}`,
  });
  const mesh = new Mesh(new SphereGeometry(1, 48, 32), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
};
