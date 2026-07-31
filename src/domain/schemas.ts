import { z } from 'zod';

const nonEmptyString = z.string().trim().min(1);
const url = z.string().url();

export const SourceTypeSchema = z.enum([
  'current-cv',
  'user-confirmed',
  'portfolio',
  'linkedin',
  'project-documentation',
  'manual',
]);

export const ContentSourceSchema = z.object({
  type: SourceTypeSchema,
  reference: nonEmptyString.optional(),
});

export const EditorialVariantSourceEntityTypeSchema = z.enum(['achievement', 'responsibility']);
export const EditorialVariantLanguageSchema = z.literal('pt-BR');
export const EditorialVariantPurposeSchema = z.literal('resume-bullet');
export const ProfileTagSchema = z.enum([
  'backend',
  'fullstack',
  'nodejs',
  'typescript',
  'php',
  'laravel',
  'api',
  'integrations',
  'databases',
  'frontend',
  'software-architecture',
  'legacy-modernization',
  'fintech',
]);

export const ReviewMetadataSchema = z.object({
  factuallyVerified: z.boolean(),
  editorialStatus: z.enum(['draft', 'reviewed', 'approved', 'rejected']),
  confidence: z.enum(['high', 'medium', 'low']),
  visibility: z.enum(['public', 'generalized', 'internal', 'confidential']),
});

export const SenioritySignalSchema = z.enum([
  'architectural-decision-participation',
  'legacy-system-analysis',
  'cross-system-impact-analysis',
  'business-rule-clarification',
  'complex-demand-decomposition',
  'critical-system-maintenance',
  'external-integration-design',
]);

export const ApprovedContentSchema = z.object({
  text: nonEmptyString,
  verified: z.boolean(),
  source: ContentSourceSchema,
});

export const ApprovedProfileContentSchema = ApprovedContentSchema.extend({
  id: nonEmptyString,
});

export const ProfileLinkSchema = z.object({
  label: nonEmptyString,
  url: url,
  source: ContentSourceSchema,
});

export const SectionIdSchema = z.enum([
  'summary',
  'skills',
  'experience',
  'projects',
  'education',
  'languages',
]);

export const PersonProfileSchema = z.object({
  name: nonEmptyString,
  location: nonEmptyString,
  email: z.string().email(),
  phone: z.string().trim().optional(),
  links: z.array(ProfileLinkSchema),
  approvedTitles: z.array(ApprovedProfileContentSchema),
  approvedSummaries: z.array(ApprovedProfileContentSchema),
  source: ContentSourceSchema,
});

export const CompanySchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  source: ContentSourceSchema,
});

export const ExperienceSchema = z.object({
  id: nonEmptyString,
  companyId: nonEmptyString,
  officialTitle: nonEmptyString,
  approvedDisplayTitles: z.array(ApprovedContentSchema),
  startDate: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  endDate: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).nullable(),
  current: z.boolean(),
  source: ContentSourceSchema,
});

export const AchievementSchema = z.object({
  id: nonEmptyString,
  experienceId: nonEmptyString,
  approvedText: ApprovedContentSchema,
  tags: z.array(nonEmptyString),
  technologies: z.array(nonEmptyString),
  competencies: z.array(nonEmptyString),
  sectors: z.array(nonEmptyString),
  senioritySignals: z.array(nonEmptyString),
  relatedAchievementIds: z.array(nonEmptyString).optional(),
  initiativeIds: z.array(nonEmptyString).optional(),
  metricIds: z.array(nonEmptyString).optional(),
  review: ReviewMetadataSchema.optional(),
  source: ContentSourceSchema,
});

export const SkillEvidenceSchema = z.object({
  global: z.boolean(),
  achievementIds: z.array(nonEmptyString),
  responsibilityIds: z.array(nonEmptyString).optional(),
});

export const SkillSchema = z.object({
  id: nonEmptyString,
  displayName: nonEmptyString,
  aliases: z.array(nonEmptyString),
  category: nonEmptyString,
  level: z.string().trim().optional(),
  evidence: SkillEvidenceSchema,
  source: ContentSourceSchema,
});

export const ProjectSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  description: ApprovedContentSchema,
  technologies: z.array(nonEmptyString),
  achievementIds: z.array(nonEmptyString),
  links: z.array(url).optional(),
  tags: z.array(nonEmptyString),
  source: ContentSourceSchema,
});

