import {BoxGeometry, BufferAttribute, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Group, InstancedMesh, Mesh, MeshPhysicalMaterial, PlaneGeometry} from 'three';
import {scenery} from '../../brand/tokens';
import {crankDegrees} from '../../motion/cycling';
import {GAITS, type GaitName} from '../../motion/gait';
import {land, many} from '../../story/form/kit';
import {gaitPose, moved, ridePose, swimPose, type Pose} from '../../story/people/pose';
import {BIKE} from '../../motion/cycling';
import {makeWirePerson, type WireOptions} from '../people/wirePerson';
import {makeHelmet, makeRoadBike, makeSwimCap, makeSwimGoggles, makeTrainers} from '../props/kit';
import {matter, stuff} from '../stage/materials';
import {casting, studio} from '../stage/stage';

/** Swimming, cycling and running: a wireframe person, real kit and a stylised place. Athletes stay at the origin and the world passes them. */
const person: WireOptions = {heft: 0.28, curve: 0.3};

/** Things along a road that come round again: `gap` metres apart */
const passing = (m: InstancedMesh | Mesh | Group, gap: number, speed: number) => (t: number) => void (m.position.x = -((speed * t) % gap));

const country = (speed: number, o: {readonly road: number; readonly tone: string; readonly line: boolean}) => {
  const g = new Group();
  const road = new Mesh(new PlaneGeometry(60, o.road).rotateX(-Math.PI / 2), matter({color: o.tone, rough: 0.92}));
  road.position.y = 0.002;
  const field = land(70, 34, 70, 34, [6, -0.02, -17 - o.road / 2], (x, z) => Math.max(0, -z - 3.2) * 0.075 * (1 + 0.45 * Math.sin(x * 0.33 + z * 0.2)) + 0.05 * Math.sin(x * 1.3) * Math.sin(z), matter({color: scenery.hill, rough: 0.95}));
  const near = new Mesh(new PlaneGeometry(60, 8).rotateX(-Math.PI / 2), matter({color: scenery.bankNear, rough: 0.95}));
  near.position.set(0, -0.01, o.road / 2 + 4);
  const ridge = land(90, 6, 60, 6, [10, -1, -33], (x, z) => 5.2 + 1.7 * Math.sin(x * 0.16 + 1) + 0.9 * Math.sin(x * 0.37) - Math.abs(z + 33) * 0.9, matter({color: scenery.ridge, rough: 1}));
  const marks = many(new BoxGeometry(1.1, 0.004, 0.075), matter({color: '#C9D2D7', rough: 0.8}), 20, (i) => ({at: [(i - 7) * 2.6, 0.005, o.line ? -o.road * 0.12 : -99]}));
  const edge = many(new BoxGeometry(3.2, 0.004, 0.06), matter({color: '#8C9AA2', rough: 0.9}), 22, (i) => ({at: [(i - 9) * 3.2, 0.005, -o.road / 2 + 0.12]}));
  const posts = many(new BoxGeometry(0.07, 0.72, 0.05), matter({color: '#D5DCE0', rough: 0.8}), 14, (i) => ({at: [(i - 5) * 5, 0.34, -o.road / 2 - 0.45]}));
  const caps = many(new BoxGeometry(0.074, 0.13, 0.054), stuff.coral(), 14, (i) => ({at: [(i - 5) * 5, 0.6, -o.road / 2 - 0.45]}));
  const trees = new Group();
  const size = (i: number) => 1 + 0.35 * Math.sin(i * 2.3);
  const spot = (i: number) => [(i - 4) * 4.6 + Math.sin(i * 5) * 0.9, -o.road / 2 - 3.6 - 2.2 * Math.abs(Math.sin(i * 1.7))] as const;
  trees.add(
    many(new CylinderGeometry(0.07, 0.1, 1.3, 8), matter({color: scenery.trunk, rough: 1}), 12, (i) => ({at: [spot(i % 4)[0] + Math.floor(i / 4) * 18.4, 0.7, spot(i % 4)[1]], size: [size(i % 4), size(i % 4), size(i % 4)]})),
    many(new ConeGeometry(0.85, 2.7, 12), matter({color: scenery.leafLit, rough: 0.95}), 12, (i) => ({at: [spot(i % 4)[0] + Math.floor(i / 4) * 18.4, 0.7 + 1.75 * size(i % 4), spot(i % 4)[1]], size: [size(i % 4), size(i % 4), size(i % 4)]})),
  );
  g.add(road, field, near, ridge, casting(marks), edge, casting(posts), casting(caps), casting(trees));
  [road, field, near].forEach((m) => (m.receiveShadow = true));
  const moves = [passing(marks, 2.6, speed), passing(posts, 5, speed), passing(caps, 5, speed), passing(trees as unknown as Group, 18.4, speed), passing(edge, 3.2, speed)];
  return {group: g, at: (t: number) => moves.forEach((m) => m(t))};
};



