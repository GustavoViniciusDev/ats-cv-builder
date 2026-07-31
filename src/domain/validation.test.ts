import { describe, expect, it } from 'vitest';
import { JobProfile, PersonProfile } from './schemas';
import { validateResume } from './validation';

const source = { type: 'manual' as const, reference: 'test' };
const approved = (text: string, id = 'test-content') => ({ id, text, verified: true, source });
const profile: PersonProfile = {
  name: 'Ana',
  location: 'São Paulo',
  email: 'ana@example.com',
  links: [],
  approvedTitles: [approved('Desenvolvedora')],
  approvedSummaries: [approved('Resumo')],
  source,
};
const companies = [{ id: 'company-acme', name: 'Acme', source }];
const experiences = [{
  id: 'experience-acme',
  companyId: 'company-acme',
  officialTitle: 'Dev',
  approvedDisplayTitles: [approved('Desenvolvedora')],
  startDate: '2020-01',
  endDate: null,
  current: true,
  source,
}];
const achievements = [{
  id: 'achievement-acme',
  experienceId: 'experience-acme',
  approvedText: approved('Entrega verificada'),
  tags: [],
  technologies: [],
  competencies: [],
  sectors: [],
  senioritySignals: [],
  source,
}];
const skills = [{
  id: 'skill-typescript',
  displayName: 'TypeScript',
  aliases: [],
  category: 'Tech',
  evidence: { global: true, achievementIds: ['achievement-acme'] },
  source,
}];
const job: JobProfile = {
  company: 'Acme',
  jobTitle: 'Dev',
  targetTitle: 'Dev',
  language: 'pt-BR',
  requiredKeywords: ['TypeScript'],
  desiredKeywords: [],
  forbiddenKeywords: [],
  selectedAchievementIds: ['achievement-acme'],
  selectedProjectIds: [],
  skillOrder: ['skill-typescript'],
  sectionOrder: ['experience'],
  maxPages: 2,
};

describe('resume validation', () => {
  it('reports unknown achievement ids', () =>
    expect(
      validateResume(profile, companies, experiences, achievements, skills, [], {
        ...job,
        selectedAchievementIds: ['missing'],
      }).some((result) => result.code === 'unknown-achievement'),
    ).toBe(true));

  it('keeps verified content valid', () =>
    expect(
      validateResume(profile, companies, experiences, achievements, skills, [], job).filter(
        (result) => result.severity === 'error',
      ),
    ).toHaveLength(0));
});
