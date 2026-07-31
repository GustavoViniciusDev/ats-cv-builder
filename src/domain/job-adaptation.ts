import {
  JobAdaptationSchema,
  type JobAdaptation,
  type ResumeBuilderConfiguration,
} from './schemas.ts';
import { z } from 'zod';
import type { ResumeBuilderData } from './resume-builder.ts';

const MAX_DESCRIPTION = 20000;

export function buildPublicCatalog(data: ResumeBuilderData) {
  const companies = new Map(data.resume.companies.map((item) => [item.id, item.name]));
  const experiences = new Map(data.resume.experiences.map((item) => [item.id, item]));
  const publicReview = (review?: { visibility: string }) => !review || (review.visibility !== 'internal' && review.visibility !== 'confidential');
  return {
    profiles: data.profiles.map(({ id, name, language, preferredProfileTags, preferredSkillIds, recommendedBulletsPerExperience, recommendedTotalBullets, hardMaxBulletsPerExperience, hardMaxTotalBullets, desiredPages, visualDensity }) => ({ id, name, language, preferredProfileTags, preferredSkillIds, recommendedBulletsPerExperience, recommendedTotalBullets, hardMaxBulletsPerExperience, hardMaxTotalBullets, desiredPages, visualDensity })),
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
  if (adaptation.selectedVariantIds.length + adaptation.selectedAchievementIds.length > profile.hardMaxTotalBullets) throw new Error('A análise excede o limite máximo total de bullets.');
  const counts = new Map<string, number>();
  adaptation.selectedVariantIds.forEach((id) => { const item = variants.get(id); if (!item) return; const experienceId = item.sourceEntityType === 'achievement' ? achievements.get(item.sourceEntityId)?.experienceId : data.enrichment.responsibilities.find((responsibility) => responsibility.id === item.sourceEntityId)?.experienceId; if (experienceId) counts.set(experienceId, (counts.get(experienceId) ?? 0) + 1); });
  adaptation.selectedAchievementIds.forEach((id) => { const experienceId = achievements.get(id)?.experienceId; if (experienceId) counts.set(experienceId, (counts.get(experienceId) ?? 0) + 1); });
  counts.forEach((count) => { if (count > profile.hardMaxBulletsPerExperience) throw new Error('A análise excede o limite máximo de bullets por experiência.'); });
  return adaptation;
}

export type JobAdaptationImportResult = {
  parsedData: unknown;
  normalizationWarnings: string[];
  originalFormatDetected: 'json' | 'markdown-json' | 'embedded-json';
};

function balancedObject(text: string, start: number): { value: string; end: number } | null {
  let depth = 0; let quoted = false; let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) { if (escaped) escaped = false; else if (char === '\\') escaped = true; else if (char === '"') quoted = false; continue; }
    if (char === '"') quoted = true;
    else if (char === '{') depth += 1;
    else if (char === '}') { depth -= 1; if (depth === 0) return { value: text.slice(start, index + 1), end: index + 1 }; }
  }
  return null;
}

export function extractAndParseJobAdaptationJson(raw: string): JobAdaptationImportResult {
  if (!raw.trim()) throw new Error('Cole um JSON de análise antes de aplicar.');
  let text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  const normalizationWarnings: string[] = [];
  let format: JobAdaptationImportResult['originalFormatDetected'] = 'json';
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) { text = fenced[1].trim(); format = 'markdown-json'; normalizationWarnings.push('Bloco markdown removido.'); }
  try { return { parsedData: JSON.parse(text), normalizationWarnings, originalFormatDetected: format }; } catch { /* tenta encontrar o objeto incorporado */ }
  const start = text.indexOf('{');
  if (start < 0) throw new Error('Nenhum objeto JSON foi encontrado no conteúdo informado.');
  const candidate = balancedObject(text, start);
  if (!candidate) throw new Error('O objeto JSON está incompleto ou possui chaves inválidas.');
  const remainder = text.slice(candidate.end).trim();
  if (remainder.includes('{')) throw new Error('Mais de um objeto JSON foi encontrado; mantenha apenas uma análise.');
  try {
    normalizationWarnings.push('Texto fora do objeto JSON foi ignorado.');
    return { parsedData: JSON.parse(candidate.value), normalizationWarnings, originalFormatDetected: 'embedded-json' };
  } catch { throw new Error('O conteúdo encontrado não é um JSON válido.'); }
}

export type JobAdaptationApplyMode = 'strict' | 'tolerant';
export type PreparedJobAdaptation = { adaptation: JobAdaptation; ignoredIds: string[]; warnings: string[] };

function schemaMessage(error: z.ZodError): string[] {
  return error.issues.map((issue) => `${issue.path.join('.') || 'raiz'}: ${issue.message}`);
}

