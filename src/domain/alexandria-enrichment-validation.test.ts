import { describe, expect, it } from 'vitest';
import resumeBase from '../data/current-cv/resume-base.json';
import { alexandriaEnrichment } from '../data/current-cv/alexandria-enrichment';
import { currentCv } from '../data/current-cv';
import { validateAlexandriaEnrichment } from './alexandria-enrichment-validation';

const validReport = () => validateAlexandriaEnrichment(alexandriaEnrichment, currentCv);
const enrichmentCopy = () => structuredClone(alexandriaEnrichment);
const resumeCopy = () => structuredClone(currentCv);

describe('Alexandria enrichment validation', () => {
  it('accepts valid responsibilities and initiatives', () => {
    const report = validReport();
    expect(report.valid).toBe(true);
    expect(report.errors).toHaveLength(0);
  });

  it('preserves the corrected editorial texts and confirmed review state', () => {
    const responsibilities = new Map(alexandriaEnrichment.responsibilities.map((item) => [item.id, item]));
    expect(responsibilities.get('responsibility-alexandria-modernization-architecture')?.text).toBe(
      'Participação na definição de arquitetura, separação de responsabilidades e organização de serviços durante a modernização do backend.',
    );
    expect(responsibilities.get('responsibility-alexandria-document-signature')?.text).toBe(
      'Atuação na evolução de fluxos de geração de documentos jurídicos, termos contratuais, assinatura digital e meios de pagamento.',
    );
    expect(alexandriaEnrichment.achievements.find((item) => item.id === 'achievement-alexandria-identity-score-flow')?.approvedText.text).toBe(
      'Implementação de regras de validação de identidade, incluindo análise de score e controle de etapas, status e eventos do atendimento.',
    );
    expect(alexandriaEnrichment.achievements.find((item) => item.id === 'achievement-alexandria-integration-resilience')?.approvedText.text).toBe(
      'Implementação de integrações e webhooks com tratamento de falhas, controle de estados intermediários e rastreamento de eventos entre sistemas.',
    );
    expect(alexandriaEnrichment.responsibilities.every((item) => item.review.editorialStatus === 'draft' && item.review.visibility === 'generalized')).toBe(true);
  });

  it('represents the previously underrepresented responsibilities', () => {
    const responsibilities = new Map(alexandriaEnrichment.responsibilities.map((item) => [item.id, item]));
    expect(responsibilities.get('responsibility-alexandria-internal-platforms')?.text).toContain('faturamento');
    expect(responsibilities.get('responsibility-alexandria-frontend-operations')?.text).toContain('carregamento, erros e feedback');
    expect(responsibilities.has('responsibility-alexandria-authentication-access')).toBe(true);
    expect(responsibilities.has('responsibility-alexandria-scheduled-routines')).toBe(true);
    expect(responsibilities.has('responsibility-alexandria-business-rules-collaboration')).toBe(true);
  });

  it('removes only the five weak responsibility evidence relations', () => {
    const skills = new Map(currentCv.skills.map((item) => [item.id, item]));
    expect(skills.get('skill-docker')?.evidence.responsibilityIds).toBeUndefined();
    expect(skills.get('skill-git')?.evidence.responsibilityIds).toBeUndefined();
    expect(skills.get('skill-linux')?.evidence.responsibilityIds).toBeUndefined();
    expect(skills.get('skill-javascript')?.evidence.responsibilityIds).toBeUndefined();
    expect(skills.get('skill-microsservicos')?.evidence.responsibilityIds).toBeUndefined();
    expect(skills.get('skill-git')?.evidence.achievementIds).toEqual(['achievement-sistema-fiep-2']);
    expect(skills.get('skill-nodejs')?.evidence.responsibilityIds).toContain('responsibility-alexandria-data-automation');
  });

  it('detects an initiative without relations', () => {
    const enrichment = enrichmentCopy();
    enrichment.initiatives[0].responsibilityIds = [];
    enrichment.initiatives[0].achievementIds = [];
    const report = validateAlexandriaEnrichment(enrichment, currentCv);
    expect(report.errors.some((issue) => issue.code === 'EMPTY_INITIATIVE_RELATIONS')).toBe(true);
  });

  it('allows a new achievement to detail a current-cv achievement with a warning', () => {
    const report = validReport();
    expect(report.warnings.some((issue) => issue.code === 'DETAILS_CURRENT_ACHIEVEMENT')).toBe(true);
  });

  it('detects invalid relations', () => {
    const enrichment = enrichmentCopy();
    enrichment.achievements[0].initiativeIds = ['initiative-missing'];
    enrichment.initiatives[0].responsibilityIds = ['responsibility-missing'];
    const report = validateAlexandriaEnrichment(enrichment, currentCv);
    expect(report.errors.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(['INVALID_INITIATIVE_REFERENCE', 'INVALID_RESPONSIBILITY_REFERENCE']),
    );
  });

  it('preserves displayValue and qualifier for more-than metrics', () => {
    const metric = alexandriaEnrichment.metrics[0];
    expect(metric.displayValue).toBe('mais de 65 mil');
    expect(metric.qualifier).toBe('more-than');
    expect(metric.numericValue).toBe(65000);
  });

  it('warns when public content is still draft', () => {
    const enrichment = enrichmentCopy();
    enrichment.responsibilities[0].review.visibility = 'public';
    const report = validateAlexandriaEnrichment(enrichment, currentCv);
    expect(report.warnings.some((issue) => issue.code === 'PUBLIC_CONTENT_IN_DRAFT')).toBe(true);
  });

  it('rejects confidential content marked as approved', () => {
    const enrichment = enrichmentCopy();
    enrichment.internalNotes[0].review.visibility = 'confidential';
    enrichment.internalNotes[0].review.editorialStatus = 'approved';
    const report = validateAlexandriaEnrichment(enrichment, currentCv);
    expect(report.errors.some((issue) => issue.code === 'CONFIDENTIAL_CONTENT_PUBLICABLE')).toBe(true);
  });

  it('detects a skill with an invalid responsibility evidence reference', () => {
    const resume = resumeCopy();
    resume.skills[0].evidence.responsibilityIds = ['responsibility-missing'];
    const report = validateAlexandriaEnrichment(alexandriaEnrichment, resume);
    expect(report.errors.some((issue) => issue.code === 'INVALID_RESPONSIBILITY_REFERENCE')).toBe(true);
  });

  it('detects literal duplication with current-cv', () => {
    const enrichment = enrichmentCopy();
    enrichment.achievements[0].approvedText.text = currentCv.achievements[0].approvedText.text;
    const report = validateAlexandriaEnrichment(enrichment, currentCv);
    expect(report.errors.some((issue) => issue.code === 'DUPLICATE_ACHIEVEMENT_TEXT')).toBe(true);
  });

  it('preserves current-cv achievement content', () => {
    const original = currentCv.achievements.map((achievement) => achievement.approvedText.text);
    validReport();
    expect(currentCv.achievements.map((achievement) => achievement.approvedText.text)).toEqual(original);
  });

  it('preserves every current-cv achievement while loading enrichment', () => {
    const currentCvTexts = currentCv.achievements.map((achievement) => [achievement.id, achievement.approvedText.text]);
    const sourceTexts = resumeBase.achievements.map((achievement) => [achievement.id, achievement.approvedText.text]);
    expect(currentCvTexts).toEqual(sourceTexts);
  });
});
