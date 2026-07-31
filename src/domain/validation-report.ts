import { z } from 'zod';
import {
  ContentSourceSchema,
  ResumeBaseSchema,
  ResumeBase,
} from './schemas.ts';

export const ValidationSeveritySchema = z.enum(['error', 'warning', 'info']);

export const ValidationOccurrenceSchema = z.object({
  code: z.string().min(1),
  severity: ValidationSeveritySchema,
  message: z.string().min(1),
  entityType: z.string().min(1).optional(),
  entityId: z.string().min(1).optional(),
  relatedEntityIds: z.array(z.string().min(1)).optional(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export const ValidationCountsSchema = z.object({
  companies: z.number().int().nonnegative(),
  experiences: z.number().int().nonnegative(),
  achievements: z.number().int().nonnegative(),
  skills: z.number().int().nonnegative(),
  projects: z.number().int().nonnegative(),
  education: z.number().int().nonnegative(),
  languages: z.number().int().nonnegative(),
  approvedTitles: z.number().int().nonnegative(),
  approvedSummaries: z.number().int().nonnegative(),
});

export const ValidationRelationshipsSchema = z.object({
  companiesWithoutExperiences: z.array(z.string()),
  experiencesWithoutAchievements: z.array(z.string()),
  globalSkillsWithoutContext: z.array(z.string()),
  skillsWithContextualEvidence: z.array(z.string()),
  achievementsWithoutSkills: z.array(z.string()),
  independentProjects: z.array(z.string()),
  cycleDetection: z.literal('not-applicable-for-current-model'),
});

export const ValidationReportSchema = z.object({
  generatedAt: z.string().datetime({ offset: true }),
  sourceFile: z.string().min(1),
  valid: z.boolean(),
  counts: ValidationCountsSchema,
  errors: z.array(ValidationOccurrenceSchema),
  warnings: z.array(ValidationOccurrenceSchema),
  info: z.array(ValidationOccurrenceSchema),
  relationships: ValidationRelationshipsSchema,
  sources: z.array(ContentSourceSchema),
});

export type ValidationSeverity = z.infer<typeof ValidationSeveritySchema>;
export type ValidationOccurrence = z.infer<typeof ValidationOccurrenceSchema>;
export type ValidationCounts = z.infer<typeof ValidationCountsSchema>;
export type ValidationRelationships = z.infer<typeof ValidationRelationshipsSchema>;
export type ValidationReport = z.infer<typeof ValidationReportSchema>;

const emptyCounts = (): ValidationCounts => ({
  companies: 0,
  experiences: 0,
  achievements: 0,
  skills: 0,
  projects: 0,
  education: 0,
  languages: 0,
  approvedTitles: 0,
  approvedSummaries: 0,
});

const emptyRelationships = (): ValidationRelationships => ({
  companiesWithoutExperiences: [],
  experiencesWithoutAchievements: [],
  globalSkillsWithoutContext: [],
  skillsWithContextualEvidence: [],
  achievementsWithoutSkills: [],
  independentProjects: [],
  cycleDetection: 'not-applicable-for-current-model',
});

const sourceKey = (source: { type: string; reference?: string }) =>
  `${source.type}:${source.reference ?? ''}`;

const monthValue = (value: string) => {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return Number.NaN;
  return Number(match[1]) * 12 + Number(match[2]);
};

function addOccurrence(
  buckets: Pick<ValidationReport, 'errors' | 'warnings' | 'info'>,
  occurrence: ValidationOccurrence,
) {
  buckets[
    occurrence.severity === 'error'
      ? 'errors'
      : occurrence.severity === 'warning'
        ? 'warnings'
        : 'info'
  ].push(occurrence);
}

function addDuplicateIdIssues(
  buckets: Pick<ValidationReport, 'errors' | 'warnings' | 'info'>,
  entityType: string,
  records: Array<{ id: string }>,
) {
  const seen = new Set<string>();
  const reported = new Set<string>();
  records.forEach((record) => {
    if (seen.has(record.id) && !reported.has(record.id)) {
      addOccurrence(buckets, {
        code: 'DUPLICATE_ID',
        severity: 'error',
        message: `ID duplicado em ${entityType}: ${record.id}.`,
        entityType,
        entityId: record.id,
      });
      reported.add(record.id);
    }
    seen.add(record.id);
  });
}

function addUnverifiedIssue(
  buckets: Pick<ValidationReport, 'errors' | 'warnings' | 'info'>,
  entityType: string,
  entityId: string,
  text: string,
) {
  addOccurrence(buckets, {
    code: 'UNVERIFIED_CONTENT',
    severity: 'error',
    message: `Conteúdo não verificado em ${entityType}: ${text}.`,
    entityType,
    entityId,
  });
}

export function createSchemaErrorReport(
  sourceFile: string,
  issues: Array<{ path: PropertyKey[]; message: string }>,
  generatedAt = new Date().toISOString(),
): ValidationReport {
  const report = {
    generatedAt,
    sourceFile,
    valid: false,
    counts: emptyCounts(),
    errors: issues.map((issue) => ({
      code: issue.path[issue.path.length - 1] === 'id' ? 'EMPTY_ID' : 'SCHEMA_VALIDATION_ERROR',
      severity: 'error' as const,
      message: issue.message,
      details: { path: issue.path.map(String) },
    })),
    warnings: [],
    info: [],
    relationships: emptyRelationships(),
    sources: [],
  };
  return ValidationReportSchema.parse(report);
}

export function inspectResumeBase(
  resume: ResumeBase,
  sourceFile: string,
  generatedAt = new Date().toISOString(),
): ValidationReport {
  const buckets = { errors: [], warnings: [], info: [] } as Pick<
    ValidationReport,
    'errors' | 'warnings' | 'info'
  >;
  const counts: ValidationCounts = {
    companies: resume.companies.length,
    experiences: resume.experiences.length,
    achievements: resume.achievements.length,
    skills: resume.skills.length,
    projects: resume.projects.length,
    education: resume.education.length,
    languages: resume.languages.length,
    approvedTitles: resume.profile.approvedTitles.length,
    approvedSummaries: resume.profile.approvedSummaries.length,
  };
  const relationships = emptyRelationships();
  const companies = new Set(resume.companies.map((company) => company.id));
  const experiences = new Set(resume.experiences.map((experience) => experience.id));
  const achievements = new Set(resume.achievements.map((achievement) => achievement.id));

  addDuplicateIdIssues(buckets, 'companies', resume.companies);
  addDuplicateIdIssues(buckets, 'experiences', resume.experiences);
  addDuplicateIdIssues(buckets, 'achievements', resume.achievements);
  addDuplicateIdIssues(buckets, 'skills', resume.skills);
  addDuplicateIdIssues(buckets, 'projects', resume.projects);
  addDuplicateIdIssues(buckets, 'education', resume.education);
  addDuplicateIdIssues(buckets, 'languages', resume.languages);
  addDuplicateIdIssues(buckets, 'approvedTitles', resume.profile.approvedTitles);
  addDuplicateIdIssues(buckets, 'approvedSummaries', resume.profile.approvedSummaries);

  if (!resume.profile.approvedTitles.length)
    addOccurrence(buckets, { code: 'EMPTY_APPROVED_TITLES', severity: 'error', message: 'Não há títulos aprovados no perfil.', entityType: 'profile' });
  if (!resume.profile.approvedSummaries.length)
    addOccurrence(buckets, { code: 'EMPTY_APPROVED_SUMMARIES', severity: 'error', message: 'Não há resumos aprovados no perfil.', entityType: 'profile' });

  resume.experiences.forEach((experience) => {
    if (!companies.has(experience.companyId))
      addOccurrence(buckets, { code: 'INVALID_COMPANY_REFERENCE', severity: 'error', message: `Experiência aponta para empresa inexistente: ${experience.companyId}.`, entityType: 'experience', entityId: experience.id, relatedEntityIds: [experience.companyId] });
    const end = experience.endDate === null ? null : monthValue(experience.endDate);
    const start = monthValue(experience.startDate);
    if (experience.current && experience.endDate !== null)
      addOccurrence(buckets, { code: 'CURRENT_EXPERIENCE_HAS_END_DATE', severity: 'error', message: 'Experiência atual não pode possuir endDate.', entityType: 'experience', entityId: experience.id });
    if (!experience.current && experience.endDate === null)
      addOccurrence(buckets, { code: 'CLOSED_EXPERIENCE_WITHOUT_END_DATE', severity: 'error', message: 'Experiência encerrada deve possuir endDate.', entityType: 'experience', entityId: experience.id });
    if (end !== null && end < start)
      addOccurrence(buckets, { code: 'INVALID_DATE_RANGE', severity: 'error', message: 'A data final é anterior à data inicial.', entityType: 'experience', entityId: experience.id });
  });
  resume.education.forEach((education) => {
    if (education.startDate && education.endDate && monthValue(education.endDate) < monthValue(education.startDate))
      addOccurrence(buckets, { code: 'INVALID_DATE_RANGE', severity: 'error', message: 'A data final da formação é anterior à data inicial.', entityType: 'education', entityId: education.id });
  });

  resume.achievements.forEach((achievement) => {
    if (!experiences.has(achievement.experienceId))
      addOccurrence(buckets, { code: 'INVALID_EXPERIENCE_REFERENCE', severity: 'error', message: `Achievement aponta para experiência inexistente: ${achievement.experienceId}.`, entityType: 'achievement', entityId: achievement.id, relatedEntityIds: [achievement.experienceId] });
    if (!achievement.approvedText.verified)
      addUnverifiedIssue(buckets, 'achievement', achievement.id, achievement.approvedText.text);
  });

  resume.profile.approvedTitles.forEach((content) => {
    if (!content.verified) addUnverifiedIssue(buckets, 'approvedTitle', content.id, content.text);
  });
  resume.profile.approvedSummaries.forEach((content) => {
    if (!content.verified) addUnverifiedIssue(buckets, 'approvedSummary', content.id, content.text);
  });
  resume.experiences.forEach((experience) => experience.approvedDisplayTitles.forEach((content) => {
    if (!content.verified) addUnverifiedIssue(buckets, 'approvedDisplayTitle', experience.id, content.text);
  }));
  resume.projects.forEach((project) => {
    if (!project.description.verified) addUnverifiedIssue(buckets, 'project', project.id, project.description.text);
    project.achievementIds.forEach((achievementId) => {
      if (!achievements.has(achievementId))
        addOccurrence(buckets, { code: 'INVALID_ACHIEVEMENT_REFERENCE', severity: 'error', message: `Projeto aponta para achievement inexistente: ${achievementId}.`, entityType: 'project', entityId: project.id, relatedEntityIds: [achievementId] });
    });
  });

  resume.skills.forEach((skill) => skill.evidence.achievementIds.forEach((achievementId) => {
    if (!achievements.has(achievementId))
      addOccurrence(buckets, { code: 'INVALID_ACHIEVEMENT_REFERENCE', severity: 'error', message: `Skill aponta para achievement inexistente: ${achievementId}.`, entityType: 'skill', entityId: skill.id, relatedEntityIds: [achievementId] });
  }));

  const achievementIdsWithSkills = new Set(
    resume.skills.flatMap((skill) => skill.evidence.achievementIds),
  );
  resume.companies.forEach((company) => {
    if (!resume.experiences.some((experience) => experience.companyId === company.id)) {
      relationships.companiesWithoutExperiences.push(company.id);
      addOccurrence(buckets, { code: 'COMPANY_WITHOUT_EXPERIENCES', severity: 'info', message: `Empresa sem experiências: ${company.name}.`, entityType: 'company', entityId: company.id });
    }
  });
  resume.experiences.forEach((experience) => {
    if (!resume.achievements.some((achievement) => achievement.experienceId === experience.id)) {
      relationships.experiencesWithoutAchievements.push(experience.id);
      addOccurrence(buckets, { code: 'EXPERIENCE_WITHOUT_ACHIEVEMENTS', severity: 'warning', message: `Experiência sem achievements: ${experience.id}.`, entityType: 'experience', entityId: experience.id });
    }
  });
  resume.skills.forEach((skill) => {
    if (skill.evidence.global && !skill.evidence.achievementIds.length) {
      relationships.globalSkillsWithoutContext.push(skill.id);
      addOccurrence(buckets, { code: 'GLOBAL_SKILL_WITHOUT_CONTEXTUAL_EVIDENCE', severity: 'info', message: `Skill somente global: ${skill.displayName}.`, entityType: 'skill', entityId: skill.id });
    }
    if (skill.evidence.achievementIds.length) relationships.skillsWithContextualEvidence.push(skill.id);
  });
  resume.achievements.forEach((achievement) => {
    if (!achievementIdsWithSkills.has(achievement.id)) {
      relationships.achievementsWithoutSkills.push(achievement.id);
      addOccurrence(buckets, { code: 'ACHIEVEMENT_WITHOUT_SKILLS', severity: 'info', message: `Achievement sem skill contextual associada: ${achievement.id}.`, entityType: 'achievement', entityId: achievement.id });
    }
  });
  resume.projects.forEach((project) => {
    if (!project.achievementIds.length) {
      relationships.independentProjects.push(project.id);
      addOccurrence(buckets, { code: 'INDEPENDENT_PROJECT', severity: 'info', message: `Projeto independente sem empresa ou experiência associada: ${project.id}.`, entityType: 'project', entityId: project.id });
    }
  });

  const skillNames = new Map<string, string>();
  resume.skills.forEach((skill) => [skill.displayName, ...skill.aliases].forEach((name) => {
    const normalized = name.toLocaleLowerCase('pt-BR').trim();
    const previous = skillNames.get(normalized);
    if (previous && previous !== skill.id)
      addOccurrence(buckets, { code: 'DUPLICATE_SKILL_NAME_OR_ALIAS', severity: 'warning', message: `Nome ou alias de skill repetido: ${name}.`, entityType: 'skill', entityId: skill.id, relatedEntityIds: [previous] });
    else skillNames.set(normalized, skill.id);
  }));

  const achievementTexts = new Map<string, string>();
  resume.achievements.forEach((achievement) => {
    const previous = achievementTexts.get(achievement.approvedText.text);
    if (previous) addOccurrence(buckets, { code: 'DUPLICATE_ACHIEVEMENT_TEXT', severity: 'warning', message: 'Achievements possuem textos idênticos.', entityType: 'achievement', entityId: achievement.id, relatedEntityIds: [previous] });
    else achievementTexts.set(achievement.approvedText.text, achievement.id);
  });
  resume.projects.forEach((project) => {
    const matchingAchievement = resume.achievements.find((achievement) => achievement.approvedText.text === project.description.text);
    if (matchingAchievement) addOccurrence(buckets, { code: 'DUPLICATE_PROJECT_ACHIEVEMENT_TEXT', severity: 'warning', message: 'Projeto possui descrição idêntica a um achievement.', entityType: 'project', entityId: project.id, relatedEntityIds: [matchingAchievement.id] });
  });

  for (let index = 0; index < resume.experiences.length; index += 1) {
    for (let next = index + 1; next < resume.experiences.length; next += 1) {
      const first = resume.experiences[index];
      const second = resume.experiences[next];
      const firstEnd = first.endDate === null ? Number.POSITIVE_INFINITY : monthValue(first.endDate);
      const secondEnd = second.endDate === null ? Number.POSITIVE_INFINITY : monthValue(second.endDate);
      if (monthValue(first.startDate) <= secondEnd && monthValue(second.startDate) <= firstEnd)
        addOccurrence(buckets, { code: 'OVERLAPPING_EXPERIENCES', severity: 'info', message: `Experiências sobrepostas: ${first.id} e ${second.id}.`, entityType: 'experience', entityId: first.id, relatedEntityIds: [second.id] });
    }
  }

  const sources = new Map<string, ResumeBase['source']>();
  const collectSource = (source: ResumeBase['source']) => sources.set(sourceKey(source), source);
  const collectContent = (content: { source: ResumeBase['source'] }) => collectSource(content.source);
  collectSource(resume.source);
  collectSource(resume.profile.source);
  resume.profile.links.forEach(collectContent);
  resume.profile.approvedTitles.forEach(collectContent);
  resume.profile.approvedSummaries.forEach(collectContent);
  resume.companies.forEach((company) => collectSource(company.source));
  resume.experiences.forEach((experience) => { collectSource(experience.source); experience.approvedDisplayTitles.forEach(collectContent); });
  resume.achievements.forEach((achievement) => { collectSource(achievement.source); collectContent(achievement.approvedText); });
  resume.skills.forEach((skill) => collectSource(skill.source));
  resume.projects.forEach((project) => { collectSource(project.source); collectContent(project.description); });
  resume.education.forEach((item) => collectSource(item.source));
  resume.languages.forEach((item) => collectSource(item.source));

  const report = {
    generatedAt,
    sourceFile,
    valid: buckets.errors.length === 0,
    counts,
    errors: buckets.errors,
    warnings: buckets.warnings,
    info: buckets.info,
    relationships,
    sources: Array.from(sources.values()),
  };
  return ValidationReportSchema.parse(report);
}

export function validateResumeBase(
  input: unknown,
  sourceFile: string,
  generatedAt = new Date().toISOString(),
): ValidationReport {
  const parsed = ResumeBaseSchema.safeParse(input);
  if (!parsed.success)
    return createSchemaErrorReport(sourceFile, parsed.error.issues, generatedAt);
  return inspectResumeBase(parsed.data, sourceFile, generatedAt);
}
