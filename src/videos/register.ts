import type {CalculateMetadataFunction} from 'remotion';
import type {z} from 'zod';
import {loadAudio, type AudioManifest} from '../audio/manifest';

/** Checks a video's content against its schema and loads its sound. */
export const withAudio =
  <T extends Record<string, unknown>>(id: string, schema: z.ZodType<T>): CalculateMetadataFunction<T & {manifest?: AudioManifest | null}> =>
  async ({props}) => ({props: {...schema.parse(props), manifest: await loadAudio(id)}});
