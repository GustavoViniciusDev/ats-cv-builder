import { alexandriaEditorialVariants } from './editorial-variants';
import { alexandriaEnrichment } from './alexandria-enrichment';
import { currentCv } from './index';
import { resumeProfiles } from './resume-profiles';
import { resumeVersions } from './resume-versions';
import { buildResumeDocument } from '../../domain/resume-document';
import { ResumeDocumentSchema } from '../../domain/schemas';

const profile = resumeProfiles.find((item) => item.id === 'resume-profile-backend-node-typescript');
const version = resumeVersions.find((item) => item.id === 'resume-version-backend-node-typescript-v1');

if (!profile || !version) throw new Error('Perfil ou versão Backend Node.js/TypeScript não encontrado.');

export const backendNodeTypescriptDocument = ResumeDocumentSchema.parse(
  buildResumeDocument(currentCv, alexandriaEnrichment, alexandriaEditorialVariants, profile, version),
);
