import versions from './resume-versions.json';
import { ResumeVersionsSchema } from '../../domain/schemas.ts';

export const resumeVersions = ResumeVersionsSchema.parse(versions);
