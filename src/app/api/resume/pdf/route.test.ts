import { describe, expect, it } from 'vitest';
import { validatePublicResumeDocument } from '../../../../domain/public-resume-validation';
import { backendNodeTypescriptDocument } from '../../../../data/current-cv/resume-document';

describe('resume PDF route validation', () => {
  it('accepts the ready public document', () => {
    expect(validatePublicResumeDocument(backendNodeTypescriptDocument)).toEqual({ valid: true, message: 'ok' });
  });

  it('rejects an invalid document before launching Chromium', () => {
    expect(validatePublicResumeDocument({ experiences: [] })).toEqual({ valid: false, message: 'ResumeDocument inválido.' });
  });
});
