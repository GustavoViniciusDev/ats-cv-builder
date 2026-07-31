import {
  JobAdaptationSchema,
  type JobAdaptation,
  type ResumeBuilderConfiguration,
} from './schemas.ts';
import type { ResumeBuilderData } from './resume-builder.ts';

const MAX_DESCRIPTION = 20000;

export function buildPublicCatalog(data: ResumeBuilderData) {
  const companies = new Map(data.resume.companies.map((item) => [item.id, item.name]));
  const experiences = new Map(data.resume.experiences.map((item) => [item.id, item]));
  const publicReview = (review?: { visibility: string }) => !review || (review.visibility !== 'internal' && review.visibility !== 'confidential');
  return {
    profiles: data.profiles.map(({ id, name, language, preferredProfileTags, preferredSkillIds, maxBulletsPerExperience, maxTotalBullets }) => ({ id, name, language, preferredProfileTags, preferredSkillIds, maxBulletsPerExperience, maxTotalBullets })),
    variants: data.variants.variants.filter((item) => item.review.editorialStatus === 'approved' && item.review.visibility === 'public').map((item) => ({ id: item.id, text: item.text, sourceEntityType: item.sourceEntityType, sourceEntityId: item.sourceEntityId, profileTags: item.profileTags, skillIds: item.skillIds, metricIds: item.metricIds, language: item.language })),
    achievements: [...data.resume.achievements, ...data.enrichment.achievements].filter((item) => publicReview(item.review)).map((item) => ({ id: item.id, experienceId: item.experienceId, company: companies.get(experiences.get(item.experienceId)?.companyId ?? '') ?? '', text: item.approvedText.text, technologies: item.technologies, competencies: item.competencies })),
    skills: data.resume.skills.map(({ id, displayName, category }) => ({ id, displayName, category })),
    projects: data.resume.projects.map(({ id, name, description, technologies, tags }) => ({ id, name, description: description.text, technologies, tags })),
    education: data.resume.education.map(({ id, institution, title }) => ({ id, institution, title })),
    languages: data.resume.languages.map(({ id, name, proficiency }) => ({ id, name, proficiency })),
    metrics: data.enrichment.metrics.filter((item) => publicReview(item.review)).map(({ id, displayValue, subject, qualifier }) => ({ id, displayValue, subject, qualifier })),
  };
}

export function generateChatGptPrompt(description: string, data: ResumeBuilderData, profileId: string, company = '', targetRole = '', language = 'pt-BR'): string {
  if (description.length > MAX_DESCRIPTION) throw new Error('A descrição da vaga excede o limite de 20.000 caracteres.');
  const profile = data.profiles.find((item) => item.id === profileId);
  if (!profile) throw new Error(`Perfil inexistente: ${profileId}.`);
  const catalog = buildPublicCatalog(data);
  return `Você é um assistente editorial. Analise a vaga abaixo e selecione conteúdo profissional existente no catálogo. Não invente experiência, tecnologia, resultado ou responsabilidade. Use somente IDs presentes no catálogo. Marque requisitos sem suporte como unsupported e preserve a ordem das seleções. suggestedHeadline e suggestedSummary são apenas sugestões para revisão humana; não as considere aprovadas.

VAGA ORIGINAL:
${description}

CONTEXTO:
${JSON.stringify({ company, targetRole, language, profile }, null, 2)}

CATÁLOGO PÚBLICO:
${JSON.stringify(catalog, null, 2)}

RESPONDA SOMENTE COM JSON VÁLIDO NESTE FORMATO:
${JSON.stringify({ schemaVersion: '1.0', company, targetRole, language, profileId, vacancyAnalysis: { normalizedTitle: '', seniority: '', requiredKeywords: [], preferredKeywords: [], responsibilities: [], technologies: [], domainKeywords: [] }, selectedVariantIds: [], selectedAchievementIds: [], selectedSkillIds: [], selectedProjectIds: [], selectedEducationIds: [], selectedLanguageIds: [], suggestedHeadline: '', suggestedSummary: '', keywordCoverage: [{ keyword: '', status: 'supported', sourceIds: [], explanation: '' }], warnings: [] }, null, 2)}`;
}

