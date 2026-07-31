import { z } from 'zod';
import {
  AlexandriaEditorialVariantsSchema,
  AlexandriaEnrichmentSchema,
  ResumeBaseSchema,
  ResumeProfilesSchema,
  ResumeVersionsSchema,
} from './schemas.ts';

export const ResumeConfigurationIssueSchema = z.object({
  code: z.string().min(1),
  severity: z.enum(['error', 'warning', 'info']),
  message: z.string().min(1),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
});

export const ResumeConfigurationValidationReportSchema = z.object({
  valid: z.boolean(),
  errors: z.array(ResumeConfigurationIssueSchema),
  warnings: z.array(ResumeConfigurationIssueSchema),
  info: z.array(ResumeConfigurationIssueSchema),
});

export type ResumeConfigurationValidationReport = z.infer<typeof ResumeConfigurationValidationReportSchema>;

export function validateResumeConfigurations(
  profilesInput: unknown,
  versionsInput: unknown,
  resumeInput: unknown,
  enrichmentInput: unknown,
  variantsInput: unknown,
): ResumeConfigurationValidationReport {
  const profilesParsed = ResumeProfilesSchema.safeParse(profilesInput);
  const versionsParsed = ResumeVersionsSchema.safeParse(versionsInput);
  const resumeParsed = ResumeBaseSchema.safeParse(resumeInput);
  const enrichmentParsed = AlexandriaEnrichmentSchema.safeParse(enrichmentInput);
  const variantsParsed = AlexandriaEditorialVariantsSchema.safeParse(variantsInput);
  const errors: ResumeConfigurationReportIssue[] = [];
  const warnings: ResumeConfigurationReportIssue[] = [];
  const info: ResumeConfigurationReportIssue[] = [];
  const add = (bucket: ResumeConfigurationReportIssue[], code: string, message: string, entityType?: string, entityId?: string) => bucket.push({ code, severity: bucket === errors ? 'error' : bucket === warnings ? 'warning' : 'info', message, entityType, entityId });
  type ResumeConfigurationReportIssue = z.infer<typeof ResumeConfigurationIssueSchema>;

  for (const [parsed, code] of [[profilesParsed, 'PROFILE_SCHEMA_ERROR'], [versionsParsed, 'VERSION_SCHEMA_ERROR'], [resumeParsed, 'BASE_SCHEMA_ERROR'], [enrichmentParsed, 'ENRICHMENT_SCHEMA_ERROR'], [variantsParsed, 'VARIANTS_SCHEMA_ERROR']] as const) {
    if (!parsed.success) parsed.error.issues.forEach((item) => add(errors, code, item.message));
  }
  if (!profilesParsed.success || !versionsParsed.success || !resumeParsed.success || !enrichmentParsed.success || !variantsParsed.success) {
    return { valid: false, errors, warnings, info };
  }

  const profiles = new Map(profilesParsed.data.map((profile) => [profile.id, profile]));
  const versions = versionsParsed.data;
  const resume = resumeParsed.data;
  const variants = variantsParsed.data.variants;
  const variantMap = new Map(variants.map((variant) => [variant.id, variant]));
  const skills = new Set(resume.skills.map((skill) => skill.id));
  const projects = new Set(resume.projects.map((project) => project.id));
  const education = new Set(resume.education.map((item) => item.id));
  const languages = new Set(resume.languages.map((item) => item.id));
  const entityExperience = new Map([
    ...resume.achievements.map((item) => [item.id, item.experienceId] as const),
    ...enrichmentParsed.data.achievements.map((item) => [item.id, item.experienceId] as const),
    ...enrichmentParsed.data.responsibilities.map((item) => [item.id, item.experienceId] as const),
  ]);
  const seenVersions = new Set<string>();
  versions.forEach((version) => {
    if (seenVersions.has(version.id)) add(errors, 'DUPLICATE_VERSION_ID', `Versão duplicada: ${version.id}.`, 'resumeVersion', version.id);
    seenVersions.add(version.id);
    const profile = profiles.get(version.profileId);
    if (!profile) add(errors, 'INVALID_PROFILE_REFERENCE', `Perfil inexistente: ${version.profileId}.`, 'resumeVersion', version.id);
    version.selectedVariantIds.forEach((id) => {
      const variant = variantMap.get(id);
      if (!variant) {
        add(errors, 'INVALID_VARIANT_REFERENCE', `Variante inexistente: ${id}.`, 'resumeVersion', version.id);
      } else if (version.status === 'ready' && (variant.review.editorialStatus !== 'approved' || variant.review.visibility !== 'public')) {
        add(errors, 'INELIGIBLE_VARIANT_FOR_READY_VERSION', `Variante não aprovada/publica em versão ready: ${id}.`, 'resumeVersion', version.id);
      }
    });
    version.selectedSkillIds.forEach((id) => { if (!skills.has(id)) add(errors, 'INVALID_SKILL_REFERENCE', `Skill inexistente: ${id}.`, 'resumeVersion', version.id); });
    version.selectedProjectIds.forEach((id) => { if (!projects.has(id)) add(errors, 'INVALID_PROJECT_REFERENCE', `Projeto inexistente: ${id}.`, 'resumeVersion', version.id); });
    version.selectedEducationIds.forEach((id) => { if (!education.has(id)) add(errors, 'INVALID_EDUCATION_REFERENCE', `Formação inexistente: ${id}.`, 'resumeVersion', version.id); });
    version.selectedLanguageIds.forEach((id) => { if (!languages.has(id)) add(errors, 'INVALID_LANGUAGE_REFERENCE', `Idioma inexistente: ${id}.`, 'resumeVersion', version.id); });
    if (profile) {
      const byExperience = new Map<string, number>();
      version.selectedVariantIds.forEach((id) => {
        const variant = variantMap.get(id);
        if (!variant) return;
        const experienceId = entityExperience.get(variant.sourceEntityId) ?? variant.sourceEntityId;
        const count = (byExperience.get(experienceId) ?? 0) + 1;
        byExperience.set(experienceId, count);
      });
      if (version.selectedVariantIds.length > profile.maxTotalBullets) add(errors, 'MAX_TOTAL_BULLETS_EXCEEDED', `Versão excede o limite total de bullets: ${version.id}.`, 'resumeVersion', version.id);
      byExperience.forEach((count) => {
        if (count > profile.maxBulletsPerExperience) add(errors, 'MAX_EXPERIENCE_BULLETS_EXCEEDED', `Versão excede o limite de bullets por experiência: ${version.id}.`, 'resumeVersion', version.id);
      });
    }
    if (version.status === 'ready' && version.selectedVariantIds.length === 0) add(errors, 'READY_VERSION_WITHOUT_CONTENT', `Versão ready sem variantes: ${version.id}.`, 'resumeVersion', version.id);
    if (new Set(version.selectedVariantIds).size !== version.selectedVariantIds.length) add(errors, 'DUPLICATE_VARIANT_REFERENCE', `Versão possui variantes duplicadas: ${version.id}.`, 'resumeVersion', version.id);
  });
  return ResumeConfigurationValidationReportSchema.parse({ valid: errors.length === 0, errors, warnings, info });
}
