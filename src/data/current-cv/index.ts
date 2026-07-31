import resumeBase from './resume-base.json';
import { ResumeBaseSchema } from '../../domain/schemas.ts';
import { validateResumeBase } from '../../domain/validation-report.ts';

export const currentCv = ResumeBaseSchema.parse(resumeBase);
export const currentCvReport = validateResumeBase(
  resumeBase,
  'src/data/current-cv/resume-base.json',
);

export type CurrentCv = typeof currentCv;
