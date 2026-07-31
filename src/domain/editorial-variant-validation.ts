import { z } from 'zod';
import {
  AlexandriaEditorialVariantsSchema,
  AlexandriaEnrichmentSchema,
  EditorialVariant,
  ResumeBaseSchema,
  ResumeBase,
  Responsibility,
  Achievement,
} from './schemas.ts';

export const EditorialVariantValidationIssueSchema = z.object({
  code: z.string().min(1),
  severity: z.enum(['error', 'warning', 'info']),
  message: z.string().min(1),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  relatedEntityIds: z.array(z.string()).optional(),
});

export const EditorialVariantValidationReportSchema = z.object({
  valid: z.boolean(),
  counts: z.object({
    editorialVariants: z.number().int().nonnegative(),
    reviewedVariants: z.number().int().nonnegative(),
    approvedVariants: z.number().int().nonnegative(),
    publicVariants: z.number().int().nonnegative(),
  }),
  errors: z.array(EditorialVariantValidationIssueSchema),
  warnings: z.array(EditorialVariantValidationIssueSchema),
  info: z.array(EditorialVariantValidationIssueSchema),
});

export type EditorialVariantValidationIssue = z.infer<typeof EditorialVariantValidationIssueSchema>;
export type EditorialVariantValidationReport = z.infer<typeof EditorialVariantValidationReportSchema>;

const normalized = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
const wordCount = (value: string) => value.trim().split(/\s+/).filter(Boolean).length;

const issue = (
  severity: EditorialVariantValidationIssue['severity'],
  code: string,
  message: string,
  entityId?: string,
  relatedEntityIds?: string[],
): EditorialVariantValidationIssue => ({
  code,
  severity,
  message,
  entityType: 'editorialVariant',
  ...(entityId ? { entityId } : {}),
  ...(relatedEntityIds ? { relatedEntityIds } : {}),
});

function fallbackAchievementReview(achievement: Achievement) {
  return {
    factuallyVerified: achievement.approvedText.verified,
    visibility: 'public',
  };
}

function sourceEntity(
  variant: EditorialVariant,
  resume: ResumeBase,
  enrichment: z.infer<typeof AlexandriaEnrichmentSchema>,
) {
  if (variant.sourceEntityType === 'responsibility') {
    return enrichment.responsibilities.find((item) => item.id === variant.sourceEntityId);
  }
  return [
    ...resume.achievements,
    ...enrichment.achievements,
  ].find((item) => item.id === variant.sourceEntityId);
}

function entityReview(entity: Achievement | Responsibility) {
  if ('approvedText' in entity) return entity.review ?? fallbackAchievementReview(entity);
  return entity.review;
}

function entityText(entity: Achievement | Responsibility) {
  return 'approvedText' in entity ? entity.approvedText.text : entity.text;
}

