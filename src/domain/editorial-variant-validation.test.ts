import { describe, expect, it } from 'vitest';
import { alexandriaEditorialVariants } from '../data/current-cv/editorial-variants';
import { alexandriaEnrichment } from '../data/current-cv/alexandria-enrichment';
import { currentCv } from '../data/current-cv';
import { AlexandriaEditorialVariantsSchema } from './schemas';
import { validateEditorialVariants } from './editorial-variant-validation';

const copy = () => structuredClone(alexandriaEditorialVariants);

describe('editorial variants validation', () => {
  it('accepts exactly ten approved public variants', () => {
    const report = validateEditorialVariants(alexandriaEditorialVariants, currentCv, alexandriaEnrichment);
    expect(alexandriaEditorialVariants.variants).toHaveLength(10);
    expect(report.valid).toBe(true);
    expect(report.counts).toEqual({ editorialVariants: 10, reviewedVariants: 0, approvedVariants: 10, publicVariants: 10 });
  });

  it('preserves the exact approved variant texts, tags, skills, and metric', () => {
    const expected = [
      ['variant-alexandria-rule-extraction-default', 'Análise e extração de regras de negócio de fluxos legados em Node-RED para apoiar a migração progressiva e estruturada dos serviços de backend.'],
      ['variant-alexandria-structured-services-default', 'Desenvolvimento de serviços de backend com Node.js, TypeScript e Fastify, aplicando separação de responsabilidades durante a modernização progressiva da plataforma.'],
      ['variant-alexandria-modernization-architecture-default', 'Participação na definição da arquitetura, separação de responsabilidades e organização dos serviços durante a modernização progressiva do backend legado.'],
      ['variant-alexandria-integrations-default', 'Desenvolvimento de APIs e integrações com sistemas internos e externos para pagamentos, assinatura digital, WhatsApp, documentos, cobrança e armazenamento de arquivos.'],
      ['variant-alexandria-integration-resilience-default', 'Desenvolvimento de integrações e webhooks com controle de estados intermediários, tratamento de falhas e rastreamento de eventos em fluxos entre sistemas.'],
      ['variant-alexandria-document-controls-default', 'Implementação de controles de geração, expiração e limite de tentativas para documentos, incluindo fluxos de validação manual de assinaturas.'],
      ['variant-alexandria-retention-agreements-default', 'Desenvolvimento de regras de negócio para acordos de retenção, inadimplência e quebra de fidelidade em fluxos críticos de atendimento.'],
      ['variant-alexandria-financial-sql-routines-default', 'Desenvolvimento de consultas SQL complexas e rotinas de atualização e consolidação de dados relacionados a acordos, faturas, pagamentos e operações financeiras.'],
      ['variant-alexandria-operational-frontend-default', 'Desenvolvimento de interfaces administrativas e operacionais com React e Next.js, incluindo formulários, tabelas, filtros, indicadores, timelines e controles de permissão.'],
      ['variant-alexandria-active-users-default', 'Atuação no desenvolvimento e evolução de uma plataforma com mais de 65 mil usuários ativos.'],
    ];
    expect(alexandriaEditorialVariants.variants.map((variant) => [variant.id, variant.text])).toEqual(expected);
    expect(alexandriaEditorialVariants.variants.map((variant) => variant.profileTags)).toEqual([
      ['backend', 'legacy-modernization'],
      ['backend', 'nodejs', 'typescript', 'legacy-modernization'],
      ['backend', 'software-architecture', 'legacy-modernization'],
      ['backend', 'api', 'integrations'],
      ['backend', 'api', 'integrations'],
      ['backend', 'integrations'],
      ['backend'],
      ['backend', 'databases', 'fintech'],
      ['frontend', 'fullstack'],
      [],
    ]);
    expect(alexandriaEditorialVariants.variants.map((variant) => variant.skillIds)).toEqual([
      ['skill-node-red', 'skill-modernizacao-de-sistemas'],
      ['skill-nodejs', 'skill-typescript', 'skill-fastify', 'skill-modernizacao-de-sistemas'],
      ['skill-arquitetura-de-software', 'skill-modernizacao-de-sistemas'],
      ['skill-apis-rest', 'skill-nodejs', 'skill-typescript'],
      ['skill-apis-rest', 'skill-nodejs', 'skill-typescript'],
      [],
      [],
      ['skill-postgresql', 'skill-mysql'],
      ['skill-react', 'skill-nextjs'],
      [],
    ]);
    expect(alexandriaEditorialVariants.variants[9].metricIds).toEqual(['metric-alexandria-active-users']);
    expect(alexandriaEditorialVariants.variants[9].text).toContain('mais de 65 mil usuários ativos');
  });

  it('detects missing entities and incompatible entity types', () => {
    const variants = copy();
    variants.variants[0].sourceEntityId = 'achievement-missing';
    variants.variants[1].sourceEntityType = 'responsibility';
    const report = validateEditorialVariants(variants, currentCv, alexandriaEnrichment);
    expect(report.errors.map((error) => error.code)).toEqual(expect.arrayContaining([
      'INVALID_SOURCE_ENTITY_REFERENCE',
      'SOURCE_ENTITY_TYPE_MISMATCH',
    ]));
  });

  it('requires the source entity to be factually verified', () => {
    const enrichment = structuredClone(alexandriaEnrichment);
    enrichment.responsibilities[0].review.factuallyVerified = false;
    const variants = copy();
    const report = validateEditorialVariants(variants, currentCv, enrichment);
    expect(report.errors.some((error) => error.code === 'UNVERIFIED_SOURCE_ENTITY')).toBe(true);
  });

  it('validates metric displayValue, subject, and qualifier together', () => {
    const variants = copy();
    variants.variants[9].text = 'Desenvolvimento de sistemas internos utilizados por 65000 pessoas.';
    const report = validateEditorialVariants(variants, currentCv, alexandriaEnrichment);
    expect(report.errors.some((error) => error.code === 'METRIC_SEMANTIC_MISMATCH')).toBe(true);
    expect(report.errors.some((error) => error.code === 'METRIC_QUALIFIER_MISMATCH')).toBe(true);
  });

  it('warns for public draft and reviewed variants not eligible for automation', () => {
    const variants = copy();
    variants.variants[0].review.editorialStatus = 'draft';
    variants.variants[1].review.editorialStatus = 'reviewed';
    const report = validateEditorialVariants(variants, currentCv, alexandriaEnrichment);
    expect(report.valid).toBe(true);
    expect(report.warnings.some((warning) => warning.code === 'PUBLIC_VARIANT_IN_DRAFT')).toBe(true);
    expect(report.warnings.some((warning) => warning.code === 'REVIEWED_NOT_AUTOMATION_ELIGIBLE')).toBe(true);
  });

  it('rejects public variants sourced from confidential content', () => {
    const enrichment = structuredClone(alexandriaEnrichment);
    enrichment.responsibilities[0].review.visibility = 'confidential';
    const variants = copy();
    const report = validateEditorialVariants(variants, currentCv, enrichment);
    expect(report.errors.some((error) => error.code === 'NON_PUBLIC_SOURCE_ENTITY')).toBe(true);
  });

  it('rejects approved variants without factual verification and invalid skills', () => {
    const variants = copy();
    variants.variants[0].review.editorialStatus = 'approved';
    variants.variants[0].review.factuallyVerified = false;
    variants.variants[0].skillIds = ['skill-missing'];
    const report = validateEditorialVariants(variants, currentCv, alexandriaEnrichment);
    expect(report.errors.map((error) => error.code)).toEqual(expect.arrayContaining([
      'APPROVED_UNVERIFIED_VARIANT',
      'INVALID_SKILL_REFERENCE',
    ]));
  });

  it('rejects invalid tags and duplicate IDs through the schema and validator', () => {
    const variants = copy();
    variants.variants[1].id = variants.variants[0].id;
    const duplicateReport = validateEditorialVariants(variants, currentCv, alexandriaEnrichment);
    expect(duplicateReport.errors.some((error) => error.code === 'DUPLICATE_ID')).toBe(true);

    const invalidTag = structuredClone(variants) as unknown;
    const parsed = AlexandriaEditorialVariantsSchema.safeParse({
      ...(invalidTag as object),
      variants: [{ ...((invalidTag as { variants: unknown[] }).variants[0] as object), profileTags: ['invalid-tag'] }],
    });
    expect(parsed.success).toBe(false);
  });

  it('warns when a variant falls outside the recommended word range', () => {
    const variants = copy();
    variants.variants[0].text = 'Analisou regras.';
    const report = validateEditorialVariants(variants, currentCv, alexandriaEnrichment);
    expect(report.warnings.some((warning) => warning.code === 'WORD_COUNT_OUT_OF_RANGE')).toBe(true);
  });
});
