import {
  AlexandriaEditorialVariants,
  AlexandriaEnrichment,
  ResumeBase,
  ResumeBuilderConfiguration,
  ResumeDocument,
  ResumeProfile,
  ResumeVersion,
  ResumeBuilderConfigurationSchema,
} from './schemas.ts';
import { buildResumeDocument } from './resume-document.ts';
import { validateJobAdaptation } from './job-adaptation.ts';

export type ResumeBuilderData = {
  resume: ResumeBase;
  enrichment: AlexandriaEnrichment;
  variants: AlexandriaEditorialVariants;
  profiles: ResumeProfile[];
  versions?: ResumeVersion[];
};

export type BulletLimitStatus = {
  selectedTotal: number;
  recommendedTotal: number;
  hardMaxTotal: number;
  recommendedPerExperience: number;
  hardMaxPerExperience: number;
  exceededRecommended: boolean;
  exceededHardMax: boolean;
  warnings: string[];
};

export function getBulletLimitStatus(configuration: ResumeBuilderConfiguration, data: ResumeBuilderData): BulletLimitStatus {
  const profile = data.profiles.find((item) => item.id === configuration.profileId) ?? data.profiles[0];
  const recommendedTotal = configuration.recommendedTotalBullets ?? profile.recommendedTotalBullets;
  const hardMaxTotal = configuration.hardMaxTotalBullets ?? profile.hardMaxTotalBullets;
  const recommendedPerExperience = configuration.recommendedBulletsPerExperience ?? profile.recommendedBulletsPerExperience;
  const hardMaxPerExperience = configuration.hardMaxBulletsPerExperience ?? profile.hardMaxBulletsPerExperience;
  const selectedTotal = configuration.selectedVariantIds.length + configuration.selectedAchievementIds.length;
  const warnings = selectedTotal > recommendedTotal ? [`${selectedTotal} bullets selecionados; o recomendado é ${recommendedTotal}.`] : [];
  const experienceCounts = new Map<string, number>();
  const achievements = new Map([...data.resume.achievements, ...data.enrichment.achievements].map((item) => [item.id, item] as const));
  data.variants.variants.forEach((variant) => { if (!configuration.selectedVariantIds.includes(variant.id)) return; const experienceId = variant.sourceEntityType === 'achievement' ? achievements.get(variant.sourceEntityId)?.experienceId : data.enrichment.responsibilities.find((item) => item.id === variant.sourceEntityId)?.experienceId; if (experienceId) experienceCounts.set(experienceId, (experienceCounts.get(experienceId) ?? 0) + 1); });
  configuration.selectedAchievementIds.forEach((id) => { const experienceId = achievements.get(id)?.experienceId; if (experienceId) experienceCounts.set(experienceId, (experienceCounts.get(experienceId) ?? 0) + 1); });
  experienceCounts.forEach((count, experienceId) => { if (count > recommendedPerExperience) warnings.push(`${experienceId} tem ${count} bullets; o recomendado por experiência é ${recommendedPerExperience}.`); });
  if (selectedTotal > hardMaxTotal) warnings.push(`O máximo absoluto é ${hardMaxTotal} bullets.`);
  return { selectedTotal, recommendedTotal, hardMaxTotal, recommendedPerExperience, hardMaxPerExperience, exceededRecommended: selectedTotal > recommendedTotal, exceededHardMax: selectedTotal > hardMaxTotal, warnings };
}

export function validateBuilderConfiguration(
  configuration: unknown,
  data: ResumeBuilderData,
): ResumeBuilderConfiguration {
  const parsed = ResumeBuilderConfigurationSchema.parse(configuration);
  const profile = data.profiles.find((item) => item.id === parsed.profileId);
  if (!profile) throw new Error(`Perfil inexistente: ${parsed.profileId}.`);
  if (parsed.language !== profile.language) throw new Error('O idioma da configuração não corresponde ao perfil.');
  if (parsed.jobAdaptationAnalysis) validateJobAdaptation(parsed.jobAdaptationAnalysis, data);

  const variantMap = new Map(data.variants.variants.map((item) => [item.id, item]));
  const achievementMap = new Map([
    ...data.resume.achievements.map((item) => [item.id, item] as const),
    ...data.enrichment.achievements.map((item) => [item.id, item] as const),
  ]);
  const checkUnique = (ids: string[], label: string) => {
    if (new Set(ids).size !== ids.length) throw new Error(`${label} contém IDs duplicados.`);
  };
  checkUnique(parsed.selectedVariantIds, 'Variantes');
  checkUnique(parsed.selectedAchievementIds, 'Achievements');
  checkUnique(parsed.selectedSkillIds, 'Skills');
  for (const id of parsed.selectedVariantIds) {
    const variant = variantMap.get(id);
    if (!variant) throw new Error(`Variante inexistente: ${id}.`);
    if (variant.language !== parsed.language || variant.review.editorialStatus !== 'approved' || variant.review.visibility !== 'public') {
      throw new Error(`Variante não pública/aprovada ou incompatível com o idioma: ${id}.`);
    }
  }
  for (const id of parsed.selectedAchievementIds) if (!achievementMap.has(id)) throw new Error(`Achievement inexistente: ${id}.`);
  for (const id of parsed.selectedSkillIds) if (!data.resume.skills.some((item) => item.id === id)) throw new Error(`Skill inexistente: ${id}.`);
  for (const id of parsed.selectedProjectIds) if (!data.resume.projects.some((item) => item.id === id)) throw new Error(`Projeto inexistente: ${id}.`);
  for (const id of parsed.selectedEducationIds) if (!data.resume.education.some((item) => item.id === id)) throw new Error(`Formação inexistente: ${id}.`);
  for (const id of parsed.selectedLanguageIds) if (!data.resume.languages.some((item) => item.id === id)) throw new Error(`Idioma inexistente: ${id}.`);

  const counts = new Map<string, number>();
  for (const id of parsed.selectedVariantIds) {
    const entity = variantMap.get(id);
    if (!entity) continue;
    const experienceId = entity.sourceEntityType === 'achievement'
      ? achievementMap.get(entity.sourceEntityId)?.experienceId
      : data.enrichment.responsibilities.find((item) => item.id === entity.sourceEntityId)?.experienceId;
    if (experienceId) counts.set(experienceId, (counts.get(experienceId) ?? 0) + 1);
  }
  for (const id of parsed.selectedAchievementIds) {
    const experienceId = achievementMap.get(id)?.experienceId;
    if (experienceId) counts.set(experienceId, (counts.get(experienceId) ?? 0) + 1);
  }
  const limits = getBulletLimitStatus(parsed, data);
  if (limits.exceededHardMax) throw new Error(`A configuração excede o máximo absoluto de ${limits.hardMaxTotal} bullets.`);
  counts.forEach((count, experienceId) => { if (count > limits.hardMaxPerExperience) throw new Error(`A experiência ${experienceId} excede o máximo absoluto de ${limits.hardMaxPerExperience} bullets.`); });
  return parsed;
}

