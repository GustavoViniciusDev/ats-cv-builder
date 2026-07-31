import { describe, expect, it } from 'vitest';
import { resumeBuilderData } from '../data/current-cv/resume-builder-data';
import { buildResumeDocumentFromConfiguration, makeDefaultBuilderConfiguration, safePdfFilename, validateBuilderConfiguration } from './resume-builder';

describe('resume builder configuration', () => {
  it('monta a configuração inicial com as cinco variantes da Alexandria', () => {
    const configuration = makeDefaultBuilderConfiguration(resumeBuilderData);
    expect(configuration.selectedVariantIds).toEqual([
      'variant-alexandria-structured-services-default',
      'variant-alexandria-rule-extraction-default',
      'variant-alexandria-modernization-architecture-default',
      'variant-alexandria-integrations-default',
      'variant-alexandria-financial-sql-routines-default',
    ]);
    expect(buildResumeDocumentFromConfiguration(configuration, resumeBuilderData).document.experiences[0].bullets).toHaveLength(5);
  });

  it('rejeita referências inválidas e variantes não aprovadas', () => {
    const configuration = makeDefaultBuilderConfiguration(resumeBuilderData);
    expect(() => validateBuilderConfiguration({ ...configuration, selectedSkillIds: ['missing'] }, resumeBuilderData)).toThrow('Skill inexistente');
    expect(() => validateBuilderConfiguration({ ...configuration, selectedVariantIds: ['missing'] }, resumeBuilderData)).toThrow('Variante inexistente');
    const variants = { ...resumeBuilderData.variants, variants: resumeBuilderData.variants.variants.map((item) => item.id === configuration.selectedVariantIds[0] ? { ...item, review: { ...item.review, editorialStatus: 'reviewed' as const } } : item) };
    expect(() => validateBuilderConfiguration(configuration, { ...resumeBuilderData, variants })).toThrow('não pública/aprovada');
  });

  it('preserva a ordem, aplica os limites e cria nome seguro para PDF', () => {
    const configuration = makeDefaultBuilderConfiguration(resumeBuilderData);
    const changed = { ...configuration, selectedVariantIds: [...configuration.selectedVariantIds].reverse() };
    expect(buildResumeDocumentFromConfiguration(changed, resumeBuilderData).document.experiences[0].bullets[0]).toContain('consultas SQL');
    expect(() => validateBuilderConfiguration({ ...configuration, selectedVariantIds: [...configuration.selectedVariantIds, 'variant-alexandria-integration-resilience-default'], selectedAchievementIds: [], hardMaxTotalBullets: 30 }, resumeBuilderData)).not.toThrow();
    expect(() => validateBuilderConfiguration({ ...configuration, hardMaxTotalBullets: 5 }, resumeBuilderData)).toThrow('máximo absoluto');
    expect(safePdfFilename('Gustavo Vinicius', 'Backend Node.js/TypeScript', 'Empresa X')).toBe('gustavo-vinicius-backend-node-js-typescript-empresa-x.pdf');
  });
});
