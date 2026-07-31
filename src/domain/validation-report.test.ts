import { describe, expect, it } from 'vitest';
import { currentCv, currentCvReport } from '../data/current-cv';
import { inspectResumeBase } from './validation-report';

const stamp = '2026-01-01T00:00:00.000Z';
const copy = () => structuredClone(currentCv);

describe('current CV integrity report', () => {
  it('reports duplicate IDs inside a collection', () => {
    const resume = copy();
    resume.companies[1].id = resume.companies[0].id;
    const report = inspectResumeBase(resume, 'test.json', stamp);
    expect(report.errors.some((item) => item.code === 'DUPLICATE_ID')).toBe(true);
  });

  it('reports invalid company and experience references', () => {
    const resume = copy();
    resume.experiences[0].companyId = 'company-missing';
    resume.achievements[0].experienceId = 'experience-missing';
    const report = inspectResumeBase(resume, 'test.json', stamp);
    expect(report.errors.map((item) => item.code)).toEqual(
      expect.arrayContaining(['INVALID_COMPANY_REFERENCE', 'INVALID_EXPERIENCE_REFERENCE']),
    );
  });

  it('reports duplicate achievements and invalid contextual skill references', () => {
    const resume = copy();
    resume.achievements[1].approvedText.text = resume.achievements[0].approvedText.text;
    resume.skills[0].evidence.achievementIds = ['achievement-missing'];
    const report = inspectResumeBase(resume, 'test.json', stamp);
    expect(report.warnings.some((item) => item.code === 'DUPLICATE_ACHIEVEMENT_TEXT')).toBe(true);
    expect(report.errors.some((item) => item.code === 'INVALID_ACHIEVEMENT_REFERENCE')).toBe(true);
  });

  it('reports an experience without achievements', () => {
    const resume = copy();
    resume.achievements = resume.achievements.filter(
      (achievement) => achievement.experienceId !== resume.experiences[0].id,
    );
    const report = inspectResumeBase(resume, 'test.json', stamp);
    expect(report.warnings.some((item) => item.code === 'EXPERIENCE_WITHOUT_ACHIEVEMENTS')).toBe(true);
  });

  it('accepts a current experience with a null end date', () => {
    const report = inspectResumeBase(copy(), 'test.json', stamp);
    expect(report.errors.filter((item) => item.entityId === 'experience-alexandria')).toHaveLength(0);
  });

  it('reports an end date before the start date', () => {
    const resume = copy();
    resume.experiences[1].startDate = '2025-01';
    resume.experiences[1].endDate = '2024-01';
    const report = inspectResumeBase(resume, 'test.json', stamp);
    expect(report.errors.some((item) => item.code === 'INVALID_DATE_RANGE')).toBe(true);
  });

  it('reports overlapping periods as info, not as errors', () => {
    const report = inspectResumeBase(copy(), 'test.json', stamp);
    expect(report.info.filter((item) => item.code === 'OVERLAPPING_EXPERIENCES').length).toBeGreaterThan(0);
    expect(report.errors.some((item) => item.code === 'OVERLAPPING_EXPERIENCES')).toBe(false);
  });

  it('reports unverified content as an error', () => {
    const resume = copy();
    resume.profile.approvedSummaries[0].verified = false;
    const report = inspectResumeBase(resume, 'test.json', stamp);
    expect(report.errors.some((item) => item.code === 'UNVERIFIED_CONTENT')).toBe(true);
  });

  it('has no errors for the imported resume-base', () => {
    expect(currentCvReport.valid).toBe(true);
    expect(currentCvReport.errors).toHaveLength(0);
  });
});
