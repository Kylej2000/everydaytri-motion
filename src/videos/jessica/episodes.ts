import meetJessica from '../../../content/MeetJessica.json';
import meetJessicaV2 from '../../../content/MeetJessicaV2.json';
import {episodeSchema, type EpisodeProps} from './schema';

/** Every episode of Jessica's story. Add a content file and a line here. */
export const EPISODES: Record<string, EpisodeProps> = {
  MeetJessica: episodeSchema.parse(meetJessica),
  MeetJessicaV2: episodeSchema.parse(meetJessicaV2),
};
