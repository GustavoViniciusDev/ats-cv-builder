import { describe, expect, it } from 'vitest';
import { resumeBuilderData } from '../data/current-cv/resume-builder-data';
import { buildPublicCatalog, extractAndParseJobAdaptationJson, generateChatGptPrompt, prepareJobAdaptationImport, validateJobAdaptation } from './job-adaptation';
import { makeDefaultBuilderConfiguration } from './resume-builder';
import { JobAdaptationSchema, ResumeBuilderConfigurationSchema } from './schemas';

const valid = {
  schemaVersion: '1.0', company: 'Empresa X', targetRole: 'Backend Engineer', language: 'pt-BR', profileId: 'resume-profile-backend-node-typescript',
  vacancyAnalysis: { normalizedTitle: 'Backend Engineer', seniority: 'senior', requiredKeywords: ['Node.js'], preferredKeywords: [], responsibilities: [], technologies: ['TypeScript'], domainKeywords: [] },
  selectedVariantIds: ['variant-alexandria-structured-services-default'], selectedAchievementIds: [], selectedSkillIds: ['skill-nodejs'], selectedProjectIds: [], selectedEducationIds: [], selectedLanguageIds: ['language-portugues'], suggestedHeadline: 'Sugestão', suggestedSummary: 'Resumo sugerido', keywordCoverage: [{ keyword: 'Node.js', status: 'supported', sourceIds: ['variant-alexandria-structured-services-default'], explanation: 'Evidência no catálogo.' }], warnings: [],
};

describe('job adaptation', () => {
  it('gera prompt e catálogo sem notas internas', () => {
    const prompt = generateChatGptPrompt('Vaga backend Node.js', resumeBuilderData, 'resume-profile-backend-node-typescript');
    const catalog = buildPublicCatalog(resumeBuilderData);
    expect(prompt).toContain('VAGA ORIGINAL');
    expect(prompt).toContain('schemaVersion');
    expect(JSON.stringify(catalog)).not.toContain('internalNotes');
  });

  it('valida IDs, cobertura e variantes públicas', () => {
    expect(validateJobAdaptation(valid, resumeBuilderData).selectedSkillIds).toEqual(['skill-nodejs']);
    expect(() => validateJobAdaptation({ ...valid, selectedSkillIds: ['missing'] }, resumeBuilderData)).toThrow('Skill inexistente');
    expect(() => validateJobAdaptation({ ...valid, keywordCoverage: [{ ...valid.keywordCoverage[0], sourceIds: ['missing'] }] }, resumeBuilderData)).toThrow('Fonte de keyword inexistente');
  });

  it('aceita configurações locais antigas sem campos de vaga', () => {
    const old = makeDefaultBuilderConfiguration(resumeBuilderData);
    const parsed = ResumeBuilderConfigurationSchema.parse(old);
    expect(parsed.jobDescription).toBeUndefined();
    expect(JobAdaptationSchema.safeParse(valid).success).toBe(true);
  });

  it('extrai JSON puro, markdown, BOM e texto ao redor', () => {
    for (const input of [JSON.stringify(valid), '```json\n' + JSON.stringify(valid) + '\n```', `\uFEFFantes\n${JSON.stringify(valid)}\ndepois`]) {
      const result = extractAndParseJobAdaptationJson(input);
      expect(result.parsedData).toEqual(valid);
    }
    expect(() => extractAndParseJobAdaptationJson(`${JSON.stringify(valid)} ${JSON.stringify(valid)}`)).toThrow('Mais de um objeto');
  });

  it('aplica referências inválidas tolerando apenas os itens válidos', () => {
    const result = prepareJobAdaptationImport({ ...valid, selectedSkillIds: ['skill-nodejs', 'missing'] }, resumeBuilderData, 'tolerant');
    expect(result.adaptation.selectedSkillIds).toEqual(['skill-nodejs']);
    expect(result.ignoredIds).toContain('missing');
  });
});
