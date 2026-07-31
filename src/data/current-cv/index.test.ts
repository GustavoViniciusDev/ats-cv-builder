import { describe, expect, it } from 'vitest';
import { currentCv } from './index';
import { currentCvReport } from './index';

describe('current CV import', () => {
  it('loads the complete base resume through its schema', () => {
    expect(currentCv.companies).toHaveLength(5);
    expect(currentCv.experiences).toHaveLength(5);
    expect(currentCv.achievements).toHaveLength(16);
    expect(currentCv.skills).toHaveLength(28);
    expect(currentCv.projects).toHaveLength(3);
    expect(currentCv.education).toHaveLength(1);
    expect(currentCv.languages).toHaveLength(2);
  });

  it('keeps every imported record attributed to the PDF', () => {
    const records = [
      currentCv.profile,
      ...currentCv.companies,
      ...currentCv.experiences,
      ...currentCv.achievements,
      ...currentCv.skills,
      ...currentCv.projects,
      ...currentCv.education,
      ...currentCv.languages,
    ];

    expect(currentCv.source).toEqual({
      type: 'current-cv',
      reference: 'Gustavo_Vinicius_CV_pt_BR.pdf',
    });
    expect(records.every((record) => record.source.type === 'current-cv')).toBe(true);
  });

  it('is valid according to the integrity report', () => {
    expect(currentCvReport.valid).toBe(true);
    expect(currentCvReport.errors).toHaveLength(0);
  });
});
