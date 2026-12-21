/** Spoken lines worked out from the job data, so they always name the right place. */
import { JOBS, PLANET_NAMES } from './jobs';

/** What Gran Galaxy says before a new courier's very first job. */
export const introLine = (): string =>
  `Here's your first job, Captain! Take this cake to ${PLANET_NAMES[JOBS[0].to]} for tea. Hold the green Go button to fly.`;
