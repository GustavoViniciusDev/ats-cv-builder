import jobProfile from './job-profile.json';
import {
  JobProfileSchema,
  ResumeDataSchema,
} from '../domain/schemas';
import {
  achievements,
  companies,
  experiences,
  profile,
  projects,
  skills,
} from './profile';

export const job = JobProfileSchema.parse(jobProfile);

export const demoResumeData = ResumeDataSchema.parse({
  profile,
  companies,
  experiences,
  achievements,
  skills,
  projects,
  education: [],
  languages: [],
  job,
});
