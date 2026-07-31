import { z } from 'zod';
import {
  AlexandriaEnrichmentSchema,
  ResumeBaseSchema,
  ResumeBase,
} from './schemas.ts';

export const AlexandriaValidationIssueSchema = z.object({
  code: z.string().min(1),
  severity: z.enum(['error', 'warning', 'info']),
  message: z.string().min(1),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  relatedEntityIds: z.array(z.string()).optional(),
});

export const AlexandriaValidationReportSchema = z.object({
  valid: z.boolean(),
  counts: z.object({
    initiatives: z.number().int().nonnegative(),
    responsibilities: z.number().int().nonnegative(),
    achievements: z.number().int().nonnegative(),
    metrics: z.number().int().nonnegative(),
    internalNotes: z.number().int().nonnegative(),
  }),
  errors: z.array(AlexandriaValidationIssueSchema),
  warnings: z.array(AlexandriaValidationIssueSchema),
  info: z.array(AlexandriaValidationIssueSchema),
  reviewSummary: z.object({
    public: z.array(z.string()),
    generalized: z.array(z.string()),
    internal: z.array(z.string()),
    confidential: z.array(z.string()),
    factuallyVerifiedDraft: z.array(z.string()),
  }),
});

export type AlexandriaValidationIssue = z.infer<typeof AlexandriaValidationIssueSchema>;
export type AlexandriaValidationReport = z.infer<typeof AlexandriaValidationReportSchema>;

type ReviewSummary = {
  public: string[];
  generalized: string[];
  internal: string[];
  confidential: string[];
  factuallyVerifiedDraft: string[];
};

const emptyReviewSummary = (): ReviewSummary => ({
  public: [],
  generalized: [],
  internal: [],
  confidential: [],
  factuallyVerifiedDraft: [],
});

