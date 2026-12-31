/** Simulated workout, used only to exercise the charts. Never present it as a real athlete's data. */
export type Sample = {minute: number; watts: number; bpm: number};

export const THRESHOLD_WATTS = 220;
export const THRESHOLD_BPM = 168;

/** 40 minutes: warm-up, four hard efforts of 4 minutes, cool-down. */
export const sampleRide: Sample[] = (() => {
  const out: Sample[] = [];
  let bpm = 98;
  for (let i = 0; i <= 240; i++) {
    const minute = i / 6;
    const block = (minute - 10) % 6;
    const working = minute >= 10 && minute < 34 && block < 4;
    const base = minute < 10 ? 105 + minute * 5 : working ? 222 : minute < 34 ? 112 : 104;
    const watts = base + 9 * Math.sin(i * 1.9) + 6 * Math.sin(i * 0.73);
    // Heart rate lags behind effort
    bpm += (88 + watts * 0.37 - bpm) * 0.09;
    out.push({minute, watts, bpm});
  }
  return out;
})();
