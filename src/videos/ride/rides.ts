import FirstBikeWorkoutV2 from '../../../content/FirstBikeWorkoutV2.json';
import {rideSchema, type RideProps} from './schema';

/** Every video made from the ride template. `npm run new:ride` adds to this list. */
export const RIDES: Readonly<Record<string, RideProps>> = {
  FirstBikeWorkoutV2: rideSchema.parse(FirstBikeWorkoutV2),
};
