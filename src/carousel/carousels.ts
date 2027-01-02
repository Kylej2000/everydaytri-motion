import plansLaunch from '../../carousels/PlansLaunch.json';
import thankYou from '../../carousels/ThankYou.json';
import {carouselSchema, type CarouselContent} from './schema';

/** Every carousel. A new one is a file in /carousels and a line here. */
export const CAROUSELS: Readonly<Record<string, CarouselContent>> = {
  ThankYou: carouselSchema.parse(thankYou),
  PlansLaunch: carouselSchema.parse(plansLaunch),
};