export const rideSet = (speed = 7.4) => {
  const s = studio({key: [-1.6, 4.6, 3.6], at: [0.1, 0.7, 0], power: 125, spread: 32, floor: false, sky: 1.05});
  const place = country(speed, {road: 4.4, tone: scenery.road, line: true});
  const rider = makeWirePerson({...person, feet: false});
  const [shoes, helmet, bike] = [makeTrainers(), makeHelmet(), makeRoadBike()];
  s.scene.add(place.group, rider.group, shoes.group, helmet.group, bike.group);
  return {
    ...s,
    rider,
    at: (t: number) => {
      const crank = crankDegrees(82, t, 40);
      const p = ridePose(crank, 0.25);
      rider.pose(p);
      shoes.follow(p);
      helmet.follow(p);
      bike.turn(crank, (speed * t) / (BIKE.wheel / 1000));
      place.at(t);
    },
  };
};

export const runSet = (gait: GaitName = 'easyJog') => {
  const g = GAITS[gait];
  const speed = ((g.stride / 1000) * g.cadence) / 120;
  const s = studio({key: [-1.4, 4.4, 3.4], at: [0, 0.8, 0], power: 120, spread: 30, floor: false, sky: 1.05});
  const place = country(speed, {road: 2.3, tone: scenery.trail, line: false});
  const runner = makeWirePerson({...person, feet: false});
  const shoes = makeTrainers();
  s.scene.add(place.group, runner.group, shoes.group);
  return {
    ...s,
    runner,
    at: (t: number) => {
      const p = gaitPose(g, (t * g.cadence) / 120 + 0.2);
      runner.pose(p);
      shoes.follow(p);
      place.at(t);
    },
  };
};

export const swimSet = (speed = 1.15) => {
  const s = studio({key: [-1.2, 4.2, 2.2], at: [0.2, 0, 0], power: 120, spread: 36, floor: false, sky: 1.1, rim: 1.2});
  const [w, d, nx, nz] = [13, 7.5, 150, 86];
  const g = new PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2);
  const surface = new Mesh(g, new MeshPhysicalMaterial({color: new Color('#2E8D96'), roughness: 0.16, metalness: 0, transparent: true, opacity: 0.8, clearcoat: 0.6, clearcoatRoughness: 0.12}));
  surface.receiveShadow = true;
  const floor = new Mesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2), matter({color: scenery.water, rough: 1}));
  floor.position.y = -1.3;
  const stripe = new Mesh(new PlaneGeometry(w, 0.25).rotateX(-Math.PI / 2), matter({color: scenery.laneMark, rough: 1}));
  stripe.position.y = -1.29;
  const float = new CapsuleGeometry(0.042, 0.055, 4, 14).rotateZ(Math.PI / 2);
  const ropes = [-1.15, 1.15].map((z) => {
    const r = new Group();
    r.add(casting(many(float, stuff.coral(), 52, (i) => (Math.floor(i / 3) % 2 ? null : {at: [(i - 26) * 0.17, 0.012, z]}))), casting(many(float, stuff.chalk(), 52, (i) => (Math.floor(i / 3) % 2 ? {at: [(i - 26) * 0.17, 0.012, z]} : null))));
    s.scene.add(r);
    return r;
  });
  const swimmer = makeWirePerson({...person, line: 0.022});
  const [cap, goggles] = [makeSwimCap(), makeSwimGoggles()];
  s.scene.add(surface, floor, stripe, swimmer.group, cap.group, goggles.group);
  const pos = g.getAttribute('position') as BufferAttribute;
  const flat = Float32Array.from(pos.array);
  let now: Pose = swimPose(0);
  return {
    ...s,
    swimmer,
    at: (t: number) => {
      now = moved(swimPose(0.35 + t * 0.46), [0, 0, 0]);
      swimmer.pose(now);
      cap.follow(now);
      goggles.follow(now);
      ropes.forEach((r) => (r.position.x = -((speed * t) % 1.02)));
      const world = speed * t;
      for (let i = 0; i < pos.count; i++) {
        const [x, z] = [flat[i * 3]!, flat[i * 3 + 2]!];
        const X = x + world;
        // Small waves everywhere, a bow wave at the head and a wake that opens behind
        const swell0 = 0.01 * Math.sin(X * 3.1 + t * 1.4) + 0.008 * Math.sin(z * 4.4 - t * 1.9 + X) + 0.005 * Math.sin(X * 8.3 - z * 5 + t * 2.6) + 0.003 * Math.sin(X * 15 + z * 13 - t * 4);
        const back = 0.75 - x;
        const off = Math.abs(z) - 0.22 - Math.max(0, back) * 0.2;
        const wake = back > 0 ? 0.03 * Math.exp(-off * off * 26) * Math.exp(-back * 0.35) * Math.sin(back * 7 - t * 5) + 0.012 * Math.exp(-(z * z) * 9) * Math.sin(X * 16 + z * 9) * Math.exp(-back * 0.5) : 0.022 * Math.exp(-((x - 0.95) ** 2 + z * z) * 16);
        pos.setY(i, swell0 + wake);
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
};
