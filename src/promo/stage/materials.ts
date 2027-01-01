import {Color, DoubleSide, FrontSide, MeshPhysicalMaterial, MeshStandardMaterial, ShaderMaterial, Vector2, Vector4, type Material, type Mesh, type Object3D, type Texture} from 'three';
import {color} from '../../brand/tokens';

/** Real things: matt, a little soft, lit by the room. Every colour is a brand token or a mix of them. */
export type Matter = {readonly color: string; readonly rough?: number; readonly metal?: number; readonly glow?: number; readonly glowColor?: string; readonly map?: Texture; readonly opacity?: number; readonly both?: boolean; readonly coat?: number};
export const matter = (m: Matter): MeshStandardMaterial => {
  const shared = {color: new Color(m.color), roughness: m.rough ?? 0.72, metalness: m.metal ?? 0, side: m.both ? DoubleSide : FrontSide, ...(m.map ? {map: m.map} : {}), ...(m.glow ? {emissive: new Color(m.glowColor ?? m.color), emissiveIntensity: m.glow, ...(m.map ? {emissiveMap: m.map} : {})} : {}), ...(m.opacity === undefined ? {} : {transparent: true, opacity: m.opacity})};
  return m.coat ? new MeshPhysicalMaterial({...shared, clearcoat: m.coat, clearcoatRoughness: 0.25}) : new MeshStandardMaterial(shared);
};

/** The kit and furniture of the promotional world */
export const stuff = {
  coral: () => matter({color: color.coral, rough: 0.6}),
  coralDeep: () => matter({color: '#C94E27', rough: 0.7}),
  teal: () => matter({color: color.teal, rough: 0.6}),
  tealDeep: () => matter({color: color.tealDeep, rough: 0.66}),
  chalk: () => matter({color: '#E6EAEE', rough: 0.68}),
  mist: () => matter({color: color.mist, rough: 0.7}),
  slate: () => matter({color: color.slate, rough: 0.7}),
  panel: () => matter({color: color.panel, rough: 0.7}),
  line: () => matter({color: color.line, rough: 0.66}),
  dark: () => matter({color: '#141B21', rough: 0.55}),
  metal: () => matter({color: '#8B979D', rough: 0.36, metal: 0.75}),
  graphite: () => matter({color: '#3A454D', rough: 0.34, metal: 0.55, coat: 0.3}),
} as const;

