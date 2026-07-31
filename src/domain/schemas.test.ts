import { describe, expect, it } from 'vitest';
import {
  ContentSourceSchema,
  ExperienceSchema,
  JobProfileSchema,
  PersonProfileSchema,
} from './schemas';

describe('domain schemas', () => {
  it('applies the default language to a job profile', () => {
    const result = JobProfileSchema.parse({
      company: 'Acme',
      jobTitle: 'Desenvolvedora',
      targetTitle: 'Desenvolvedora de Software',
      requiredKeywords: [],
      desiredKeywords: [],
      forbiddenKeywords: [],
      selectedAchievementIds: [],
      selectedProjectIds: [],
      skillOrder: [],
      sectionOrder: ['summary'],
      maxPages: 1,
    });

    expect(result.language).toBe('pt-BR');
  });

  it('rejects invalid contact data', () => {
    expect(() =>
      PersonProfileSchema.parse({
        name: 'Ana',
        location: 'São Paulo',
        email: 'not-an-email',
        approvedTitles: [],
        approvedSummaries: [],
      }),
    ).toThrow();
  });

  it('accepts the planned source catalog and references', () => {
    expect(
      ContentSourceSchema.parse({
        type: 'current-cv',
        reference: 'Gustavo_Vinicius_CV_pt_BR.pdf',
      }),
    ).toEqual({
      type: 'current-cv',
      reference: 'Gustavo_Vinicius_CV_pt_BR.pdf',
    });
    expect(ContentSourceSchema.parse({ type: 'manual' })).toEqual({
      type: 'manual',
    });
  });

  it('keeps company identity separate from a professional experience', () => {
    const source = { type: 'manual' as const, reference: 'test' };
    const experience = ExperienceSchema.parse({
      id: 'experience-acme',
      companyId: 'company-acme',
      officialTitle: 'Engenheira',
      approvedDisplayTitles: [
        { text: 'Engenheira de Software', verified: true, source },
      ],
      startDate: '2024-01',
      endDate: null,
      current: true,
      source,
    });

    expect(experience.companyId).toBe('company-acme');
    expect(experience.endDate).toBeNull();
  });
});
