import { ResumeDocumentSchema } from './schemas';
import { resumeProfiles } from '../data/current-cv/resume-profiles';
import { resumeVersions } from '../data/current-cv/resume-versions';
import { alexandriaEditorialVariants } from '../data/current-cv/editorial-variants';
import { alexandriaEnrichment } from '../data/current-cv/alexandria-enrichment';
import { currentCv } from '../data/current-cv';
import { validateResumeConfigurations } from './resume-configuration-validation';

export function validatePublicResumeDocument(document: unknown) {
  const parsed = ResumeDocumentSchema.safeParse(document);
  if (!parsed.success) return { valid: false, message: 'ResumeDocument inválido.' };
  const configuration = validateResumeConfigurations(resumeProfiles, resumeVersions, currentCv, alexandriaEnrichment, alexandriaEditorialVariants);
  if (!configuration.valid) return { valid: false, message: 'A versão pronta do currículo possui referências inválidas.' };
  const version = resumeVersions.find((item) => item.id === 'resume-version-backend-node-typescript-v1');
  if (!version || version.status !== 'ready') return { valid: false, message: 'A versão do currículo não está pronta.' };
  return { valid: true, message: 'ok' };
}
