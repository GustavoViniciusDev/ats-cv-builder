import profiles from './resume-profiles.json';
import { ResumeProfilesSchema } from '../../domain/schemas.ts';

export const resumeProfiles = ResumeProfilesSchema.parse(profiles);
