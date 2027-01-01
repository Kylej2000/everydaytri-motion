import RunSeries01 from '../../../content/RunSeries01.json';
import {runSchema, type RunProps} from './schema';

/** Every episode of the Run Series. `npm run new:run` adds to this list. */
export const RUNS: Readonly<Record<string, RunProps>> = {
  RunSeries01: runSchema.parse(RunSeries01),
};
