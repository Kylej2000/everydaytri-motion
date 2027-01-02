import {
  DepthTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, NoToneMapping, OrthographicCamera, PerspectiveCamera,
  PlaneGeometry, Scene, ShaderMaterial, UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, DoubleSide, type Object3D,
} from 'three';
import {add, mul, unit, type V} from '../form/v';
import {NOISE} from './glsl';
import {ink, setLight, world, type Light} from './paint';

/** Where the camera is and what it sees. Distances in metres, angles in degrees. */
export type Eye = {
  readonly at: V;
  readonly to: V;
  readonly fov: number;
  /** Distance that is sharp, in metres, and how quickly the rest softens. 0 keeps everything sharp. */
  readonly focus?: number;
  readonly aperture?: number;
  readonly roll?: number;
  /** Moves the picture up by a share of its height without tilting the camera, to make room for words */
  readonly lift?: number;
};

/** The finish of the print */
export type Finish = {
  /** Warm bleed around bright light, 0-1 */
  readonly halo?: number;
  readonly haloColor?: string;
  readonly vignette?: number;
  readonly grain?: number;
  /** Colour pushed into the darks and the lights */
  readonly darks?: string;
  readonly lights?: string;
  readonly contrast?: number;
  /** Darkens the top or bottom of the picture a little, where words sit: 0-1 */
  readonly top?: number;
  readonly bottom?: number;
  /** 1 is the picture, 0 is black */
  readonly exposure?: number;
};

export type Shot = {
  readonly scene: Scene;
  /** Moves everything to a time in seconds since the shot began, and says how it is seen and lit */
  readonly at: (seconds: number) => {readonly eye: Eye; readonly light: Light; readonly finish?: Finish};
};

/** Drawings move on twos and threes in hand-made film. Texture changes this many times a second. */
const TICKS = 10;
/** Things on this layer throw shadows */
const CASTS = 2;

/** Adds things to a scene that throw a shadow */
export const casting = <T extends Object3D>(o: T): T => {
  o.traverse((c) => c.layers.enable(CASTS));
  return o;
};

/** One printing press for each size of picture on the page */
const presses = new Map<string, ReturnType<typeof build>>();
const SHADOW = 2048;

const build = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  const gl = new WebGLRenderer({canvas, antialias: false, alpha: false, preserveDrawingBuffer: true});
  gl.setPixelRatio(1);
  gl.setSize(width, height, false);
  gl.outputColorSpace = LinearSRGBColorSpace;
  gl.toneMapping = NoToneMapping;
  gl.autoClear = false;
  const plate = new WebGLRenderTarget(width, height, {samples: 4, type: UnsignedByteType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter});
  plate.depthTexture = new DepthTexture(width, height, UnsignedIntType);
  const dark = new WebGLRenderTarget(SHADOW, SHADOW, {minFilter: NearestFilter, magFilter: NearestFilter});
  dark.depthTexture = new DepthTexture(SHADOW, SHADOW, FloatType);
  const print = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tPlate: {value: plate.texture}, tDepth: {value: plate.depthTexture}, uSize: {value: new Vector2(width, height)}, uRange: {value: new Vector2(0.05, 400)},
      uFocus: {value: new Vector2()}, uTick: world.uTick, uHalo: {value: 0}, uHaloC: {value: ink('#FFB48A')}, uVig: {value: 0.3}, uGrain: {value: 0.06},
      uDarks: {value: ink('#000000')}, uLights: {value: ink('#FFFFFF')}, uContrast: {value: 1}, uEnds: {value: new Vector4()},
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: /* glsl */ `
precision highp float; varying vec2 vUv;
uniform sampler2D tPlate, tDepth; uniform vec2 uSize, uRange, uFocus; uniform float uTick, uHalo, uVig, uGrain, uContrast; uniform vec3 uHaloC, uDarks, uLights; uniform vec4 uEnds;
${NOISE}
float away(vec2 uv){ float z = texture2D(tDepth, uv).r * 2. - 1.; return 2. * uRange.x * uRange.y / (uRange.y + uRange.x - z * (uRange.y - uRange.x)); }
float blur(float d){ return clamp(abs(1. / uFocus.x - 1. / d) * uFocus.y, 0., 26.) * uSize.x / 1080.; }
void main(){
  float s = uSize.x / 1080.;
  // A line drawn by hand is never quite still
  vec2 w = vec2(vnoise2(vUv * uSize / (38. * s) + uTick * 3.1), vnoise2(vUv * uSize / (38. * s) + 50. - uTick * 2.3)) - .5;
  vec2 uv = vUv + w * 1.7 * s / uSize;
  vec3 c = textureLod(tPlate, uv, 0.).rgb;
  if (uFocus.y > 0.) {
    float here = away(uv), own = blur(here), wide = own;
    // Something soft in front spreads over what is sharp behind it, never the other way round
    for (int i = 0; i < 4; i++) { vec2 o = vec2(cos(float(i) * 1.571 + .6), sin(float(i) * 1.571 + .6)) * 11. * s / uSize; float d = away(uv + o); if (d < here * .93) wide = max(wide, min(blur(d), 22. * s) * .75); }
    if (wide > .8) {
      float lod = max(log2(wide * .4), 0.); float turn = hash12(gl_FragCoord.xy) * 6.28; vec3 sum = c; float n = 1.;
      for (int i = 0; i < 12; i++) {
        float fi = float(i); float r = sqrt((fi + .7) / 12.) * wide; float a = fi * 2.39996 + turn;
        vec2 p = uv + vec2(cos(a), sin(a)) * r / uSize; float d = away(p); float reach = d < here * .97 ? blur(d) : max(own, .0);
        float k = smoothstep(r - 2.5, r + 1.5, reach);
        sum += textureLod(tPlate, p, k > .9 ? lod : min(lod, 1.)).rgb * k; n += k;
      }
      c = sum / n;
    }
  }
  if (uHalo > 0.) {
    vec3 b = vec3(0.);
    for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472 + .3; vec2 o = vec2(cos(a), sin(a)); b += max(textureLod(tPlate, uv + o * 30. * s / uSize, 5.).rgb - .58, 0.) + max(textureLod(tPlate, uv + o * 105. * s / uSize, 6.6).rgb - .5, 0.); }
    c += (1. - c) * clamp(b / 6. * uHaloC * uHalo * 1.5, 0., 1.);
  }
  float l = dot(c, vec3(.3, .59, .11));
  c = mix(c, c * uLights, l); c = c + uDarks * (1. - l) * (1. - l) * .5;
  c = (c - .46) * uContrast + .46;
  vec2 q = vUv - .5; c *= 1. - uVig * smoothstep(.18, .75, dot(q, q) * 1.9);
  c *= 1. - uEnds.x * smoothstep(.56, 1., vUv.y) * .8; c *= 1. - uEnds.y * smoothstep(.46, 0., vUv.y) * .8;
  float paper = vnoise2(gl_FragCoord.xy / s * vec2(.33, .4)) * .6 + hash12(floor(gl_FragCoord.xy / s)) * .4 - .5;
  float film = hash12(gl_FragCoord.xy / s + uTick * 71.3) + hash12(gl_FragCoord.xy / s * .7 - uTick * 37.1) - 1.;
  float room = .35 + 1.3 * sqrt(clamp(l, 0., 1.)) * (1. - l * .6);
  c += (paper * .5 + film * .8) * uGrain * room;
  gl_FragColor = vec4(c * uEnds.z, 1.);
}`,
  });
  const sheet = new Scene();
  const flat = new Mesh(new PlaneGeometry(2, 2), print);
  flat.frustumCulled = false;
  sheet.add(flat);
  return {
    canvas, gl, plate, dark, print, sheet,
    flatEye: new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    eye: new PerspectiveCamera(40, width / height, 0.05, 400),
    sun: new OrthographicCamera(-1, 1, 1, -1, 0.1, 120),
    solid: new MeshBasicMaterial({colorWrite: false, side: DoubleSide}),
  };
};

