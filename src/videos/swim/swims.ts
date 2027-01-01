import SwimSeries01 from '../../../content/SwimSeries01.json';
import {swimSchema, type SwimProps} from './schema';

/** Every episode of the Swim Series. `npm run new:swim` adds to this list. */
export const SWIMS: Readonly<Record<string, SwimProps>> = {
  SwimSeries01: swimSchema.parse(SwimSeries01),
};
