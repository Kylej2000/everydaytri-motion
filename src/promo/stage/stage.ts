import {
  Color, DepthTexture, DirectionalLight, HalfFloatType, HemisphereLight, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, NoToneMapping, OrthographicCamera, VSMShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Scene, ShaderMaterial,
  ShadowMaterial, SpotLight, UnsignedIntType, Vector2, Vector4, WebGLRenderTarget, WebGLRenderer, type Object3D,
} from 'three';
import {color} from '../../brand/tokens';
import type {V} from '../../story/form/v';
import {pixel} from './materials';

/** The camera: metres and degrees. `lift` moves the picture up by a share of its height, to make room for words. */
export type Eye = {
  readonly at: V;
  readonly to: V;
  readonly fov: number;
  /** Distance that is sharp, in metres, and how fast the rest softens */
  readonly focus?: number;
  readonly aperture?: number;
  readonly roll?: number;
  readonly lift?: number;
};
export type Finish = {
  /** Strength of the brand's teal light from above and coral light from below, as in <Backdrop> */
  readonly teal?: number;
  readonly coral?: number;
  readonly vignette?: number;
  /** Quiets the top of the picture behind a headline, 0-1 */
  readonly top?: number;
  readonly exposure?: number;
};
export type Shot = {
  readonly scene: Scene;
  /** Moves everything to a time in seconds since the shot began */
  readonly at: (seconds: number) => {readonly eye: Eye; readonly finish?: Finish};
};

/** Lets something throw and catch shadows */
export const casting = <T extends Object3D>(o: T): T => {
  o.traverse((c) => {
    c.castShadow = true;
    c.receiveShadow = true;
  });
  return o;
};

export type Studio = {
  readonly scene: Scene;
  readonly key: SpotLight;
  readonly lamp: PointLight;
  readonly rims: readonly [DirectionalLight, DirectionalLight];
  readonly sky: HemisphereLight;
};
/** A dark studio: one soft key with real shadows, a teal edge and a coral edge, and a floor that only shows shadows */
export const studio = (o: {readonly key?: V; readonly at?: V; readonly power?: number; readonly spread?: number; readonly floor?: boolean; readonly sky?: number; readonly rim?: number} = {}): Studio => {
  const scene = new Scene();
  const key = new SpotLight('#FFF1E6', o.power ?? 90, 0, ((o.spread ?? 30) * Math.PI) / 180, 0.7, 2);
  key.position.set(...(o.key ?? [-1.6, 4.2, 2.6]));
  key.target.position.set(...(o.at ?? [0, 0.7, 0]));
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  key.shadow.blurSamples = 12;
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.01;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 14;
  const teal = new DirectionalLight(color.teal, 1.9 * (o.rim ?? 1));
  teal.position.set(3, 3, -3);
  const coral = new DirectionalLight(color.coral, 1.5 * (o.rim ?? 1));
  coral.position.set(-3.4, 0.8, -2.4);
  const sky = new HemisphereLight('#BFD9DE', '#4A3A36', o.sky ?? 0.85);
  const lamp = new PointLight('#FFC9A3', 0, 4, 2);
  scene.add(key, key.target, teal, coral, sky, lamp);
  if (o.floor ?? true) {
    const floor = new Mesh(new PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new ShadowMaterial({opacity: 0.42, color: '#050A0E'}));
    floor.receiveShadow = true;
    scene.add(floor);
  }
  return {scene, key, lamp, rims: [teal, coral], sky};
};

