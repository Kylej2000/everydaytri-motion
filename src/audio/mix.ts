/**
 * The EverydayTri sound balance, in decibels. One place to change how every
 * video sounds. Loudness is LUFS, the scale phones and social apps use.
 */
export const MIX = {
  /** Narration: loud and clear on a phone speaker */
  voice: -15.5,
  voicePeak: -2.5,
  /** Music under speech sits this far below the voice */
  musicBelowVoice: 20,
  /** How much music rises when nobody is speaking */
  musicLift: 7,
  /** Gaps shorter than this stay ducked, so the music does not pump between sentences */
  holdSeconds: 0.75,
  rampSeconds: 0.45,
  fadeOutSeconds: 0.9,
} as const;

export const gain = (decibels: number) => 10 ** (decibels / 20);
