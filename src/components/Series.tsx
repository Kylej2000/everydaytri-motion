import {useCurrentFrame} from 'remotion';
import {text} from '../brand/fonts';
import {BrandBug} from '../brand/Logo';
import {color, grid, video} from '../brand/tokens';
import {episodeNumber, type Series} from '../data/series';
import {progress} from '../motion/ease';

/** "SWIM SERIES / 01", level with the wordmark, in the same place in every episode of every series. */
export const SeriesTag: React.FC<Series & {readonly size?: number}> = ({name, episode, size = 28}) => (
  <span style={{...text.label, letterSpacing: '0.1em', fontSize: size, lineHeight: 1, color: color.chalk, whiteSpace: 'nowrap'}}>
    {name} <span style={{color: color.teal}}>/</span> <span style={{color: color.coral}}>{episodeNumber(episode)}</span>
  </span>
);

/** Wordmark and episode number. They hold their places until the workout card, at frame `until`, which carries its own. */
export const SeriesSignature: React.FC<{readonly until: number; readonly series: Series}> = ({until, series}) => {
  const opacity = 1 - progress(useCurrentFrame(), until - 2, 8);
  return (
    <>
      <BrandBug opacity={opacity} />
      <div style={{position: 'absolute', top: grid.logoTop + 5, right: video.width - grid.left - grid.width, opacity}}>
        <SeriesTag {...series} />
      </div>
    </>
  );
};
