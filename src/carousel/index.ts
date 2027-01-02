import {registerRoot} from 'remotion';
import {CarouselRoot} from './CarouselRoot';

/** Carousels have their own entry point, so they never touch the videos and bundle quickly. */
registerRoot(CarouselRoot);