export const EducationSchema = z.object({
  id: nonEmptyString,
  institution: nonEmptyString,
  title: nonEmptyString,
  startDate: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
  endDate: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
  source: ContentSourceSchema,
});

export const LanguageSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  proficiency: nonEmptyString,
  source: ContentSourceSchema,
});

export const ResponsibilitySchema = z.object({
  id: nonEmptyString,
  experienceId: nonEmptyString,
  text: nonEmptyString,
  technologies: z.array(nonEmptyString),
  competencies: z.array(nonEmptyString),
  senioritySignals: z.array(SenioritySignalSchema),
  source: ContentSourceSchema,
  review: ReviewMetadataSchema,
});

export const InitiativeSchema = z.object({
  id: nonEmptyString,
  experienceId: nonEmptyString,
  name: nonEmptyString,
  description: z.string().trim().min(1).optional(),
  type: z.enum(['initiative', 'continuous-area']),
  status: z.enum(['planned', 'in-progress', 'completed', 'paused', 'cancelled']),
  responsibilityIds: z.array(nonEmptyString),
  achievementIds: z.array(nonEmptyString),
  metricIds: z.array(nonEmptyString).optional(),
  internalNoteIds: z.array(nonEmptyString),
  source: ContentSourceSchema,
  review: ReviewMetadataSchema,
});

export const MetricSchema = z.object({
  id: nonEmptyString,
  displayValue: nonEmptyString,
  subject: nonEmptyString,
  qualifier: z.enum(['exact', 'more-than', 'less-than', 'approximately', 'range']),
  numericValue: z.number().optional(),
  source: ContentSourceSchema,
  review: ReviewMetadataSchema,
});

export const InternalNoteSchema = z.object({
  id: nonEmptyString,
  experienceId: nonEmptyString,
  initiativeId: nonEmptyString.optional(),
  text: nonEmptyString,
  source: ContentSourceSchema,
  review: ReviewMetadataSchema,
});

export const EditorialVariantSchema = z.object({
  id: nonEmptyString,
  sourceEntityType: EditorialVariantSourceEntityTypeSchema,
  sourceEntityId: nonEmptyString,
  text: nonEmptyString,
  language: EditorialVariantLanguageSchema,
  purpose: EditorialVariantPurposeSchema,
  profileTags: z.array(ProfileTagSchema),
  skillIds: z.array(nonEmptyString),
  metricIds: z.array(nonEmptyString),
  source: ContentSourceSchema,
  review: ReviewMetadataSchema,
});

export const AlexandriaEditorialVariantsSchema = z.object({
  experienceId: nonEmptyString,
  variants: z.array(EditorialVariantSchema),
});

export const ResumeProfileSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  language: z.literal('pt-BR'),
  targetTitles: z.array(nonEmptyString),
  preferredProfileTags: z.array(ProfileTagSchema),
  preferredSkillIds: z.array(nonEmptyString),
  maxBulletsPerExperience: z.number().int().positive(),
  maxTotalBullets: z.number().int().positive(),
  recommendedBulletsPerExperience: z.number().int().positive().default(5),
  recommendedTotalBullets: z.number().int().positive().default(12),
  hardMaxBulletsPerExperience: z.number().int().positive().default(10),
  hardMaxTotalBullets: z.number().int().positive().default(30),
  desiredPages: z.union([z.literal(1), z.literal(2), z.literal(0)]).default(0),
  visualDensity: z.enum(['compact', 'comfortable', 'spacious']).default('comfortable'),
  review: ReviewMetadataSchema,
});

export const ResumeVersionSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  profileId: nonEmptyString,
  language: z.literal('pt-BR'),
  targetRole: nonEmptyString,
  selectedVariantIds: z.array(nonEmptyString),
  selectedSkillIds: z.array(nonEmptyString),
  selectedProjectIds: z.array(nonEmptyString),
  selectedEducationIds: z.array(nonEmptyString),
  selectedLanguageIds: z.array(nonEmptyString),
  createdAt: z.string().datetime({ offset: true }),
  status: z.enum(['draft', 'ready', 'archived']),
});

export const ResumeBuilderConfigurationSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  company: z.string().trim().optional(),
  profileId: nonEmptyString,
  language: z.literal('pt-BR'),
  targetRole: nonEmptyString,
  selectedVariantIds: z.array(nonEmptyString),
  selectedAchievementIds: z.array(nonEmptyString),
  selectedSkillIds: z.array(nonEmptyString),
  selectedProjectIds: z.array(nonEmptyString),
  selectedEducationIds: z.array(nonEmptyString),
  selectedLanguageIds: z.array(nonEmptyString),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
  jobDescription: z.string().max(20000).optional(),
  jobAdaptationAnalysis: z.unknown().optional(),
  approvedSuggestedHeadline: z.string().max(240).optional(),
  approvedSuggestedSummary: z.string().max(1200).optional(),
  recommendedBulletsPerExperience: z.number().int().positive().optional(),
  recommendedTotalBullets: z.number().int().positive().optional(),
  hardMaxBulletsPerExperience: z.number().int().positive().optional(),
  hardMaxTotalBullets: z.number().int().positive().optional(),
  desiredPages: z.union([z.literal(1), z.literal(2), z.literal(0)]).optional(),
  visualDensity: z.enum(['compact', 'comfortable', 'spacious']).optional(),
  hiddenExperienceIds: z.array(nonEmptyString).optional(),
});

export const JobAdaptationKeywordCoverageSchema = z.object({
  keyword: nonEmptyString.max(120),
  status: z.enum(['supported', 'partially-supported', 'unsupported']),
  sourceIds: z.array(nonEmptyString).max(20),
  explanation: nonEmptyString.max(500),
});

export const SuggestedExperienceBulletSchema = z.object({
  sourceEntityId: nonEmptyString,
  sourceEntityType: EditorialVariantSourceEntityTypeSchema,
  text: nonEmptyString.max(1000),
  supportedByIds: z.array(nonEmptyString).min(1).max(20),
  keywords: z.array(nonEmptyString.max(120)).max(30),
  reviewRequired: z.literal(true),
});

export const JobAdaptationVacancyAnalysisSchema = z.object({
  normalizedTitle: nonEmptyString.max(200),
  seniority: nonEmptyString.max(100),
  requiredKeywords: z.array(nonEmptyString.max(120)).max(100),
  preferredKeywords: z.array(nonEmptyString.max(120)).max(100),
  responsibilities: z.array(nonEmptyString.max(500)).max(50),
  technologies: z.array(nonEmptyString.max(120)).max(100),
  domainKeywords: z.array(nonEmptyString.max(120)).max(100),
});

export const JobAdaptationSchema = z.object({
  schemaVersion: z.string().regex(/^\d+\.\d+$/),
  company: z.string().max(200).optional(),
  targetRole: z.string().max(200).optional(),
  language: z.literal('pt-BR'),
  profileId: nonEmptyString,
  vacancyAnalysis: JobAdaptationVacancyAnalysisSchema,
  selectedVariantIds: z.array(nonEmptyString).max(100),
  selectedAchievementIds: z.array(nonEmptyString).max(100),
  selectedSkillIds: z.array(nonEmptyString).max(100),
  selectedProjectIds: z.array(nonEmptyString).max(100),
  selectedEducationIds: z.array(nonEmptyString).max(100),
  selectedLanguageIds: z.array(nonEmptyString).max(100),
  suggestedHeadline: z.string().max(240).optional(),
  suggestedSummary: z.string().max(1200).optional(),
  keywordCoverage: z.array(JobAdaptationKeywordCoverageSchema).max(200),
  warnings: z.array(nonEmptyString.max(500)).max(50),
  suggestedExperienceBullets: z.array(SuggestedExperienceBulletSchema).max(50).optional(),
});

export const ResumeProfilesSchema = z.array(ResumeProfileSchema);
export const ResumeVersionsSchema = z.array(ResumeVersionSchema);

export const ResumeDocumentExperienceSchema = z.object({
  experienceId: nonEmptyString,
  companyName: nonEmptyString,
  title: nonEmptyString,
  startDate: nonEmptyString,
  endDate: z.string().nullable(),
  bullets: z.array(nonEmptyString),
});

export const ResumeDocumentSchema = z.object({
  personalInfo: z.object({
    name: nonEmptyString,
    location: nonEmptyString,
    email: z.string().email(),
    phone: z.string().optional(),
    links: z.array(ProfileLinkSchema),
  }),
  headline: nonEmptyString,
  summary: z.string(),
  experiences: z.array(ResumeDocumentExperienceSchema),
  skills: z.array(nonEmptyString),
  projects: z.array(ProjectSchema),
  education: z.array(EducationSchema),
  languages: z.array(LanguageSchema),
});

