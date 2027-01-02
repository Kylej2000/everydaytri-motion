import {Composition} from 'remotion';
import '../brand/fonts';
import {Carousel} from './Carousel';
import {CAROUSELS} from './carousels';
import {FORMAT_NAMES, FORMATS} from './format';

/** One composition for each carousel and shape: frame 0 is slide 1, frame 1 is slide 2. */
export const CarouselRoot: React.FC = () => (
  <>
    {Object.entries(CAROUSELS).flatMap(([name, content]) =>
      FORMAT_NAMES.map((format) => (
        <Composition
          key={name + format}
          id={`${name}-${format}`}
          component={Carousel}
          durationInFrames={content.slides.length}
          fps={30}
          width={FORMATS[format].width}
          height={FORMATS[format].height}
          defaultProps={{content, format}}
        />
      )),
    )}
  </>
);
