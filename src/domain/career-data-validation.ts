import { z } from 'zod';
import {
  AlexandriaValidationReportSchema,
  validateAlexandriaEnrichment,
} from './alexandria-enrichment-validation.ts';
import {
  ValidationOccurrenceSchema,
  ValidationReportSchema,
  validateResumeBase,
} from './validation-report.ts';
import {
  EditorialVariantValidationReportSchema,
  validateEditorialVariants,
} from './editorial-variant-validation.ts';
import {
  ResumeConfigurationValidationReportSchema,
  validateResumeConfigurations,
} from './resume-configuration-validation.ts';

const CareerDataSourceFilesSchema = z.object({
  currentCv: z.string().min(1),
  alexandriaEnrichment: z.string().min(1),
  alexandriaEditorialVariants: z.string().min(1),
  resumeProfiles: z.string().min(1),
  resumeVersions: z.string().min(1),
});

export const CareerDataValidationReportSchema = z.object({
  generatedAt: z.string().datetime({ offset: true }),
  sourceFiles: CareerDataSourceFilesSchema,
  valid: z.boolean(),
  currentCv: ValidationReportSchema,
  alexandriaEnrichment: AlexandriaValidationReportSchema,
  editorialVariants: EditorialVariantValidationReportSchema,
  resumeConfiguration: ResumeConfigurationValidationReportSchema,
  counts: z.object({
    factualAchievements: z.number().int().nonnegative(),
    responsibilities: z.number().int().nonnegative(),
    editorialVariants: z.number().int().nonnegative(),
    approvedVariants: z.number().int().nonnegative(),
    reviewedVariants: z.number().int().nonnegative(),
    publicVariants: z.number().int().nonnegative(),
    resumeProfiles: z.number().int().nonnegative(),
    resumeVersions: z.number().int().nonnegative(),
  }),
  errors: z.array(ValidationOccurrenceSchema),
  warnings: z.array(ValidationOccurrenceSchema),
  info: z.array(ValidationOccurrenceSchema),
});

export type CareerDataValidationReport = z.infer<typeof CareerDataValidationReportSchema>;

type CareerDataSourceFiles = {
  currentCv: string;
  alexandriaEnrichment: string;
  alexandriaEditorialVariants: string;
  resumeProfiles: string;
  resumeVersions: string;
};

const asOccurrence = (
  issue: { code: string; severity: 'error' | 'warning' | 'info'; message: string; entityType?: string; entityId?: string; relatedEntityIds?: string[] },
) => ({
  code: issue.code,
  severity: issue.severity,
  message: issue.message,
  ...(issue.entityType ? { entityType: issue.entityType } : {}),
  ...(issue.entityId ? { entityId: issue.entityId } : {}),
  ...(issue.relatedEntityIds ? { relatedEntityIds: issue.relatedEntityIds } : {}),
});

export function validateCareerData(
  resumeInput: unknown,
  enrichmentInput: unknown,
  variantsInput: unknown = undefined,
  sourceFiles: CareerDataSourceFiles = {
    currentCv: 'src/data/current-cv/resume-base.json',
    alexandriaEnrichment: 'src/data/current-cv/alexandria-enrichment.json',
    alexandriaEditorialVariants: 'src/data/current-cv/alexandria-editorial-variants.json',
    resumeProfiles: 'src/data/current-cv/resume-profiles.json',
    resumeVersions: 'src/data/current-cv/resume-versions.json',
  },
  generatedAt = new Date().toISOString(),
  profilesInput: unknown = undefined,
  versionsInput: unknown = undefined,
): CareerDataValidationReport {
  const currentCv = validateResumeBase(resumeInput, sourceFiles.currentCv, generatedAt);
  const alexandriaEnrichment = validateAlexandriaEnrichment(enrichmentInput, resumeInput);
  const editorialVariants = validateEditorialVariants(variantsInput, resumeInput, enrichmentInput);
  const resumeConfiguration = validateResumeConfigurations(profilesInput, versionsInput, resumeInput, enrichmentInput, variantsInput);
  const errors = [
    ...currentCv.errors,
    ...alexandriaEnrichment.errors.map(asOccurrence),
  ];
  const warnings = [
    ...currentCv.warnings,
    ...alexandriaEnrichment.warnings.map(asOccurrence),
  ];
  const info = [
    ...currentCv.info,
    ...alexandriaEnrichment.info.map(asOccurrence),
    ...editorialVariants.info.map(asOccurrence),
  ];

  const variantErrors = editorialVariants.errors.map(asOccurrence);
  const variantWarnings = editorialVariants.warnings.map(asOccurrence);
  errors.push(...variantErrors);
  warnings.push(...variantWarnings);
  errors.push(...resumeConfiguration.errors.map(asOccurrence));
  warnings.push(...resumeConfiguration.warnings.map(asOccurrence));
  info.push(...resumeConfiguration.info.map(asOccurrence));

  return CareerDataValidationReportSchema.parse({
    generatedAt,
    sourceFiles,
    valid: errors.length === 0,
    currentCv,
    alexandriaEnrichment,
    editorialVariants,
    resumeConfiguration,
    counts: {
      factualAchievements: currentCv.counts.achievements,
      responsibilities: alexandriaEnrichment.counts.responsibilities,
      editorialVariants: editorialVariants.counts.editorialVariants,
      approvedVariants: editorialVariants.counts.approvedVariants,
      reviewedVariants: editorialVariants.counts.reviewedVariants,
      publicVariants: editorialVariants.counts.publicVariants,
      resumeProfiles: Array.isArray(profilesInput) ? profilesInput.length : 0,
      resumeVersions: Array.isArray(versionsInput) ? versionsInput.length : 0,
    },
    errors,
    warnings,
    info,
  });
}