export const AlexandriaEnrichmentSchema = z.object({
  source: ContentSourceSchema,
  experienceId: nonEmptyString,
  responsibilities: z.array(ResponsibilitySchema),
  achievements: z.array(AchievementSchema),
  initiatives: z.array(InitiativeSchema),
  metrics: z.array(MetricSchema),
  internalNotes: z.array(InternalNoteSchema),
});

export const JobProfileSchema = z.object({
  company: nonEmptyString,
  jobTitle: nonEmptyString,
  targetTitle: nonEmptyString,
  language: z.string().default('pt-BR'),
  requiredKeywords: z.array(nonEmptyString),
  desiredKeywords: z.array(nonEmptyString),
  forbiddenKeywords: z.array(nonEmptyString),
  selectedAchievementIds: z.array(nonEmptyString),
  selectedProjectIds: z.array(nonEmptyString),
  skillOrder: z.array(nonEmptyString),
  sectionOrder: z.array(SectionIdSchema),
  maxPages: z.number().int().min(1).max(3),
  notes: z.string().trim().optional(),
});

export const ResumeBaseSchema = z.object({
  source: ContentSourceSchema,
  profile: PersonProfileSchema,
  companies: z.array(CompanySchema),
  experiences: z.array(ExperienceSchema),
  achievements: z.array(AchievementSchema),
  skills: z.array(SkillSchema),
  projects: z.array(ProjectSchema),
  education: z.array(EducationSchema),
  languages: z.array(LanguageSchema),
});

export const ResumeDataSchema = ResumeBaseSchema.extend({
  job: JobProfileSchema,
});

export type SourceType = z.infer<typeof SourceTypeSchema>;
export type ContentSource = z.infer<typeof ContentSourceSchema>;
export type ReviewMetadata = z.infer<typeof ReviewMetadataSchema>;
export type SenioritySignal = z.infer<typeof SenioritySignalSchema>;
export type ApprovedContent = z.infer<typeof ApprovedContentSchema>;
export type ApprovedProfileContent = z.infer<typeof ApprovedProfileContentSchema>;
export type ProfileLink = z.infer<typeof ProfileLinkSchema>;
export type PersonProfile = z.infer<typeof PersonProfileSchema>;
export type Company = z.infer<typeof CompanySchema>;
export type Experience = z.infer<typeof ExperienceSchema>;
export type Achievement = z.infer<typeof AchievementSchema>;
export type SkillEvidence = z.infer<typeof SkillEvidenceSchema>;
export type Skill = z.infer<typeof SkillSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type Education = z.infer<typeof EducationSchema>;
export type Language = z.infer<typeof LanguageSchema>;
export type Responsibility = z.infer<typeof ResponsibilitySchema>;
export type Initiative = z.infer<typeof InitiativeSchema>;
export type Metric = z.infer<typeof MetricSchema>;
export type InternalNote = z.infer<typeof InternalNoteSchema>;
export type EditorialVariantSourceEntityType = z.infer<typeof EditorialVariantSourceEntityTypeSchema>;
export type ProfileTag = z.infer<typeof ProfileTagSchema>;
export type EditorialVariant = z.infer<typeof EditorialVariantSchema>;
export type AlexandriaEditorialVariants = z.infer<typeof AlexandriaEditorialVariantsSchema>;
export type ResumeProfile = z.infer<typeof ResumeProfileSchema>;
export type ResumeVersion = z.infer<typeof ResumeVersionSchema>;
export type ResumeBuilderConfiguration = z.infer<typeof ResumeBuilderConfigurationSchema>;
export type JobAdaptation = z.infer<typeof JobAdaptationSchema>;
export type SuggestedExperienceBullet = z.infer<typeof SuggestedExperienceBulletSchema>;
export type ResumeDocument = z.infer<typeof ResumeDocumentSchema>;
export type AlexandriaEnrichment = z.infer<typeof AlexandriaEnrichmentSchema>;
export type JobProfile = z.infer<typeof JobProfileSchema>;
export type SectionId = z.infer<typeof SectionIdSchema>;
export type ResumeBase = z.infer<typeof ResumeBaseSchema>;
export type ResumeData = z.infer<typeof ResumeDataSchema>;
