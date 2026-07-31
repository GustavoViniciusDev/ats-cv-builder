import { describe, expect, it } from 'vitest';
import { alexandriaEditorialVariants } from '../data/current-cv/editorial-variants';
import { alexandriaEnrichment } from '../data/current-cv/alexandria-enrichment';
import { currentCv } from '../data/current-cv';
import { resumeProfiles } from '../data/current-cv/resume-profiles';
import { resumeVersions } from '../data/current-cv/resume-versions';
import { validateResumeConfigurations } from './resume-configuration-validation';

describe('resume configuration validation', () => {
  it('accepts the profile and ready version', () => {
    const report = validateResumeConfigurations(resumeProfiles, resumeVersions, currentCv, alexandriaEnrichment, alexandriaEditorialVariants);
    expect(report.valid).toBe(true);
  });

  it('detects invalid profile, variant, and ready eligibility references', () => {
    const versions = structuredClone(resumeVersions);
    versions[0].profileId = 'profile-missing';
    versions[0].selectedVariantIds = ['variant-missing'];
    const report = validateResumeConfigurations(resumeProfiles, versions, currentCv, alexandriaEnrichment, alexandriaEditorialVariants);
    expect(report.errors.map((error) => error.code)).toEqual(expect.arrayContaining(['INVALID_PROFILE_REFERENCE', 'INVALID_VARIANT_REFERENCE']));
  });

  it('enforces bullet limits and duplicate variant references', () => {
    const profiles = structuredClone(resumeProfiles);
    profiles[0].maxBulletsPerExperience = 2;
    const versions = structuredClone(resumeVersions);
    versions[0].selectedVariantIds = [
      'variant-alexandria-structured-services-default',
      'variant-alexandria-structured-services-default',
      'variant-alexandria-rule-extraction-default',
    ];
    const report = validateResumeConfigurations(profiles, versions, currentCv, alexandriaEnrichment, alexandriaEditorialVariants);
    expect(report.errors.map((error) => error.code)).toEqual(expect.arrayContaining(['MAX_EXPERIENCE_BULLETS_EXCEEDED', 'DUPLICATE_VARIANT_REFERENCE']));
  });
});
