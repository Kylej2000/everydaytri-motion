import {Mesh, PlaneGeometry, ShaderMaterial, type Texture} from 'three';
import {NOISE} from './glsl';
import {AIR, ink, world} from './paint';

export type Water = {
  readonly deep: string;
  readonly shallow: string;
  /** What the surface mirrors: low down near the horizon, and overhead */
  readonly far: string;
  readonly above: string;
  readonly glint: string;
  /** Size of the ripples in metres, and how steep they are */
  readonly ripple: number;
  readonly chop: number;
  /** How much shows through from below, 0-1 */
  readonly clear?: number;
  readonly flow?: number;
};

/** Still water with a painter's ripples: a pool, a lake or the sea. Lies at y = 0. */
export const makeWater = (w: number, d: number, p: Water): Mesh => {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      ...world,
      uShadow: {value: null as Texture | null},
      uDeep: {value: ink(p.deep)}, uShallow: {value: ink(p.shallow)}, uFar: {value: ink(p.far)}, uAbove: {value: ink(p.above)}, uGlint: {value: ink(p.glint)},
      uRipple: {value: p.ripple}, uChop: {value: p.chop}, uClear: {value: p.clear ?? 0}, uFlow: {value: p.flow ?? 0.25},
    },
    vertexShader: `varying vec3 vP; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
precision highp float; varying vec3 vP;
uniform vec3 uDeep, uShallow, uFar, uAbove, uGlint; uniform float uRipple, uChop, uClear, uFlow;
${NOISE}
${AIR}
float lift(vec2 p){ return vnoise(vec3(p, uTime * uFlow * 2.)) * .6 + vnoise(vec3(p * 2.3 + 4., uTime * uFlow * 3.1)) * .28 + vnoise(vec3(p * 5.1 + 9., uTime * uFlow * 4.)) * .12; }
void main(){
  vec3 V = uEye - vP; float l = length(V); V /= l;
  vec2 p = vP.xz / uRipple; float e = .14; float calm = 1. / (1. + l * .02 / uRipple);
  float h = lift(p); vec2 g = vec2(lift(p + vec2(e, 0.)) - h, lift(p + vec2(0., e)) - h) / e;
  vec3 N = normalize(vec3(-g.x * uChop * calm, 1., -g.y * uChop * calm));
  float speck = hash12(floor(gl_FragCoord.xy / 1.35) + uTick * 17.) - .5;
  float fres = .05 + .95 * pow(1. - max(dot(N, V), 0.), 4.);
  vec3 R = reflect(-V, N);
  vec3 sky = mix(uFar, uAbove, smoothstep(0., .75, R.y + speck * .08));
  vec3 body = mix(uDeep, uShallow, smoothstep(.35, .68, h + speck * .12));
  vec3 c = mix(body, sky, clamp(fres + speck * .06, 0., 1.));
  float s = max(dot(R, uSun), 0.);
  c += uGlint * (smoothstep(.965, .995, s + speck * .01) * .9 + pow(s, 14.) * .32);
  gl_FragColor = vec4(breathe(c, vP), mix(1., clamp(fres * 1.1 + .28 + smoothstep(.5, .75, h) * .15, 0., 1.), uClear));
}`,
  });
  const m = new Mesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2), material);
  m.renderOrder = 5;
  return m;
};
