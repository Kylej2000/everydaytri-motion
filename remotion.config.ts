import {Config} from '@remotion/cli/config';

// Used by Remotion Studio and the CLI. Cloud renders go through scripts/render.ts.
Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
if (process.env.REMOTION_BROWSER) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
}
