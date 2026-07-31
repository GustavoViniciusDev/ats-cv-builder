import { alexandriaEditorialVariants } from './editorial-variants';
import { alexandriaEnrichment } from './alexandria-enrichment';
import { currentCv } from './index';
import { resumeProfiles } from './resume-profiles';
import { resumeVersions } from './resume-versions';

export const resumeBuilderData = {
  resume: currentCv,
  enrichment: alexandriaEnrichment,
  variants: alexandriaEditorialVariants,
  profiles: resumeProfiles,
  versions: resumeVersions,
};
