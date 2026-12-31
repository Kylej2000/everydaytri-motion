import {Easing, interpolate, useCurrentFrame} from 'remotion';

export const settle = Easing.bezier(0.16, 1, 0.3, 1);
export const drive = Easing.bezier(0.7, 0, 0.2, 1);

/** 0 to 1 between two frames, held at both ends. */
export const progress = (frame: number, from: number, duration: number, easing = settle) =>
  interpolate(frame, [from, from + duration], [0, 1], {
    easing,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

export const useEnter = (from = 0, duration = 20) => progress(useCurrentFrame(), from, duration);
