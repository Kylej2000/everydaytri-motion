import {Color, DoubleSide, FrontSide, ShaderMaterial, Vector3, type Side} from 'three';
import {color} from '../../../../src/brand/tokens';

/**
 * One material for the whole film: matte porcelain under a studio lamp, with a
 * cool rim and a warm bounce from below, as in the brand background. It is much
 * cheaper than Three's physical material, which matters when a cloud machine
 * without a graphics card draws every pixel.
 */
export type Clay = {
  readonly tint: string;
  readonly shade: string;
  readonly rim?: string;
  /** 0-1: how strongly the edges catch the light */
  readonly edge?: number;
  readonly bounce?: string;
  readonly gloss?: number;
  /** Distance at which the fog begins and is complete, and its colour */
  readonly fog?: readonly [number, number, string];
  readonly side?: Side;
  readonly seeThrough?: boolean;
  /** Extra GLSL that may change `vec3 base`, using `vPlace` (model space), `vWorld` and `uTime` */
  readonly pattern?: string;
};
export const clay = ({tint, shade, rim = color.tealLight, edge = 0.5, bounce = color.coralDeep, gloss = 0.12, fog = [1e5, 2e5, color.ink], side = FrontSide, seeThrough = false, pattern = ''}: Clay) =>
  new ShaderMaterial({
    side: side === DoubleSide ? DoubleSide : side,
    transparent: seeThrough,
    depthWrite: !seeThrough,
    uniforms: {
      uTint: {value: new Color(tint)},
      uShade: {value: new Color(shade)},
      uRim: {value: new Color(rim)},
      uBounce: {value: new Color(bounce)},
      uFog: {value: new Color(fog[2])},
      uFogAt: {value: [fog[0], fog[1]]},
      uEdge: {value: edge},
      uGloss: {value: gloss},
      uKey: {value: new Vector3(0.45, 0.75, 0.6).normalize()},
      uOpacity: {value: 1},
      uTime: {value: 0},
      uSwell: {value: 0},
      // The window into the body: a round opening along the line of sight
      uCutAt: {value: new Vector3()},
      uCutAlong: {value: new Vector3(0, 0, 1)},
      uCut: {value: 0},
    },
    vertexShader: /* glsl */ `
      attribute float open;
      uniform float uSwell;
      varying vec3 vNormal2; varying vec3 vWorld; varying vec3 vPlace; varying float vOpen; varying float vDepth; varying vec3 vTone;
      void main() {
        vec3 p = position + normal * uSwell;
        vPlace = position;
        mat4 m = modelMatrix;
        vTone = vec3(1.0);
        #ifdef USE_INSTANCING
          m = modelMatrix * instanceMatrix;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vTone = instanceColor;
        #endif
        vec4 w = m * vec4(p, 1.0);
        vWorld = w.xyz;
        vNormal2 = normalize(mat3(m) * normal);
        vOpen = open;
        vec4 v = viewMatrix * w;
        vDepth = -v.z;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint, uShade, uRim, uBounce, uFog, uKey, uCutAt, uCutAlong; uniform vec2 uFogAt;
      uniform float uEdge, uGloss, uOpacity, uTime, uCut;
      varying vec3 vNormal2; varying vec3 vWorld; varying vec3 vPlace; varying float vOpen; varying float vDepth; varying vec3 vTone;
      void main() {
        float ring = 0.0;
        if (uCut > 0.0) {
          vec3 d = vWorld - uCutAt;
          float ahead = dot(d, uCutAlong);
          float away = length(d - uCutAlong * ahead);
          if (ahead > 0.0 && away < uCut) discard;
          if (ahead > 0.0) ring = 1.0 - smoothstep(uCut, uCut * 1.035 + 0.0012, away);
        }
        vec3 n = normalize(vNormal2) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 eye = normalize(cameraPosition - vWorld);
        float key = clamp(dot(n, uKey) * 0.62 + 0.38, 0.0, 1.0);
        key = key * key * (3.0 - 2.0 * key);
        vec3 base = uTint * vTone;
        vec3 dark = uShade * mix(vec3(1.0), vTone, 0.5);
        ${pattern}
        float shade = key * mix(0.42, 1.0, vOpen);
        vec3 c = mix(dark, base, shade);
        c *= mix(0.62, 1.0, vOpen);
        c += uBounce * 0.5 * pow(clamp(-n.y * 0.6 + 0.3, 0.0, 1.0), 2.0) * vOpen;
        float f = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 2.6);
        c = mix(c, uRim, f * uEdge * (0.35 + 0.65 * vOpen));
        float s = pow(clamp(dot(n, normalize(uKey + eye)), 0.0, 1.0), 34.0);
        c += vec3(1.0) * s * uGloss * vOpen;
        if (!gl_FrontFacing) c = mix(uShade * 0.5, c, 0.18);
        c = mix(c, vec3(0.95, 0.96, 0.97), ring);
        c = mix(c, uFog, smoothstep(uFogAt.x, uFogAt.y, vDepth));
        gl_FragColor = vec4(c, uOpacity);
        #include <colorspace_fragment>
      }`,
  });