/** Draws one moment of a shot and returns the canvas it is on */
export const develop = (shot: Shot, seconds: number, width: number, height: number): HTMLCanvasElement => {
  const size = `${width}x${height}`;
  const p = presses.get(size) ?? build(width, height);
  presses.set(size, p);
  world.uTick.value = Math.floor(seconds * TICKS + 1e-4) % 997;
  world.uTime.value = seconds;
  const {eye, light, finish = {}} = shot.at(seconds);
  setLight(light);
  const {gl} = p;

  world.uShadowOn.value = light.shadow ? 1 : 0;
  if (light.shadow) {
    const {at, size} = light.shadow;
    const from = add(at, mul(unit(light.key ?? light.sun), 60));
    Object.assign(p.sun, {left: -size, right: size, top: size, bottom: -size});
    p.sun.position.set(...from);
    p.sun.up.set(0, Math.abs(unit(light.key ?? light.sun)[1]) > 0.98 ? 0 : 1, Math.abs(unit(light.key ?? light.sun)[1]) > 0.98 ? 1 : 0);
    p.sun.lookAt(...at);
    p.sun.updateProjectionMatrix();
    p.sun.updateMatrixWorld();
    p.sun.layers.set(CASTS);
    shot.scene.overrideMaterial = p.solid;
    gl.setRenderTarget(p.dark);
    gl.clear();
    gl.render(shot.scene, p.sun);
    shot.scene.overrideMaterial = null;
    world.uShadow.value = p.dark.depthTexture;
    world.uShadowAt.value = new Matrix4().multiplyMatrices(p.sun.projectionMatrix, p.sun.matrixWorldInverse);
    world.uShadowTexel.value = 1.6 / SHADOW;
  }

  const c = p.eye;
  c.fov = eye.fov;
  c.up.set(0, 1, 0);
  c.position.set(...eye.at);
  c.lookAt(...eye.to);
  if (eye.roll) c.rotateZ((eye.roll * Math.PI) / 180);
  c.setViewOffset(width, height, 0, (eye.lift ?? 0) * height, width, height);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  world.uEye.value = new Vector3(...eye.at);
  gl.setRenderTarget(p.plate);
  gl.setClearColor(ink(light.air), 1);
  gl.clear();
  gl.render(shot.scene, c);

  const u = p.print.uniforms;
  u.uFocus!.value.set(eye.focus ?? 1, eye.focus ? (eye.aperture ?? 0) : 0);
  u.uHalo!.value = finish.halo ?? 0.35;
  u.uHaloC!.value = ink(finish.haloColor ?? '#FFB48A');
  u.uVig!.value = finish.vignette ?? 0.26;
  u.uGrain!.value = finish.grain ?? 0.07;
  u.uDarks!.value = ink(finish.darks ?? '#0B1822');
  u.uLights!.value = ink(finish.lights ?? '#FFFFFF');
  u.uContrast!.value = finish.contrast ?? 1.06;
  u.uEnds!.value.set(finish.top ?? 0, finish.bottom ?? 0, finish.exposure ?? 1, 0);
  gl.setRenderTarget(null);
  gl.render(p.sheet, p.flatEye);
  return p.canvas;
};
