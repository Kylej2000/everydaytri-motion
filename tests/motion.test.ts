import {describe, expect, it} from 'vitest';
import {curve, loop} from '../src/motion/curves';
import {BIKE, crankDegrees, pedalLeg, wheelDegrees} from '../src/motion/cycling';
import {RUN, hipHeight, runArm, runFootPitch, runLeg} from '../src/motion/running';
import {ARM, LEG, bandPath, fibrePaths, limbEdge, musclePath, type Limb} from '../src/motion/skin';
import {SWIM, swimArm, swimLeg} from '../src/motion/swimming';
import {add, dist, flexion, rotate, solveJoint} from '../src/motion/vec';

const steps = Array.from({length: 360}, (_, i) => i);
const phases = steps.map((i) => i / 360);

describe('cycling', () => {
  const legs = steps.map((deg) => pedalLeg(deg));
  const knee = legs.map((l) => flexion(l.hip, l.knee, l.ankle));

  it('keeps bone lengths fixed and the foot on the pedal', () => {
    for (const l of legs) {
      expect(dist(l.hip, l.knee)).toBeCloseTo(BIKE.thigh, 3);
      expect(dist(l.knee, l.ankle)).toBeCloseTo(BIKE.shank, 3);
      expect(dist(add(l.ankle, rotate(BIKE.foot, l.pitch)), {x: 0, y: 0})).toBeCloseTo(BIKE.crank, 3);
    }
  });

  it('bends the knee within a good bike fit: 25-45 degrees at full reach, 100-120 at the top', () => {
    expect(Math.min(...knee)).toBeGreaterThan(25);
    expect(Math.min(...knee)).toBeLessThan(45);
    expect(Math.max(...knee)).toBeGreaterThan(100);
    expect(Math.max(...knee)).toBeLessThan(120);
  });

  it('always points the knee forward', () => {
    for (const l of legs) expect(l.knee.x).toBeGreaterThan(Math.min(l.hip.x, l.ankle.x));
  });

  it('turns at the requested cadence and road speed', () => {
    expect(crankDegrees(90, 60)).toBe(90 * 360);
    expect((wheelDegrees(36, 1) / 360) * 2 * Math.PI * BIKE.wheel).toBeCloseTo(10000, 3);
  });
});

describe('running', () => {
  const ballAt = (p: number) => {
    const leg = runLeg(p);
    const ball = add(leg.ankle, rotate(RUN.ball, leg.pitch));
    const toe = add(leg.ankle, rotate(RUN.toe, leg.pitch));
    return {x: ball.x, height: hipHeight(p) - Math.max(ball.y, toe.y)};
  };
  const contact = phases.filter((p) => p <= RUN.contact);

  it('plants the foot: on the ground and moving back at one steady speed', () => {
    const speed = RUN.travel / RUN.contact;
    for (const p of contact) {
      expect(ballAt(p).height).toBeCloseTo(0, 6);
      expect(ballAt(p).x).toBeCloseTo(RUN.strikeX - speed * p, 6);
    }
  });

  it('never puts the ankle, heel or toe through the ground', () => {
    for (const p of phases) {
      const leg = runLeg(p);
      for (const point of [{x: -44, y: 85}, RUN.toe, RUN.ball]) {
        const y = add(leg.ankle, rotate(point, runFootPitch(p))).y;
        expect(hipHeight(p) - y, `phase ${p}`).toBeGreaterThan(-2);
      }
    }
  });

  it('keeps bones fixed and the knee in a human range', () => {
    const bends = phases.map((p) => {
      const l = runLeg(p);
      expect(dist(l.hip, l.knee)).toBeCloseTo(RUN.thigh, 3);
      expect(dist(l.knee, l.ankle), `phase ${p}`).toBeCloseTo(RUN.shank, 3);
      return flexion(l.hip, l.knee, l.ankle);
    });
    expect(Math.min(...bends)).toBeGreaterThan(8);
    expect(Math.max(...bends)).toBeLessThan(125);
    expect(Math.max(...bends)).toBeGreaterThan(80);
  });

  it('has a flight phase, when neither foot is down', () => {
    expect(RUN.contact).toBeLessThan(0.5);
  });

  it('loops without a jump', () => {
    for (const p of phases) {
      const a = runLeg(p).ankle;
      const b = runLeg(p + 1 / 360).ankle;
      expect(dist(a, b), `phase ${p}`).toBeLessThan(16);
    }
  });

  it('swings the arm against the leg on the same side', () => {
    const shoulder = {x: 0, y: 0};
    expect(runArm(0, shoulder).elbow.x).toBeLessThan(runArm(0.5, shoulder).elbow.x);
  });
});

