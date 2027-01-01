import {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame, useDelayRender, useVideoConfig} from 'remotion';
import {develop, type Shot} from './stage';
import {readyPictures} from './pictures';

// Building a set takes a moment, so each browser tab keeps the ones it has made
const built = new Map<string, Shot>();
const share = typeof window === 'undefined' ? 1 : Math.min(1, window.devicePixelRatio || 1);

/** One shot of a promotional film. `from` is the second of the film at which it begins. */
export const Picture: React.FC<{readonly name: string; readonly make: () => Shot; readonly from: number; readonly opacity?: number}> = ({name, make, from, opacity = 1}) => {
  const [width, height] = [Math.round(1080 * share), Math.round(1920 * share)];
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  useLayoutEffect(() => {
    const handle = delayRender(`Drawing ${name}`);
    readyPictures()
      .then(() => {
        if (!built.has(name)) built.set(name, make());
        const film = frame / fps;
        ref.current?.getContext('2d')!.drawImage(develop(built.get(name)!, film - from, film, width, height), 0, 0);
        continueRender(handle);
      })
      .catch((e: unknown) => cancelRender(e));
  }, [name, make, frame, fps, from, width, height, delayRender, continueRender, cancelRender]);
  return <canvas ref={ref} width={width} height={height} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity}} />;
};
