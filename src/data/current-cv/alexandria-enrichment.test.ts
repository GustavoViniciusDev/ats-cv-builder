import { describe, expect, it } from 'vitest';
import { alexandriaEnrichment, alexandriaEnrichmentReport } from './alexandria-enrichment';

describe('Alexandria enrichment loader', () => {
  it('loads the complete confirmed enrichment', () => {
    expect(alexandriaEnrichment.initiatives).toHaveLength(5);
    expect(alexandriaEnrichment.responsibilities).toHaveLength(13);
    expect(alexandriaEnrichment.achievements).toHaveLength(11);
    expect(alexandriaEnrichment.metrics).toHaveLength(1);
    expect(alexandriaEnrichment.internalNotes).toHaveLength(1);
    expect(alexandriaEnrichment.initiatives.find((item) => item.id === 'initiative-alexandria-backend-modernization')?.type).toBe('initiative');
    expect(alexandriaEnrichment.initiatives.filter((item) => item.type === 'continuous-area')).toHaveLength(4);
    expect(alexandriaEnrichmentReport.valid).toBe(true);
  });
});
