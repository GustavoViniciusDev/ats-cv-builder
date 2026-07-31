import { describe, expect, it } from 'vitest';
import { alexandriaEditorialVariants } from '../data/current-cv/editorial-variants';
import { alexandriaEnrichment } from '../data/current-cv/alexandria-enrichment';
import { currentCv } from '../data/current-cv';
import { resumeProfiles } from '../data/current-cv/resume-profiles';
import { resumeVersions } from '../data/current-cv/resume-versions';
import { ResumeDocumentSchema } from './schemas';
import { buildResumeDocument } from './resume-document';

describe('resume document', () => {
  it('builds the Backend Node.js/TypeScript document with five Alexandria variants', () => {
    const document = buildResumeDocument(currentCv, alexandriaEnrichment, alexandriaEditorialVariants, resumeProfiles[0], resumeVersions[0]);
    expect(ResumeDocumentSchema.parse(document)).toEqual(document);
    const alexandria = document.experiences.find((experience) => experience.experienceId === 'experience-alexandria');
    expect(alexandria?.bullets).toHaveLength(5);
    expect(alexandria?.bullets[0]).toContain('Node.js, TypeScript e Fastify');
    expect(document.skills).toContain('Node.js');
    expect(document.skills).toContain('Docker');
    expect(document.summary).toBe(currentCv.profile.approvedSummaries[0].text);
  });

  it('keeps current achievements for other experiences', () => {
    const document = buildResumeDocument(currentCv, alexandriaEnrichment, alexandriaEditorialVariants, resumeProfiles[0], resumeVersions[0]);
    const solis = document.experiences.find((experience) => experience.experienceId === 'experience-solis-educacional');
    expect(solis?.bullets).toContain('Desenvolvimento Full Stack com Laravel, PHP, Vue.js, MySQL e APIs REST.');
  });
});
