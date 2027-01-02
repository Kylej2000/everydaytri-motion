import {Color, DoubleSide, FrontSide, Matrix4, ShaderMaterial, Vector3, Vector4, type Texture} from 'three';
import type {V} from '../form/v';
import {NOISE} from './glsl';

/** A screen colour exactly as written: no conversion, so the palette on paper is the palette in the film */
export const ink = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return new Color().setRGB(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** The light of a scene. One sun with real shadows, soft light from above and below, air, and up to two lamps. */
export type Light = {
  /** Where the sun stands, as a direction from the ground */
  readonly sun: V;
  /** Where its light falls from, when a low sun in the sky should still reach across a room */
  readonly key?: V;
  readonly sunColor: string;
  readonly sunPower?: number;
  /** Light from above, and light bounced up from the ground */
  readonly sky: string;
  readonly ground: string;
  /** Air between us and far things: its colour, colour towards the sun, and distance in metres at which it takes over */
  readonly air: string;
  readonly airSun?: string;
  readonly haze: number;
  /** Mist lies lower than this height, in metres. Leave out for even air. */
  readonly mist?: number;
  /** Bright edge on things between us and the sun */
  readonly rim?: number;
  /** Half the width of the area with real shadows, in metres, and its centre */
  readonly shadow: {readonly at: V; readonly size: number} | null;
  readonly lamps?: readonly {readonly at: V; readonly color: string; readonly reach: number; readonly power: number}[];
};

/** Shared by every material, so changing the light changes the whole picture */
export const world = {
  uSun: {value: new Vector3(0, 1, 0)},
  uKey: {value: new Vector3(0, 1, 0)},
  uSunCol: {value: new Color()},
  uSky: {value: new Color()},
  uGround: {value: new Color()},
  uAir: {value: new Color()},
  uAirSun: {value: new Color()},
  uHaze: {value: new Vector4()},
  uRim: {value: 0},
  uEye: {value: new Vector3()},
  uTick: {value: 0},
  uTime: {value: 0},
  uShadow: {value: null as Texture | null},
  uShadowAt: {value: new Matrix4()},
  uShadowOn: {value: 0},
  uShadowTexel: {value: 0.002},
  uLampAt: {value: [new Vector4(0, 0, 0, 1), new Vector4(0, 0, 0, 1)]},
  uLampCol: {value: [new Color(0, 0, 0), new Color(0, 0, 0)]},
};

export type Paint = {
  readonly color: string;
  /** A second pigment, brushed in patches */
  readonly with?: string;
  /** Size of those patches in metres, for each direction */
  readonly patch?: V;
  readonly patchAmount?: number;
  /** How much the edge of a shadow breaks into grain: 0 is clean, 1 is chalk */
  readonly chalk?: number;
  /** A soft sheen from the sun and the sky, 0-1 */
  readonly gloss?: number;
  /** Lets light through from behind: leaves, curtains, thin cloth */
  readonly thin?: number;
  /** Gives off its own light, 0-1 */
  readonly glow?: number;
  readonly opacity?: number;
  readonly bothSides?: boolean;
  /** Sways in the wind: metres at one metre above its own base */
  readonly sway?: number;
  readonly map?: Texture;
  /** Ignore the air, for a sun, a lamp or a sign */
  readonly noAir?: boolean;
  /** How strongly the edge against the light catches the sun */
  readonly rim?: number;
  readonly fade?: 'none' | 'edges';
  /** Brush marks belong to the thing itself and travel with it, instead of to the place it stands in */
  readonly own?: boolean;
  /** A picture laid on from the front (+x), such as a face: how wide and tall it is in metres, and the [height, side] of its middle */
  readonly front?: {readonly map: Texture; readonly size: readonly [number, number]; readonly middle: readonly [y: number, z: number]};
};

const vertex = /* glsl */ `
varying vec3 vP; varying vec3 vN; varying vec3 vO; varying vec2 vUv2; varying vec3 vTint;
uniform float uTime; uniform float uSway;
#ifdef HAS_FRONT
varying vec3 vNO;
#endif
void main(){
  #ifdef HAS_FRONT
  vNO = normal;
  #endif
  vec4 p = vec4(position, 1.); vec3 n = normal;
  vTint = vec3(1.);
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vTint = instanceColor;
  #endif
  #ifdef USE_COLOR
    vTint *= color;
  #endif
  p = modelMatrix * p;
  if (uSway > 0.) { float h = max(position.y, 0.); p.x += uSway * h * h * (sin(uTime * 1.9 + p.x * 1.3 + p.z * .9) + .45 * sin(uTime * 3.7 + p.z * 2.3)); }
  vP = p.xyz; vO = position; vUv2 = uv;
  vN = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

/** Air and light, shared with the sky and water shaders */
export const AIR = /* glsl */ `
uniform vec3 uSun, uSunCol, uSky, uGround, uAir, uAirSun, uEye; uniform vec4 uHaze; uniform float uTick, uTime;
vec3 breathe(vec3 c, vec3 P){
  vec3 d = P - uEye; float l = length(d);
  float m = uHaze.y > 0. ? mix(1., exp(-max(P.y, 0.) / uHaze.y), .85) : 1.;
  float f = 1. - exp(-pow(l / uHaze.x, 1.25) * m);
  float s = pow(max(dot(d / max(l, .001), uSun), 0.), 5.);
  return mix(c, mix(uAir, uAirSun, s), clamp(f, 0., 1.));
}`;

const fragment = /* glsl */ `
precision highp float;
varying vec3 vP; varying vec3 vN; varying vec3 vO; varying vec2 vUv2; varying vec3 vTint;
uniform vec3 uColor, uWith, uPatch; uniform float uPatchAmt, uChalk, uGloss, uThin, uGlow, uOpacity, uRim, uRimOwn;
uniform vec3 uKey; uniform sampler2D uShadow; uniform mat4 uShadowAt; uniform float uShadowOn, uShadowTexel;
uniform vec4 uLampAt[2]; uniform vec3 uLampCol[2];
#ifdef HAS_MAP
uniform sampler2D uMap;
#endif
#ifdef HAS_FRONT
uniform sampler2D uFront; uniform vec4 uFrontAt; varying vec3 vNO;
#endif
${NOISE}
${AIR}
float shade(vec3 P, vec3 N, float speck){
  if (uShadowOn < .5) return 1.;
  vec4 s = uShadowAt * vec4(P + N * .012, 1.); vec3 c = s.xyz / s.w * .5 + .5;
  if (c.x < .003 || c.y < .003 || c.x > .997 || c.y > .997 || c.z > 1.) return 1.;
  float a = speck * 6.2832, sum = 0.; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a));
  for (int i = 0; i < 5; i++) {
    float fi = float(i); vec2 o = R * vec2(cos(fi * 2.4), sin(fi * 2.4)) * sqrt(fi + .3) * uShadowTexel;
    sum += step(c.z - .0005, texture2D(uShadow, c.xy + o).r);
  }
  return sum / 5.;
}
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(uEye - vP);
  #ifdef TWO_SIDES
  if (dot(N, V) < 0.) N = -N;
  #endif
  float speck = hash12(floor(gl_FragCoord.xy / 1.35) + uTick * 17.);
  #ifdef OWN
  vec3 q = vO / uPatch;
  #else
  vec3 q = vP / uPatch;
  #endif
  float patchy = vnoise(q) * .6 + vnoise(q * 2.7 + 9.) * .4;
  vec3 base = mix(uColor, uWith, smoothstep(.35, .68, patchy + (speck - .5) * .22) * uPatchAmt) * vTint;
  #ifdef HAS_MAP
  vec4 mapped = texture2D(uMap, vUv2); base *= mapped.rgb;
  #endif
  #ifdef HAS_FRONT
  vec2 fuv = vec2(.5 - (vO.z - uFrontAt.w) / uFrontAt.x, .5 + (vO.y - uFrontAt.z) / uFrontAt.y);
  if (vO.x > .02 && all(greaterThan(fuv, vec2(0.))) && all(lessThan(fuv, vec2(1.)))) { vec4 drawn = texture2D(uFront, fuv); base = mix(base, drawn.rgb / max(drawn.a, .004), drawn.a * smoothstep(-.02, .16, vNO.x)); }
  #endif
  float brush = vnoise(vP * 23.) - .5;
  float nl = dot(N, uKey);
  float open = shade(vP, N, speck);
  float e = .16 + uChalk * .2;
  float lit = smoothstep(-e * .4, e, nl + (speck - .5) * uChalk * .5 + brush * uChalk * .28);
  lit = clamp(lit * smoothstep(.12, .88, open + (speck - .5) * uChalk * .3), 0., 1.);
  lit *= .62 + .38 * clamp(nl, 0., 1.);
  float through = uThin * smoothstep(-.1, .9, max(dot(-V, uSun), 0.) * .6 + max(-nl, 0.) * .6) * mix(.35, 1., open);
  vec3 amb = mix(uGround, uSky, smoothstep(-.9, .9, N.y));
  // Forms turn away into slightly deeper tone, as a painter would model them
  amb *= mix(.74, 1.04, smoothstep(.0, .85, abs(dot(N, V))));
  vec3 light = amb + uSunCol * (lit + through);
  for (int i = 0; i < 2; i++) {
    vec3 L = uLampAt[i].xyz - vP; float d = length(L); float k = max(1. - d / uLampAt[i].w, 0.);
    light += uLampCol[i] * k * k * smoothstep(-.25, .8, dot(N, L / d) + (speck - .5) * uChalk * .35);
  }
  vec3 c = base * light;
  float fres = pow(1. - max(dot(N, V), 0.), 3.);
  float back = pow(max(dot(-V, uSun), 0.), 1.5);
  c += uSunCol * uRim * uRimOwn * smoothstep(.25, .75, fres + (speck - .5) * .2) * (.25 + back) * smoothstep(-.55, .35, nl) * mix(.3, 1., open);
  if (uGloss > 0.) {
    vec3 H = normalize(uKey + V);
    c += uGloss * (uSunCol * pow(max(dot(N, H), 0.), 60.) * open * 1.2 + uSky * fres * .7);
  }
  c = mix(c, base, uGlow);
  c *= 1. + brush * .07;
  #ifndef NO_AIR
  c = breathe(c, vP);
  #endif
  float alpha = uOpacity;
  #ifdef HAS_MAP
  alpha *= mapped.a;
  #endif
  #ifdef FADE_EDGES
  vec2 ed = abs(vUv2 - .5) * 2.; alpha *= (1. - smoothstep(.2, 1., length(ed)));
  #endif
  gl_FragColor = vec4(c, alpha);
}`;

/**
 * Printed gouache. Flat pigment, with light and shadow as separate tones, and an
 * edge between them that breaks into grain. Nothing looks like plastic.
 */
export const paint = (p: Paint) =>
  new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    defines: {...(p.map ? {HAS_MAP: 1} : {}), ...(p.bothSides ? {TWO_SIDES: 1} : {}), ...(p.noAir ? {NO_AIR: 1} : {}), ...(p.fade === 'edges' ? {FADE_EDGES: 1} : {}), ...(p.own ? {OWN: 1} : {}), ...(p.front ? {HAS_FRONT: 1} : {})},
    side: p.bothSides ? DoubleSide : FrontSide,
    transparent: (p.opacity ?? 1) < 1 || p.fade === 'edges' || !!p.map,
    depthWrite: (p.opacity ?? 1) >= 1 && p.fade !== 'edges',
    uniforms: {
      ...world,
      uColor: {value: ink(p.color)},
      uWith: {value: ink(p.with ?? p.color)},
      uPatch: {value: new Vector3(...(p.patch ?? [0.4, 0.4, 0.4]))},
      uPatchAmt: {value: p.patchAmount ?? (p.with ? 1 : 0)},
      uChalk: {value: p.chalk ?? 0.5},
      uGloss: {value: p.gloss ?? 0},
      uThin: {value: p.thin ?? 0},
      uGlow: {value: p.glow ?? 0},
      uOpacity: {value: p.opacity ?? 1},
      uRimOwn: {value: p.rim ?? 1},
      uSway: {value: p.sway ?? 0},
      uMap: {value: p.map ?? null},
      ...(p.front ? {uFront: {value: p.front.map}, uFrontAt: {value: new Vector4(...p.front.size, ...p.front.middle)}} : {}),
    },
  });

export const setLight = (l: Light) => {
  const k = l.sunPower ?? 1;
  world.uSun.value.set(...l.sun).normalize();
  world.uKey.value.set(...(l.key ?? l.sun)).normalize();
  world.uSunCol.value.copy(ink(l.sunColor)).multiplyScalar(k);
  world.uSky.value.copy(ink(l.sky));
  world.uGround.value.copy(ink(l.ground));
  world.uAir.value.copy(ink(l.air));
  world.uAirSun.value.copy(ink(l.airSun ?? l.air));
  world.uHaze.value.set(l.haze, l.mist ?? 0, 0, 0);
  world.uRim.value = l.rim ?? 0.6;
  [0, 1].forEach((i) => {
    const lamp = l.lamps?.[i];
    world.uLampAt.value[i]!.set(...(lamp?.at ?? [0, -99, 0]), lamp?.reach ?? 1);
    world.uLampCol.value[i]!.copy(ink(lamp?.color ?? '#000000')).multiplyScalar(lamp?.power ?? 0);
  });
};
