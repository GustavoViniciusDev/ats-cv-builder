import { describe, expect, it } from 'vitest';
import { alexandriaEnrichment } from '../data/current-cv/alexandria-enrichment';
import { alexandriaEditorialVariants } from '../data/current-cv/editorial-variants';
import { resumeProfiles } from '../data/current-cv/resume-profiles';
import { resumeVersions } from '../data/current-cv/resume-versions';
import { currentCv } from '../data/current-cv';
import { CareerDataValidationReportSchema, validateCareerData } from './career-data-validation';

describe('career data validation', () => {
  it('returns a valid integrated report with both data sources', () => {
    const report = validateCareerData(currentCv, alexandriaEnrichment, alexandriaEditorialVariants, undefined, '2026-07-30T12:00:00.000Z', resumeProfiles, resumeVersions);
    expect(CareerDataValidationReportSchema.parse(report).valid).toBe(true);
    expect(report.currentCv.valid).toBe(true);
    expect(report.alexandriaEnrichment.valid).toBe(true);
    expect(report.errors).toHaveLength(0);
  });

  it('fails when a cross-file responsibility reference is broken', () => {
    const resume = structuredClone(currentCv);
    resume.skills[0].evidence.responsibilityIds = ['responsibility-missing'];
    const report = validateCareerData(resume, alexandriaEnrichment, alexandriaEditorialVariants, undefined, '2026-07-30T12:00:00.000Z', resumeProfiles, resumeVersions);
    expect(report.valid).toBe(false);
    expect(report.errors.some((issue) => issue.code === 'INVALID_RESPONSIBILITY_REFERENCE')).toBe(true);
  });

  it('fails when an initiative references a missing achievement', () => {
    const enrichment = structuredClone(alexandriaEnrichment);
    enrichment.initiatives[0].achievementIds = ['achievement-missing'];
    const report = validateCareerData(currentCv, enrichment, alexandriaEditorialVariants, undefined, '2026-07-30T00:00:00.000Z', resumeProfiles, resumeVersions);
    expect(report.valid).toBe(false);
    expect(report.errors.some((issue) => issue.code === 'INVALID_ACHIEVEMENT_REFERENCE')).toBe(true);
  });

  it('fails when the editorial variants file is absent', () => {
    const report = validateCareerData(currentCv, alexandriaEnrichment, undefined, undefined, '2026-07-30T12:00:00.000Z');
    expect(report.valid).toBe(false);
    expect(report.editorialVariants.errors.some((issue) => issue.code === 'SCHEMA_VALIDATION_ERROR')).toBe(true);
  });
});