export function validateEditorialVariants(
  input: unknown,
  resumeInput: unknown,
  enrichmentInput: unknown,
): EditorialVariantValidationReport {
  const parsedVariants = AlexandriaEditorialVariantsSchema.safeParse(input);
  const parsedResume = ResumeBaseSchema.safeParse(resumeInput);
  const parsedEnrichment = AlexandriaEnrichmentSchema.safeParse(enrichmentInput);
  const errors: EditorialVariantValidationIssue[] = [];
  const warnings: EditorialVariantValidationIssue[] = [];
  const info: EditorialVariantValidationIssue[] = [];

  const schemaIssues = (parsed: { success: false; error: z.ZodError }, code: string) => {
    parsed.error.issues.forEach((item) => errors.push(issue('error', code, item.message)));
  };
  if (!parsedVariants.success) schemaIssues(parsedVariants, 'SCHEMA_VALIDATION_ERROR');
  if (!parsedResume.success) schemaIssues(parsedResume, 'BASE_SCHEMA_VALIDATION_ERROR');
  if (!parsedEnrichment.success) schemaIssues(parsedEnrichment, 'ENRICHMENT_SCHEMA_VALIDATION_ERROR');
  if (!parsedVariants.success || !parsedResume.success || !parsedEnrichment.success) {
    return EditorialVariantValidationReportSchema.parse({
      valid: false,
      counts: { editorialVariants: 0, reviewedVariants: 0, approvedVariants: 0, publicVariants: 0 },
      errors,
      warnings,
      info,
    });
  }

  const variants = parsedVariants.data;
  const resume = parsedResume.data;
  const enrichment = parsedEnrichment.data;
  const seenIds = new Set<string>();
  const skillIds = new Set(resume.skills.map((skill) => skill.id));
  const metrics = new Map(enrichment.metrics.map((metric) => [metric.id, metric]));
  const sourceExperience = new Set(resume.experiences.map((experience) => experience.id));

  if (!sourceExperience.has(variants.experienceId)) {
    errors.push(issue('error', 'INVALID_EXPERIENCE_REFERENCE', `Experiência das variantes inexistente: ${variants.experienceId}.`));
  }

  variants.variants.forEach((variant) => {
    if (seenIds.has(variant.id)) errors.push(issue('error', 'DUPLICATE_ID', `ID de variante duplicado: ${variant.id}.`, variant.id));
    seenIds.add(variant.id);

    const entity = sourceEntity(variant, resume, enrichment);
    const oppositeExists = variant.sourceEntityType === 'achievement'
      ? enrichment.responsibilities.some((item) => item.id === variant.sourceEntityId)
      : [...resume.achievements, ...enrichment.achievements].some((item) => item.id === variant.sourceEntityId);

    if (!entity) {
      errors.push(issue('error', 'INVALID_SOURCE_ENTITY_REFERENCE', `Entidade factual inexistente: ${variant.sourceEntityType}:${variant.sourceEntityId}.`, variant.id, [variant.sourceEntityId]));
    } else {
      if (entity.experienceId !== variants.experienceId) {
        errors.push(issue('error', 'INVALID_SOURCE_ENTITY_EXPERIENCE', `Entidade factual fora da experiência Alexandria: ${variant.sourceEntityId}.`, variant.id, [variant.sourceEntityId]));
      }
      const review = entityReview(entity);
      if (variant.review.factuallyVerified && !review.factuallyVerified) {
        errors.push(issue('error', 'UNVERIFIED_SOURCE_ENTITY', `Variante factualmente verificada aponta para entidade não verificada: ${variant.id}.`, variant.id, [variant.sourceEntityId]));
      }
      if (variant.review.editorialStatus === 'approved' && !variant.review.factuallyVerified) {
        errors.push(issue('error', 'APPROVED_UNVERIFIED_VARIANT', `Variante aprovada sem verificação factual: ${variant.id}.`, variant.id));
      }
      if (['internal', 'confidential'].includes(review.visibility)) {
        errors.push(issue('error', 'NON_PUBLIC_SOURCE_ENTITY', `Variante pública aponta para conteúdo ${review.visibility}: ${variant.id}.`, variant.id, [variant.sourceEntityId]));
      }
      if (normalized(variant.text) === normalized(entityText(entity))) {
        warnings.push(issue('warning', 'IDENTICAL_FACTUAL_TEXT', `Variante possui texto idêntico ao registro factual: ${variant.id}.`, variant.id, [variant.sourceEntityId]));
      }
      if ('technologies' in entity && entity.technologies.length > 4) {
        warnings.push(issue('warning', 'EXCESSIVE_TECHNOLOGIES', `Registro factual possui muitas tecnologias para uma única variante: ${variant.id}.`, variant.id, [variant.sourceEntityId]));
      }
      if (variant.review.factuallyVerified && variant.review.visibility === 'public' && review.visibility === 'generalized') {
        warnings.push(issue('warning', 'LIMITED_EDITORIAL_TRANSFORMATION', `Variante pública deriva de conteúdo generalized e requer revisão da transformação editorial: ${variant.id}.`, variant.id, [variant.sourceEntityId]));
      }
    }
    if (oppositeExists) errors.push(issue('error', 'SOURCE_ENTITY_TYPE_MISMATCH', `Tipo incompatível para a entidade factual: ${variant.sourceEntityType}:${variant.sourceEntityId}.`, variant.id, [variant.sourceEntityId]));

    variant.skillIds.forEach((skillId) => {
      if (!skillIds.has(skillId)) errors.push(issue('error', 'INVALID_SKILL_REFERENCE', `Skill inexistente: ${skillId}.`, variant.id, [skillId]));
    });
    variant.metricIds.forEach((metricId) => {
      const metric = metrics.get(metricId);
      if (!metric) {
        errors.push(issue('error', 'INVALID_METRIC_REFERENCE', `Métrica inexistente: ${metricId}.`, variant.id, [metricId]));
        return;
      }
      const text = normalized(variant.text);
      if (!text.includes(normalized(metric.displayValue)) || !text.includes(normalized(metric.subject))) {
        errors.push(issue('error', 'METRIC_SEMANTIC_MISMATCH', `Variante não preserva displayValue e subject da métrica ${metricId}: ${variant.id}.`, variant.id, [metricId]));
      }
      if (metric.qualifier === 'more-than' && !text.includes(normalized('mais de'))) {
        errors.push(issue('error', 'METRIC_QUALIFIER_MISMATCH', `Variante não preserva o qualificador more-than da métrica ${metricId}: ${variant.id}.`, variant.id, [metricId]));
      }
    });
    const count = wordCount(variant.text);
    if (count < 18 || count > 35) warnings.push(issue('warning', 'WORD_COUNT_OUT_OF_RANGE', `Variante possui ${count} palavras; faixa recomendada: 18 a 35.`, variant.id));
    if (variant.review.visibility === 'public' && variant.review.editorialStatus === 'draft') warnings.push(issue('warning', 'PUBLIC_VARIANT_IN_DRAFT', `Variante public em draft: ${variant.id}.`, variant.id));
    if (variant.review.editorialStatus === 'reviewed') warnings.push(issue('warning', 'REVIEWED_NOT_AUTOMATION_ELIGIBLE', `Variante reviewed ainda não é elegível para geração automática: ${variant.id}.`, variant.id));
  });

  const report = {
    valid: errors.length === 0,
    counts: {
      editorialVariants: variants.variants.length,
      reviewedVariants: variants.variants.filter((variant) => variant.review.editorialStatus === 'reviewed').length,
      approvedVariants: variants.variants.filter((variant) => variant.review.editorialStatus === 'approved').length,
      publicVariants: variants.variants.filter((variant) => variant.review.visibility === 'public').length,
    },
    errors,
    warnings,
    info,
  };
  return EditorialVariantValidationReportSchema.parse(report);
}