export function validateAlexandriaEnrichment(
  input: unknown,
  resumeInput: unknown,
): AlexandriaValidationReport {
  const parsedEnrichment = AlexandriaEnrichmentSchema.safeParse(input);
  const parsedResume = ResumeBaseSchema.safeParse(resumeInput);
  const errors: AlexandriaValidationIssue[] = [];
  const warnings: AlexandriaValidationIssue[] = [];
  const info: AlexandriaValidationIssue[] = [];
  const reviewSummary = emptyReviewSummary();

  const add = (
    bucket: AlexandriaValidationIssue[],
    code: string,
    message: string,
    entityType?: string,
    entityId?: string,
    relatedEntityIds?: string[],
  ) => bucket.push({ code, severity: bucket === errors ? 'error' : bucket === warnings ? 'warning' : 'info', message, entityType, entityId, relatedEntityIds });

  if (!parsedEnrichment.success) {
    parsedEnrichment.error.issues.forEach((issue) => add(errors, 'SCHEMA_VALIDATION_ERROR', issue.message));
  }
  if (!parsedResume.success) {
    parsedResume.error.issues.forEach((issue) => add(errors, 'BASE_SCHEMA_VALIDATION_ERROR', issue.message));
  }
  if (!parsedEnrichment.success || !parsedResume.success) {
    return AlexandriaValidationReportSchema.parse({
      valid: false,
      counts: { initiatives: 0, responsibilities: 0, achievements: 0, metrics: 0, internalNotes: 0 },
      errors,
      warnings,
      info,
      reviewSummary,
    });
  }

  const enrichment = parsedEnrichment.data;
  const resume: ResumeBase = parsedResume.data;
  const currentAchievements = new Map(resume.achievements.map((item) => [item.id, item]));
  const responsibilities = new Map(enrichment.responsibilities.map((item) => [item.id, item]));
  const achievements = new Map(enrichment.achievements.map((item) => [item.id, item]));
  const initiatives = new Map(enrichment.initiatives.map((item) => [item.id, item]));
  const metrics = new Map(enrichment.metrics.map((item) => [item.id, item]));
  const internalNotes = new Map(enrichment.internalNotes.map((item) => [item.id, item]));
  const experiences = new Set(resume.experiences.map((item) => item.id));
  const currentTexts = new Map(resume.achievements.map((item) => [item.approvedText.text, item.id]));

  const checkUnique = (type: string, records: Array<{ id: string }>) => {
    const seen = new Set<string>();
    records.forEach((record) => {
      if (seen.has(record.id)) add(errors, 'DUPLICATE_ID', `ID duplicado em ${type}: ${record.id}.`, type, record.id);
      seen.add(record.id);
    });
  };
  checkUnique('responsibility', enrichment.responsibilities);
  checkUnique('achievement', enrichment.achievements);
  checkUnique('initiative', enrichment.initiatives);
  checkUnique('metric', enrichment.metrics);
  checkUnique('internalNote', enrichment.internalNotes);

  if (!experiences.has(enrichment.experienceId)) add(errors, 'INVALID_EXPERIENCE_REFERENCE', `Experiência de enriquecimento inexistente: ${enrichment.experienceId}.`, 'enrichment', enrichment.experienceId);

  const inspectReview = (entityType: string, entityId: string, review: { factuallyVerified: boolean; editorialStatus: string; confidence: string; visibility: string }) => {
    reviewSummary[review.visibility as keyof typeof reviewSummary].push(`${entityType}:${entityId}`);
    if (review.factuallyVerified && review.editorialStatus === 'draft') reviewSummary.factuallyVerifiedDraft.push(`${entityType}:${entityId}`);
    if (!review.factuallyVerified) add(errors, 'UNVERIFIED_CONTENT', `Conteúdo factualmente não verificado: ${entityType}:${entityId}.`, entityType, entityId);
    if (review.visibility === 'public' && review.editorialStatus === 'draft') add(warnings, 'PUBLIC_CONTENT_IN_DRAFT', `Conteúdo public em draft: ${entityType}:${entityId}.`, entityType, entityId);
    if (review.visibility === 'confidential' && ['reviewed', 'approved'].includes(review.editorialStatus)) add(errors, 'CONFIDENTIAL_CONTENT_PUBLICABLE', `Conteúdo confidential não pode estar aprovado para publicação: ${entityType}:${entityId}.`, entityType, entityId);
  };

  enrichment.responsibilities.forEach((responsibility) => {
    if (!experiences.has(responsibility.experienceId)) add(errors, 'INVALID_EXPERIENCE_REFERENCE', `Responsibility aponta para experiência inexistente: ${responsibility.experienceId}.`, 'responsibility', responsibility.id, [responsibility.experienceId]);
    inspectReview('responsibility', responsibility.id, responsibility.review);
  });
  enrichment.achievements.forEach((achievement) => {
    if (currentAchievements.has(achievement.id)) add(errors, 'DUPLICATE_CURRENT_ACHIEVEMENT_ID', `Achievement novo reutiliza ID de current-cv: ${achievement.id}.`, 'achievement', achievement.id);
    if (currentTexts.has(achievement.approvedText.text)) add(errors, 'DUPLICATE_ACHIEVEMENT_TEXT', `Achievement novo possui texto idêntico ao current-cv: ${achievement.id}.`, 'achievement', achievement.id, [currentTexts.get(achievement.approvedText.text)!]);
    achievement.relatedAchievementIds?.forEach((id) => {
      if (!currentAchievements.has(id) && !achievements.has(id)) add(errors, 'INVALID_ACHIEVEMENT_REFERENCE', `Achievement relacionado inexistente: ${id}.`, 'achievement', achievement.id, [id]);
      else if (currentAchievements.has(id)) add(warnings, 'DETAILS_CURRENT_ACHIEVEMENT', `Achievement novo detalha um achievement current-cv: ${achievement.id}.`, 'achievement', achievement.id, [id]);
    });
    achievement.initiativeIds?.forEach((id) => { if (!initiatives.has(id)) add(errors, 'INVALID_INITIATIVE_REFERENCE', `Initiative inexistente: ${id}.`, 'achievement', achievement.id, [id]); });
    achievement.metricIds?.forEach((id) => { if (!metrics.has(id)) add(errors, 'INVALID_METRIC_REFERENCE', `Métrica inexistente: ${id}.`, 'achievement', achievement.id, [id]); });
    inspectReview('achievement', achievement.id, achievement.review ?? { factuallyVerified: achievement.approvedText.verified, editorialStatus: 'draft', confidence: 'high', visibility: 'generalized' });
  });
  enrichment.initiatives.forEach((initiative) => {
    if (!experiences.has(initiative.experienceId)) add(errors, 'INVALID_EXPERIENCE_REFERENCE', `Initiative aponta para experiência inexistente: ${initiative.experienceId}.`, 'initiative', initiative.id, [initiative.experienceId]);
    if (!initiative.responsibilityIds.length && !initiative.achievementIds.length) add(errors, 'EMPTY_INITIATIVE_RELATIONS', `Initiative sem responsibility e sem achievement: ${initiative.id}.`, 'initiative', initiative.id);
    initiative.responsibilityIds.forEach((id) => { if (!responsibilities.has(id)) add(errors, 'INVALID_RESPONSIBILITY_REFERENCE', `Responsibility inexistente: ${id}.`, 'initiative', initiative.id, [id]); });
    initiative.achievementIds.forEach((id) => { if (!currentAchievements.has(id) && !achievements.has(id)) add(errors, 'INVALID_ACHIEVEMENT_REFERENCE', `Achievement inexistente: ${id}.`, 'initiative', initiative.id, [id]); });
    initiative.metricIds?.forEach((id) => { if (!metrics.has(id)) add(errors, 'INVALID_METRIC_REFERENCE', `Métrica inexistente: ${id}.`, 'initiative', initiative.id, [id]); });
    initiative.internalNoteIds.forEach((id) => { if (!internalNotes.has(id)) add(errors, 'INVALID_INTERNAL_NOTE_REFERENCE', `InternalNote inexistente: ${id}.`, 'initiative', initiative.id, [id]); });
    inspectReview('initiative', initiative.id, initiative.review);
  });
  enrichment.metrics.forEach((metric) => inspectReview('metric', metric.id, metric.review));
  enrichment.internalNotes.forEach((note) => {
    if (!experiences.has(note.experienceId)) add(errors, 'INVALID_EXPERIENCE_REFERENCE', `InternalNote aponta para experiência inexistente: ${note.experienceId}.`, 'internalNote', note.id, [note.experienceId]);
    if (note.initiativeId && !initiatives.has(note.initiativeId)) add(errors, 'INVALID_INITIATIVE_REFERENCE', `InternalNote aponta para initiative inexistente: ${note.initiativeId}.`, 'internalNote', note.id, [note.initiativeId]);
    inspectReview('internalNote', note.id, note.review);
  });

  resume.skills.forEach((skill) => skill.evidence.responsibilityIds?.forEach((id) => {
    if (!responsibilities.has(id)) add(errors, 'INVALID_RESPONSIBILITY_REFERENCE', `Skill aponta para responsibility inexistente: ${id}.`, 'skill', skill.id, [id]);
  }));

  return AlexandriaValidationReportSchema.parse({
    valid: errors.length === 0,
    counts: {
      initiatives: enrichment.initiatives.length,
      responsibilities: enrichment.responsibilities.length,
      achievements: enrichment.achievements.length,
      metrics: enrichment.metrics.length,
      internalNotes: enrichment.internalNotes.length,
    },
    errors,
    warnings,
    info,
    reviewSummary,
  });
}