export function validateJobAdaptation(input: unknown, data: ResumeBuilderData): JobAdaptation {
  const adaptation = JobAdaptationSchema.parse(input);
  const profile = data.profiles.find((item) => item.id === adaptation.profileId);
  if (!profile) throw new Error(`Perfil inexistente: ${adaptation.profileId}.`);
  if (adaptation.language !== profile.language) throw new Error('Idioma incompatível com o perfil.');
  const unique = (ids: string[], label: string) => { if (new Set(ids).size !== ids.length) throw new Error(`${label} contém IDs duplicados.`); };
  unique(adaptation.selectedVariantIds, 'Variantes'); unique(adaptation.selectedAchievementIds, 'Achievements'); unique(adaptation.selectedSkillIds, 'Skills');
  const variants = new Map(data.variants.variants.map((item) => [item.id, item]));
  const achievements = new Map([...data.resume.achievements, ...data.enrichment.achievements].map((item) => [item.id, item] as const));
  const ids = new Set([...data.resume.achievements, ...data.enrichment.achievements, ...data.resume.skills, ...data.resume.projects, ...data.resume.education, ...data.resume.languages, ...data.variants.variants, ...data.enrichment.metrics].map((item) => item.id));
  adaptation.keywordCoverage.forEach((coverage) => coverage.sourceIds.forEach((id) => { if (!ids.has(id)) throw new Error(`Fonte de keyword inexistente: ${id}.`); }));
  adaptation.selectedVariantIds.forEach((id) => { const item = variants.get(id); if (!item) throw new Error(`Variante inexistente: ${id}.`); if (item.language !== adaptation.language || item.review.editorialStatus !== 'approved' || item.review.visibility !== 'public') throw new Error(`Variante não pública/aprovada: ${id}.`); });
  adaptation.selectedAchievementIds.forEach((id) => { const item = achievements.get(id); if (!item) throw new Error(`Achievement inexistente: ${id}.`); if (item.review && (item.review.visibility === 'internal' || item.review.visibility === 'confidential')) throw new Error(`Achievement não público: ${id}.`); });
  for (const [label, source] of [['Skill', data.resume.skills], ['Projeto', data.resume.projects], ['Formação', data.resume.education], ['Idioma', data.resume.languages]] as const) {
    const selected = adaptation[`selected${label === 'Skill' ? 'Skill' : label === 'Projeto' ? 'Project' : label === 'Formação' ? 'Education' : 'Language'}Ids`];
    const available = new Set(source.map((item) => item.id)); selected.forEach((id) => { if (!available.has(id)) throw new Error(`${label} inexistente: ${id}.`); });
  }
  if (adaptation.selectedVariantIds.length + adaptation.selectedAchievementIds.length > profile.maxTotalBullets) throw new Error('A análise excede o limite total de bullets.');
  const counts = new Map<string, number>();
  adaptation.selectedVariantIds.forEach((id) => { const item = variants.get(id); if (!item) return; const experienceId = item.sourceEntityType === 'achievement' ? achievements.get(item.sourceEntityId)?.experienceId : data.enrichment.responsibilities.find((responsibility) => responsibility.id === item.sourceEntityId)?.experienceId; if (experienceId) counts.set(experienceId, (counts.get(experienceId) ?? 0) + 1); });
  adaptation.selectedAchievementIds.forEach((id) => { const experienceId = achievements.get(id)?.experienceId; if (experienceId) counts.set(experienceId, (counts.get(experienceId) ?? 0) + 1); });
  counts.forEach((count) => { if (count > profile.maxBulletsPerExperience) throw new Error('A análise excede o limite de bullets por experiência.'); });
  return adaptation;
}

export function applyJobAdaptation(configuration: ResumeBuilderConfiguration, adaptation: JobAdaptation): ResumeBuilderConfiguration {
  return { ...configuration, name: configuration.name, company: adaptation.company ?? configuration.company, targetRole: adaptation.targetRole ?? configuration.targetRole, profileId: adaptation.profileId, language: adaptation.language, selectedVariantIds: adaptation.selectedVariantIds, selectedAchievementIds: adaptation.selectedAchievementIds, selectedSkillIds: adaptation.selectedSkillIds, selectedProjectIds: adaptation.selectedProjectIds, selectedEducationIds: adaptation.selectedEducationIds, selectedLanguageIds: adaptation.selectedLanguageIds, jobDescription: configuration.jobDescription, jobAdaptationAnalysis: adaptation, updatedAt: new Date().toISOString() };
}
