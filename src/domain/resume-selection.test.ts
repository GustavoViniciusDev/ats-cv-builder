import { describe, expect, it } from 'vitest';
import { alexandriaEditorialVariants } from '../data/current-cv/editorial-variants';
import { resumeProfiles } from '../data/current-cv/resume-profiles';
import { selectResumeVariants } from './resume-selection';

describe('resume variant selection', () => {
  const profile = resumeProfiles[0];

  it('selects the five pinned variants in stable order', () => {
    const pinned = [
      'variant-alexandria-structured-services-default',
      'variant-alexandria-rule-extraction-default',
      'variant-alexandria-modernization-architecture-default',
      'variant-alexandria-integrations-default',
      'variant-alexandria-financial-sql-routines-default',
    ];
    const result = selectResumeVariants(profile, alexandriaEditorialVariants, pinned);
    expect(result.map((item) => item.variant.id)).toEqual(pinned);
    expect(result.every((item) => item.variant.review.editorialStatus === 'approved')).toBe(true);
  });

  it('returns deterministic scores with tag, skill, and metric points', () => {
    const broadProfile = { ...profile, maxBulletsPerExperience: 20, maxTotalBullets: 20 };
    const result = selectResumeVariants(broadProfile, alexandriaEditorialVariants);
    expect(result).toEqual(selectResumeVariants(broadProfile, alexandriaEditorialVariants));
    expect(result[0].score).toBeGreaterThan(0);
    expect(result.find((item) => item.variant.id === 'variant-alexandria-active-users-default')?.score).toBe(1);
  });

  it('does not select reviewed or non-public variants', () => {
    const data = structuredClone(alexandriaEditorialVariants);
    data.variants[0].review.editorialStatus = 'reviewed';
    data.variants[1].review.visibility = 'generalized';
    const result = selectResumeVariants(profile, data);
    expect(result.map((item) => item.variant.id)).not.toContain(data.variants[0].id);
    expect(result.map((item) => item.variant.id)).not.toContain(data.variants[1].id);
  });
});