export function prepareJobAdaptationImport(input: unknown, data: ResumeBuilderData, mode: JobAdaptationApplyMode = 'tolerant'): PreparedJobAdaptation {
  const parsed = JobAdaptationSchema.safeParse(input);
  if (!parsed.success) throw new Error(`JSON inválido:\n${schemaMessage(parsed.error).join('\n')}`);
  const source = parsed.data;
  const profile = data.profiles.find((item) => item.id === source.profileId);
  if (!profile) throw new Error(`O perfil ${source.profileId} não existe.`);
  if (source.language !== profile.language) throw new Error(`O idioma recebido (${source.language}) não é compatível com o perfil.`);
  const ignoredIds: string[] = []; const warnings = [...source.warnings];
  const unique = (ids: string[], label: string) => { const seen = new Set<string>(); return ids.filter((id) => { if (seen.has(id)) { warnings.push(`${label} duplicado ignorado: ${id}.`); return false; } seen.add(id); return true; }); };
  const variants = new Map(data.variants.variants.map((item) => [item.id, item]));
  const achievements = new Map([...data.resume.achievements, ...data.enrichment.achievements].map((item) => [item.id, item] as const));
  const filterIds = (ids: string[], label: string, valid: (id: string) => boolean) => unique(ids, label).filter((id) => { if (valid(id)) return true; ignoredIds.push(id); warnings.push(`${label} ignorado: ${id} não existe ou não está disponível.`); return false; });
  const selectedVariantIds = filterIds(source.selectedVariantIds, 'Variante', (id) => { const item = variants.get(id); return Boolean(item && item.language === source.language && item.review.editorialStatus === 'approved' && item.review.visibility === 'public'); });
  const selectedAchievementIds = filterIds(source.selectedAchievementIds, 'Achievement', (id) => { const item = achievements.get(id); return Boolean(item && (!item.review || (item.review.visibility !== 'internal' && item.review.visibility !== 'confidential'))); });
  const selectedSkillIds = filterIds(source.selectedSkillIds, 'Skill', (id) => data.resume.skills.some((item) => item.id === id));
  const selectedProjectIds = filterIds(source.selectedProjectIds, 'Projeto', (id) => data.resume.projects.some((item) => item.id === id));
  const selectedEducationIds = filterIds(source.selectedEducationIds, 'Formação', (id) => data.resume.education.some((item) => item.id === id));
  const selectedLanguageIds = filterIds(source.selectedLanguageIds, 'Idioma', (id) => data.resume.languages.some((item) => item.id === id));
  const validIds = new Set([...Array.from(achievements.keys()), ...Array.from(variants.keys()), ...data.resume.skills.map((item) => item.id), ...data.resume.projects.map((item) => item.id), ...data.resume.education.map((item) => item.id), ...data.resume.languages.map((item) => item.id), ...data.enrichment.metrics.map((item) => item.id)]);
  const keywordCoverage = source.keywordCoverage.map((coverage) => ({ ...coverage, sourceIds: coverage.sourceIds.filter((id) => { if (validIds.has(id)) return true; ignoredIds.push(id); warnings.push(`Fonte de keyword ignorada: ${id}.`); return false; }) }));
  const suggestedExperienceBullets = source.suggestedExperienceBullets?.filter((suggestion) => {
    const sourceExists = suggestion.sourceEntityType === 'achievement' ? achievements.has(suggestion.sourceEntityId) : data.enrichment.responsibilities.some((item) => item.id === suggestion.sourceEntityId);
    const supported = suggestion.supportedByIds.every((id) => validIds.has(id));
    if (sourceExists && supported) return true;
    ignoredIds.push(suggestion.sourceEntityId); warnings.push(`Sugestão de bullet ignorada por falta de suporte factual: ${suggestion.sourceEntityId}.`); return false;
  });
  const adaptation: JobAdaptation = { ...source, selectedVariantIds, selectedAchievementIds, selectedSkillIds, selectedProjectIds, selectedEducationIds, selectedLanguageIds, keywordCoverage, ...(suggestedExperienceBullets ? { suggestedExperienceBullets } : {}) };
  try { validateJobAdaptation(adaptation, data); } catch (error) { if (mode === 'strict' || (error instanceof Error && error.message.includes('máximo'))) throw error; warnings.push(error instanceof Error ? error.message : 'A configuração excede um limite máximo.'); }
  if (mode === 'strict' && ignoredIds.length) throw new Error(`Referências inválidas: ${ignoredIds.join(', ')}.`);
  const recommended = profile.recommendedTotalBullets;
  if (selectedVariantIds.length + selectedAchievementIds.length > recommended) warnings.push(`Foram selecionados ${selectedVariantIds.length + selectedAchievementIds.length} bullets; o limite recomendado atual é ${recommended}.`);
  return { adaptation, ignoredIds, warnings };
}

export function applyJobAdaptation(configuration: ResumeBuilderConfiguration, adaptation: JobAdaptation): ResumeBuilderConfiguration {
  return { ...configuration, name: configuration.name, company: adaptation.company ?? configuration.company, targetRole: adaptation.targetRole ?? configuration.targetRole, profileId: adaptation.profileId, language: adaptation.language, selectedVariantIds: adaptation.selectedVariantIds, selectedAchievementIds: adaptation.selectedAchievementIds, selectedSkillIds: adaptation.selectedSkillIds, selectedProjectIds: adaptation.selectedProjectIds, selectedEducationIds: adaptation.selectedEducationIds, selectedLanguageIds: adaptation.selectedLanguageIds, jobDescription: configuration.jobDescription, jobAdaptationAnalysis: adaptation, updatedAt: new Date().toISOString() };
}