describe('swimming', () => {
  const shoulder = {x: 0, y: 0};

  it('pulls under the body and recovers over it', () => {
    expect(swimArm(0.36, shoulder).wrist.y).toBeGreaterThan(300);
    expect(swimArm(0.76, shoulder).elbow.y).toBeLessThan(-150);
  });

  it('keeps the elbow above the hand through the catch', () => {
    for (const p of [0.18, 0.24, 0.3, 0.36]) {
      const arm = swimArm(p, shoulder);
      expect(arm.elbow.y).toBeLessThan(arm.wrist.y);
    }
  });

  it('loops without a jump', () => {
    for (const p of phases) {
      expect(dist(swimArm(p, shoulder).wrist, swimArm(p + 1 / 360, shoulder).wrist)).toBeLessThan(14);
      expect(dist(swimLeg(p, 0).ankle, swimLeg(p + 1 / 360, 0).ankle)).toBeLessThan(14);
    }
  });

  it('keeps the kick near the surface', () => {
    for (const p of phases) expect(swimLeg(p, 0).ankle.y).toBeGreaterThan(SWIM.surface - 40);
  });
});

describe('body shapes', () => {
  it('draws valid shapes for every pose', () => {
    for (const deg of steps.filter((d) => d % 10 === 0)) {
      const l = pedalLeg(deg);
      const limb: Limb = {a: l.hip, b: l.knee, c: l.ankle, shape: LEG};
      const band = {from: 0.1, to: 0.9, inner: -0.5, outer: 0.5};
      const paths = [bandPath(limb, {...band, from: 0, cap: true}), musclePath(limb, band), ...fibrePaths(limb, band, 3)];
      for (const d of paths) expect(d).not.toMatch(/NaN|Infinity/);
    }
  });

  it('keeps skin close to the bone, even in a tight bend', () => {
    const a = {x: 0, y: 0};
    const b = {x: 0, y: 300};
    for (const c of [{x: 0, y: 600}, {x: -290, y: 200}, {x: 290, y: 200}]) {
      for (const across of [-1, 1]) {
        for (const p of limbEdge({a, b, c, shape: ARM}, across, 0, 2)) {
          expect(Math.min(dist(p, a), dist(p, b), dist(p, c))).toBeLessThan(190);
        }
      }
    }
  });
});

describe('curves', () => {
  it('passes through keys and wraps smoothly', () => {
    expect(curve([[0, 1], [1, 3], [2, 2]], 1)).toBeCloseTo(3);
    const keys = [[0, 0], [0.3, 100], [0.7, 260]] as const;
    expect(loop(keys, 0.99999, 360)).toBeCloseTo(360, 1);
    expect(loop([[0.2, 5], [0.7, 9]], 0.2)).toBeCloseTo(5);
    expect(loop([[0.2, 5], [0.7, 9]], 1.2)).toBeCloseTo(5);
  });

  it('solves a joint at the exact bone lengths', () => {
    const j = solveJoint({x: 0, y: 0}, {x: 10, y: 500}, 300, 280, 1);
    expect(dist({x: 0, y: 0}, j)).toBeCloseTo(300);
    expect(dist(j, {x: 10, y: 500})).toBeCloseTo(280);
    expect(j.x).toBeGreaterThan(0);
  });
});
