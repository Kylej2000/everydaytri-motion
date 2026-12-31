/** Real sports maths, so every number on screen can be defended. */

const GRAVITY = 9.80665;

/** Turning force at the crank, in newton metres, needed to hold a power at a cadence. */
export const torque = (watts: number, rpm: number) => watts / ((rpm * 2 * Math.PI) / 60);

/** The same thing as an everyday weight: average push on the pedals, in kilograms. */
export const pedalPushKg = (watts: number, rpm: number, crankMm: number) =>
  torque(watts, rpm) / (crankMm / 1000) / GRAVITY;

/** Pace as min:sec per kilometre from metres per second. */
export const formatPace = (secondsPerUnit: number) => {
  const total = Math.round(secondsPerUnit);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/** Upper edge of zones 1-4 as a share of threshold. Zone 5 is everything above. */
export const HEART_ZONES = [0.81, 0.89, 0.94, 1.0] as const;
export const POWER_ZONES = [0.55, 0.75, 0.9, 1.05] as const;

/** 1-5 */
export const zoneOf = (value: number, threshold: number, edges: readonly number[]) => {
  const i = edges.findIndex((edge) => value / threshold < edge);
  return i === -1 ? edges.length + 1 : i + 1;
};

export const timeInZones = (values: readonly number[], threshold: number, edges: readonly number[]) => {
  const counts = Array.from({length: edges.length + 1}, () => 0);
  for (const v of values) counts[zoneOf(v, threshold, edges) - 1]! += 1;
  return counts.map((c) => c / values.length);
};
