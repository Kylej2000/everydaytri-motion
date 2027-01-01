import {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {video} from '../../brand/tokens';
import {develop, plate, type Plate} from './cloud';

// One plate for each browser tab: a frame is finished before the next one starts
let shared: Plate | null = null;

/** A canvas that is drawn again for every frame. `draw` gets the time in seconds and must depend on nothing else. */
export const GrainCanvas: React.FC<{readonly draw: (to: Plate, seconds: number) => void; readonly style?: React.CSSProperties}> = ({draw, style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d', {willReadFrequently: true})!;
    const to = (shared ??= plate(video.width, video.height));
    to.data.fill(0);
    draw(to, frame / fps);
    const image = ctx.createImageData(video.width, video.height);
    develop(to, image);
    ctx.putImageData(image, 0, 0);
  }, [draw, frame, fps]);
  return <canvas ref={ref} width={video.width} height={video.height} style={{position: 'absolute', inset: 0, ...style}} />;
};
