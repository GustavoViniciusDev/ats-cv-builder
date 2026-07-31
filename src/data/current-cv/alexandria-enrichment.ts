import enrichment from './alexandria-enrichment.json';
import { AlexandriaEnrichmentSchema } from '../../domain/schemas.ts';
import { currentCv } from './index.ts';
import { validateAlexandriaEnrichment } from '../../domain/alexandria-enrichment-validation.ts';

export const alexandriaEnrichment = AlexandriaEnrichmentSchema.parse(enrichment);
export const alexandriaEnrichmentReport = validateAlexandriaEnrichment(
  alexandriaEnrichment,
  currentCv,
);
