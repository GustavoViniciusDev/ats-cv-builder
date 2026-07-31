import {
  AchievementSchema,
  CompanySchema,
  ExperienceSchema,
  PersonProfileSchema,
  ProjectSchema,
  SkillSchema,
} from '../domain/schemas';

const source = { type: 'manual', reference: 'demo' } as const;
const approved = (text: string, id?: string) => ({
  ...(id ? { id } : {}),
  text,
  verified: true,
  source,
});

export const profile = PersonProfileSchema.parse({
  name: 'Ana Souza',
  location: 'São Paulo, SP',
  email: 'ana.souza@example.com',
  phone: '(11) 99999-0000',
  links: [
    { label: 'example.com', url: 'https://example.com', source },
    { label: 'github.com/example', url: 'https://github.com/example', source },
    {
      label: 'linkedin.com/in/example',
      url: 'https://linkedin.com/in/example',
      source,
    },
  ],
  approvedTitles: [approved('Desenvolvedora de Software', 'approved-title-primary')],
  approvedSummaries: [
    approved(
      'Desenvolvedora de software com experiência registrada em produtos digitais e entrega de soluções web.',
      'approved-summary-primary',
    ),
  ],
  source,
});

export const companies = CompanySchema.array().parse([
  { id: 'company-acme', name: 'Acme Tecnologia', source },
]);

export const experiences = ExperienceSchema.array().parse([
  {
    id: 'experience-acme',
    companyId: 'company-acme',
    officialTitle: 'Desenvolvedora de Software',
    approvedDisplayTitles: [approved('Desenvolvedora de Software')],
    startDate: '2021-01',
    endDate: null,
    current: true,
    source,
  },
]);

export const achievements = AchievementSchema.array().parse([
  {
    id: 'achievement-acme-platform',
    experienceId: 'experience-acme',
    approvedText: approved(
      'Implementei funcionalidades de uma plataforma web com foco em qualidade e manutenção do código.',
    ),
    tags: ['web'],
    technologies: ['TypeScript'],
    competencies: ['desenvolvimento'],
    sectors: ['tecnologia'],
    senioritySignals: [],
    source,
  },
]);

export const skills = SkillSchema.array().parse([
  {
    id: 'skill-typescript',
    displayName: 'TypeScript',
    aliases: ['TS'],
    category: 'Linguagens',
    evidence: { global: true, achievementIds: ['achievement-acme-platform'] },
    source,
  },
  {
    id: 'skill-react',
    displayName: 'React',
    aliases: [],
    category: 'Frontend',
    evidence: { global: true, achievementIds: ['achievement-acme-platform'] },
    source,
  },
]);

export const projects = ProjectSchema.array().parse([]);