export function buildResumeDocumentFromConfiguration(
  configuration: unknown,
  data: ResumeBuilderData,
): { configuration: ResumeBuilderConfiguration; document: ResumeDocument } {
  const parsed = validateBuilderConfiguration(configuration, data);
  const profile = data.profiles.find((item) => item.id === parsed.profileId);
  if (!profile) throw new Error('Perfil inexistente.');
  const version = {
    id: parsed.id,
    name: parsed.name,
    profileId: parsed.profileId,
    language: parsed.language,
    targetRole: parsed.targetRole,
    selectedVariantIds: parsed.selectedVariantIds,
    selectedSkillIds: parsed.selectedSkillIds,
    selectedProjectIds: parsed.selectedProjectIds,
    selectedEducationIds: parsed.selectedEducationIds,
    selectedLanguageIds: parsed.selectedLanguageIds,
    createdAt: parsed.createdAt,
    status: 'draft' as const,
  };
  const document = buildResumeDocument(
    data.resume,
    data.enrichment,
    data.variants,
    profile,
    version,
    parsed.selectedAchievementIds,
    parsed.company,
    parsed.approvedSuggestedHeadline,
    parsed.approvedSuggestedSummary,
    parsed.hiddenExperienceIds,
  );
  return { configuration: parsed, document };
}

export function makeDefaultBuilderConfiguration(data: ResumeBuilderData): ResumeBuilderConfiguration {
  const profile = data.profiles[0];
  const baseVersion = data.versions?.[0];
  const baseVariants = baseVersion?.selectedVariantIds ?? data.variants.variants.slice(0, 5).map((item) => item.id);
  const alexandria = data.resume.experiences.find((item) => item.id === data.enrichment.experienceId)?.id;
  const selectedAchievementIds = data.resume.achievements.filter((item) => item.experienceId !== alexandria).map((item) => item.id).slice(0, Math.max(0, profile.maxTotalBullets - baseVariants.length));
  const now = new Date().toISOString();
  return ResumeBuilderConfigurationSchema.parse({
    id: `local-${Date.now()}`,
    name: baseVersion?.name ?? 'Nova versão',
    company: '',
    profileId: profile.id,
    language: profile.language,
    targetRole: baseVersion?.targetRole ?? profile.targetTitles[0],
    selectedVariantIds: baseVariants,
    selectedAchievementIds,
    selectedSkillIds: baseVersion?.selectedSkillIds ?? profile.preferredSkillIds,
    selectedProjectIds: baseVersion?.selectedProjectIds ?? data.resume.projects.map((item) => item.id),
    selectedEducationIds: baseVersion?.selectedEducationIds ?? data.resume.education.map((item) => item.id),
    selectedLanguageIds: baseVersion?.selectedLanguageIds ?? data.resume.languages.map((item) => item.id),
    recommendedBulletsPerExperience: profile.recommendedBulletsPerExperience,
    recommendedTotalBullets: profile.recommendedTotalBullets,
    hardMaxBulletsPerExperience: profile.hardMaxBulletsPerExperience,
    hardMaxTotalBullets: profile.hardMaxTotalBullets,
    desiredPages: profile.desiredPages,
    visualDensity: profile.visualDensity,
    hiddenExperienceIds: [],
    createdAt: now,
    updatedAt: now,
  });
}

export function safePdfFilename(name: string, role: string, company?: string): string {
  const slug = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `${slug(name) || 'resume'}-${slug(role) || 'curriculum'}${company && slug(company) ? `-${slug(company)}` : ''}.pdf`;
}