/** Gives something built for another series the surfaces of this one: each old colour is matched to the nearest role */
export const rebuild = (o: Object3D, pick: (hex: string) => Material): Object3D => {
  const made = new Map<string, Material>();
  o.traverse((c) => {
    const mesh = c as Mesh;
    if (!mesh.isMesh) return;
    const old = mesh.material as ShaderMaterial;
    const raw = old.uniforms?.uColor?.value as Color | undefined;
    const hex = raw ? `#${[raw.r, raw.g, raw.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase() : '#888888';
    if (!made.has(hex)) made.set(hex, pick(hex));
    mesh.material = made.get(hex)!;
  });
  return o;
};

export type WireLook = {
  /** The body behind the lines, and the lines */
  readonly body: string;
  readonly wire: string;
  /** Line width in pixels of a 1080-wide picture, and brightness */
  readonly width: number;
  readonly power: number;
  /** Bright edge */
  readonly rim: number;
  /** 1 is there. Below it the figure is drawn ring by ring from the bottom (world height in metres at `from` to `to`) */
  readonly drawn: number;
  readonly from: number;
  readonly to: number;
};
const WIRE: WireLook = {body: '#1B252D', wire: color.chalk, width: 1.25, power: 0.98, rim: 0.42, drawn: 1, from: 0, to: 1.9};

/** White lines on a dark body, lit by the same lamps as the room. Lines keep their width at any distance and thin out before they can shimmer. */
export const wireMaterial = (look?: Partial<WireLook>) => {
  let now: WireLook = {...WIRE, ...look};
  const u = {
    uWire: {value: new Color(now.wire)},
    uWireSet: {value: new Vector4(now.width, now.power, now.rim, 1)},
    uDrawn: {value: new Vector4(1, 0, 1.9, 0)},
    uPixel: pixel,
  };
  const material = new MeshStandardMaterial({color: new Color(now.body), roughness: 0.62, metalness: 0});
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aGrid; attribute float aOwn; varying vec2 vGrid; varying float vOwn; varying float vHigh;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrid = aGrid; vOwn = aOwn; vHigh = (modelMatrix * vec4(position, 1.)).y;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vGrid; varying float vOwn; varying float vHigh; uniform vec3 uWire; uniform vec4 uWireSet; uniform vec4 uDrawn; uniform float uPixel;
vec2 wireLine(vec2 g, float w){
  vec2 fw = max(fwidth(g), 1e-5); vec2 d = abs(fract(g - .5) - .5) / fw;
  vec2 l = 1. - smoothstep(vec2(w * .5 - .5), vec2(w * .5 + .6), d);
  return mix(l, vec2(clamp(w * fw, 0., 1.)) * .8, smoothstep(vec2(.22), vec2(.5), fw));
}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vOwn < 0.) discard;\nfloat shown = uDrawn.x >= 1. ? 1. : smoothstep(0., .05, mix(uDrawn.y - .06, uDrawn.z, uDrawn.x) - vHigh);\nif (shown <= 0.) discard;')
      .replace('#include <opaque_fragment>', `
vec2 wl = wireLine(vGrid, uWireSet.x * uPixel); float wire = max(wl.x, wl.y);
float facing = clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
float lit = dot(outgoingLight, vec3(.333)) / max(dot(diffuse, vec3(.333)), .001);
float bright = mix(.5, 1., smoothstep(.1, 1.6, lit)) * mix(1., .82, facing * facing);
outgoingLight = mix(outgoingLight, uWire * uWireSet.y * bright, wire * .92);
outgoingLight += uWire * pow(1. - facing, 4.) * uWireSet.z * .55;
if (uDrawn.x < 1.) outgoingLight += uWire * (1. - shown) * .7;
#include <opaque_fragment>`);
  };
  const plain = new MeshStandardMaterial({color: new Color(now.body), roughness: 0.62, metalness: 0});
  const set = (l: Partial<WireLook>) => {
    now = {...now, ...l};
    plain.color.set(now.body);
    plain.visible = now.drawn >= 1;
    u.uWire.value.set(now.wire);
    material.color.set(now.body);
    u.uWireSet.value.set(now.width, now.power, now.rim, 1);
    u.uDrawn.value.set(now.drawn, now.from, now.to, 0);
  };
  set({});
  return {material, plain, set};
};
/** Pixels of the picture being drawn for each pixel of a 1080-wide one */
export const pixel = {value: 1};

/** What a screen shows: a picture, which part of it, where it is being tapped, and how bright it is */
export type Showing = {
  /** Top of the view and height of the view, as shares of the picture's height. Width follows from the screen's shape. */
  readonly top?: number;
  /** 1 shows the full width of the picture; 1.4 is zoomed in, around `x` (0-1) */
  readonly zoom?: number;
  readonly x?: number;
  readonly dim?: number;
  /** Next picture slides or fades over this one, 0-1 */
  readonly next?: number;
  readonly nextTop?: number;
  readonly nextZoom?: number;
  readonly nextX?: number;
  /** A touch: x and y as shares of the screen, and how far its ring has spread, 0-1 */
  readonly tap?: readonly [x: number, y: number, t: number];
  readonly glare?: number;
};

/** A phone or laptop display. Colours leave it exactly as they are in the picture: no light falls on them. */
export const screenMaterial = (shape: number, corner: number) => {
  const u = {
    tA: {value: null as Texture | null}, tB: {value: null as Texture | null},
    uA: {value: new Vector4(0, 1, 0.5, 1)}, uB: {value: new Vector4(0, 1, 0.5, 1)},
    uSet: {value: new Vector4(0, 1, 0, 0)}, uTap: {value: new Vector4(0, 0, 0, 0)},
    uShape: {value: new Vector2(shape, corner)}, uCoral: {value: new Color(color.coral)}, uOff: {value: new Color('#0E1419')},
  };
  const material = new ShaderMaterial({
    uniforms: u,
    transparent: true,
    vertexShader: 'varying vec2 vUv; varying vec3 vV; varying vec3 vN; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.); vV = -p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }',
    fragmentShader: /* glsl */ `
precision highp float; varying vec2 vUv; varying vec3 vV; varying vec3 vN;
uniform sampler2D tA, tB; uniform vec4 uA, uB, uSet, uTap; uniform vec2 uShape; uniform vec3 uCoral, uOff;
vec3 page(sampler2D t, vec4 v, vec2 q){
  // v: top, zoom, x, picture height over width
  float w = 1. / v.y; float h = w * uShape.x / v.w;
  vec2 p = vec2(v.z - w * .5 * 1. + q.x * w, v.x + q.y * h);
  p.x = clamp(v.z, w * .5, 1. - w * .5) - w * .5 + q.x * w;
  return p.y > 1. || p.y < 0. ? uOff : texture2D(t, vec2(p.x, 1. - p.y)).rgb;
}
void main(){
  vec2 q = vec2(vUv.x, 1. - vUv.y);
  vec2 s = vec2(1., uShape.x); vec2 d = abs(q * s - s * .5) - s * .5 + uShape.y;
  float edge = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - uShape.y;
  float a = 1. - smoothstep(-fwidth(edge), 0., edge);
  if (a <= 0.) discard;
  vec3 c = page(tA, uA, q);
  if (uSet.x > 0.) c = mix(c, page(tB, uB, q), uSet.x);
  c *= uSet.y;
  if (uTap.z > 0. && uTap.z < 1.) {
    float r = length((q - uTap.xy) * s); float R = mix(.03, .13, uTap.z);
    float ring = smoothstep(R + .008, R, r) * (smoothstep(R - .022, R - .008, r) + .28) * (1. - uTap.z);
    c = mix(c, uCoral, clamp(ring, 0., 1.));
  }
  float f = 1. - clamp(dot(normalize(vN), normalize(vV)), 0., 1.);
  c += uSet.z * (smoothstep(.35, .0, abs(q.x + q.y * .55 - .35 - f)) * .05 + f * f * .12);
  gl_FragColor = vec4(c, a);
}`,
  });
  const tall = (t: Texture | null) => {
    const i = t?.image as {width: number; height: number} | undefined;
    return i ? i.height / i.width : 1;
  };
  return {
    material,
    show: (a: Texture | null, s: Showing = {}, b: Texture | null = null) => {
      u.tA.value = a;
      u.tB.value = b;
      u.uA.value.set(s.top ?? 0, s.zoom ?? 1, s.x ?? 0.5, tall(a));
      u.uB.value.set(s.nextTop ?? 0, s.nextZoom ?? 1, s.nextX ?? 0.5, tall(b));
      u.uSet.value.set(b ? (s.next ?? 0) : 0, s.dim ?? 1, s.glare ?? 1, 0);
      u.uTap.value.set(...(s.tap ?? [0, 0, 0]), 0);
    },
  };
};
