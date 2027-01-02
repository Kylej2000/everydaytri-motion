import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Ground} from './Ground';
import {FORMATS, type Format, type FormatName} from './format';
import {Foot, Top} from './Frame';
import {Announce} from './layouts/Announce';
import {Athletes} from './layouts/Athletes';
import {Claims} from './layouts/Claims';
import {Points} from './layouts/Points';
import {Product} from './layouts/Product';
import {Questions} from './layouts/Questions';
import type {CarouselContent, Slide} from './schema';

const Layout: React.FC<{readonly slide: Slide; readonly f: Format}> = ({slide, f}) => {
  switch (slide.layout) {
    case 'athletes':
      return <Athletes slide={slide} f={f} />;
    case 'questions':
      return <Questions slide={slide} f={f} />;
    case 'product':
      return <Product slide={slide} f={f} />;
    case 'claims':
      return <Claims slide={slide} f={f} />;
    case 'announce':
      return <Announce slide={slide} f={f} />;
    case 'points':
      return <Points slide={slide} f={f} />;
  }
};

export type CarouselProps = {readonly content: CarouselContent; readonly format: FormatName};

/** A carousel, one slide to a frame. */
export const Carousel: React.FC<CarouselProps> = ({content, format}) => {
  const i = useCurrentFrame();
  const f: Format = FORMATS[format];
  const of = content.slides.length;
  return (
    <AbsoluteFill>
      <Ground f={f} index={i} of={of} />
      <Layout slide={content.slides[i]!} f={f} />
      <Top f={f} index={i} of={of} />
      {i < of - 1 ? <Foot f={f} /> : null}
    </AbsoluteFill>
  );
};
