import {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {develop, type Shot} from './stage';

// Building a place takes a moment, so each browser tab keeps the ones it has made
const built = new Map<string, Shot>();

// A preview is a smaller page, so paint it smaller: a quarter of the work. Full size is never reduced.
const share = typeof window === 'undefined' ? 1 : Math.min(1, window.devicePixelRatio || 1);

/** One shot, drawn again for every frame. `from` is the second it begins; it must not depend on anything but time. */
export const Picture: React.FC<{readonly name: string; readonly make: () => Shot; readonly from: number; readonly opacity?: number; readonly width?: number; readonly height?: number}> = ({name, make, from, opacity = 1, width: w = 1080, height: h = 1920}) => {
  const [width, height] = [Math.round(w * share), Math.round(h * share)];
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (!built.has(name)) built.set(name, make());
    const made = develop(built.get(name)!, frame / fps - from, width, height);
    ref.current!.getContext('2d')!.drawImage(made, 0, 0);
  }, [name, make, frame, fps, from, width, height]);
  return <canvas ref={ref} width={width} height={height} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity}} />;
};