const build = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  const gl = new WebGLRenderer({canvas, antialias: false, alpha: false, preserveDrawingBuffer: true});
  gl.setPixelRatio(1);
  gl.setSize(width, height, false);
  gl.outputColorSpace = LinearSRGBColorSpace;
  gl.toneMapping = NoToneMapping;
  gl.autoClear = false;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = VSMShadowMap;
  const plate = new WebGLRenderTarget(width, height, {samples: 4, type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter});
  plate.depthTexture = new DepthTexture(width, height, UnsignedIntType);
  const flat = (fragmentShader: string, uniforms: ShaderMaterial['uniforms']) => {
    const scene = new Scene();
    const material = new ShaderMaterial({depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader});
    const m = new Mesh(new PlaneGeometry(2, 2), material);
    m.frustumCulled = false;
    scene.add(m);
    return {scene, u: material.uniforms};
  };
  // The brand background, the same light and weave as <Backdrop>, in the same place for every shot
  const back = flat(
    /* glsl */ `precision highp float; varying vec2 vUv; uniform vec4 uSet; uniform vec3 uBase;
vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
float ramp(float d, float a0, float a1, float a2, float a3, float s1, float s2, float s3){ return d < s1 ? mix(a0, a1, d / s1) : d < s2 ? mix(a1, a2, (d - s1) / (s2 - s1)) : d < s3 ? mix(a2, a3, (d - s2) / (s3 - s2)) : mix(a3, 0., clamp((d - s3) / (1. - s3), 0., 1.)); }
void main(){
  vec2 p = vec2(vUv.x * 1080., (1. - vUv.y) * 1920.); vec3 c = uBase;
  float t = length((p - vec2(540. + uSet.z, 20.)) / vec2(660., 730.));
  c = mix(c, mix(vec3(.149, .439, .471), vec3(.13, .25, .29), clamp(t, 0., 1.)), clamp(ramp(t, 1., .86, .55, .24, .3, .58, .82) * .92 * uSet.x, 0., 1.));
  float b = length((p - vec2(540. - uSet.z, 1930.)) / vec2(920., 430.));
  c = mix(c, mix(vec3(.659, .322, .216), vec3(.46, .25, .21), clamp(b, 0., 1.)), clamp(ramp(b, .95, .7, .36, .1, .32, .66, .9) * .8 * uSet.y, 0., 1.));
  if (mod(p.y, 4.) < 1.) c = mix(c, vec3(.95, .96, .973), .05);
  gl_FragColor = vec4(lin(c), 1.);
}`,
    {uSet: {value: new Vector4(1, 1, 0, 0)}, uBase: {value: new Color().setRGB(0x1e / 255, 0x28 / 255, 0x30 / 255)}},
  );
  const print = flat(
    /* glsl */ `precision highp float; varying vec2 vUv;
uniform sampler2D tPlate, tDepth; uniform vec2 uSize, uRange, uFocus; uniform vec4 uEnds; uniform float uSeed;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float away(vec2 uv){ float z = texture2D(tDepth, uv).r * 2. - 1.; return 2. * uRange.x * uRange.y / (uRange.y + uRange.x - z * (uRange.y - uRange.x)); }
float blur(float d){ return clamp(abs(1. / uFocus.x - 1. / d) * uFocus.y, 0., 30.) * uSize.x / 1080.; }
vec3 enc(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main(){
  float s = uSize.x / 1080.; vec3 c = textureLod(tPlate, vUv, 0.).rgb;
  if (uFocus.y > 0.) {
    float here = away(vUv), own = blur(here), wide = own;
    for (int i = 0; i < 6; i++) { vec2 o = vec2(cos(float(i) * 1.047 + .6), sin(float(i) * 1.047 + .6)) * 13. * s / uSize; float d = away(vUv + o); if (d < here * .95) wide = max(wide, blur(d) * .8); }
    if (wide > .7) {
      float lod = max(log2(wide * .32), 0.); float turn = hash(gl_FragCoord.xy) * 6.28; vec3 sum = c; float n = 1.;
      for (int i = 0; i < 20; i++) {
        float fi = float(i); float r = sqrt((fi + .7) / 20.) * wide; float a = fi * 2.39996 + turn;
        vec2 p = vUv + vec2(cos(a), sin(a)) * r / uSize; float d = away(p); float reach = d < here * .97 ? blur(d) : own;
        float k = smoothstep(r - 2.5, r + 1.5, reach);
        sum += textureLod(tPlate, p, k > .9 ? lod : min(lod, 1.)).rgb * k; n += k;
      }
      c = sum / n;
    }
  }
  vec2 q = vUv - .5; c *= 1. - uEnds.x * smoothstep(.2, .8, dot(q, q) * 1.9);
  c *= 1. - uEnds.y * smoothstep(.56, .92, vUv.y) * .75;
  c = enc(c * uEnds.z);
  c += (hash(gl_FragCoord.xy + uSeed) - .5) * .014;
  gl_FragColor = vec4(c, 1.);
}`,
    {tPlate: {value: plate.texture}, tDepth: {value: plate.depthTexture}, uSize: {value: new Vector2(width, height)}, uRange: {value: new Vector2(0.03, 60)}, uFocus: {value: new Vector2()}, uEnds: {value: new Vector4()}, uSeed: {value: 0}},
  );
  return {canvas, gl, plate, back, print, flatEye: new OrthographicCamera(-1, 1, 1, -1, 0, 1), eye: new PerspectiveCamera(35, width / height, 0.03, 60)};
};
let press: ReturnType<typeof build> | null = null;

/** Draws one moment of a shot and returns the canvas it is on */
export const develop = (shot: Shot, seconds: number, film: number, width: number, height: number): HTMLCanvasElement => {
  const p = (press ??= build(width, height));
  pixel.value = width / 1080;
  const {eye, finish = {}} = shot.at(seconds);
  const {gl, eye: c} = p;
  c.fov = eye.fov;
  c.position.set(...eye.at);
  c.up.set(0, 1, 0);
  c.lookAt(...eye.to);
  if (eye.roll) c.rotateZ((eye.roll * Math.PI) / 180);
  c.setViewOffset(width, height, 0, (eye.lift ?? 0) * height, width, height);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  gl.setRenderTarget(p.plate);
  gl.clear();
  (p.back.u.uSet!.value as Vector4).set(finish.teal ?? 1, finish.coral ?? 1, 26 * Math.sin(film * 0.42), 0);
  gl.render(p.back.scene, p.flatEye);
  gl.render(shot.scene, c);
  (p.print.u.uFocus!.value as Vector2).set(eye.focus ?? 1, eye.focus ? (eye.aperture ?? 0) : 0);
  (p.print.u.uEnds!.value as Vector4).set(finish.vignette ?? 0.3, finish.top ?? 0, finish.exposure ?? 1, 0);
  p.print.u.uSeed!.value = (film * 30) % 61;
  gl.setRenderTarget(null);
  gl.render(p.print.scene, p.flatEye);
  return p.canvas;
};
