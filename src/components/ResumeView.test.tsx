import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { backendNodeTypescriptDocument } from '../data/current-cv/resume-document';
import { ResumeView } from './ResumeView';

describe('ResumeView', () => {
  it('renders the public resume sections without internal metadata', () => {
    const html = renderToStaticMarkup(<ResumeView document={backendNodeTypescriptDocument} />);
    expect(html).toContain('Resumo profissional');
    expect(html).toContain('Experiência profissional');
    expect(html).toContain('Competências técnicas');
    expect(html).toContain('Projetos');
    expect(html).toContain('Formação');
    expect(html).toContain('Idiomas');
    expect(html).toContain('Exportar PDF');
    expect(html).toContain('no-print');
    expect(html).not.toContain('variant-alexandria-structured-services-default');
    expect(html).not.toContain('metric-alexandria-active-users');
  });

  it('renders the dedicated route view without controls', () => {
    const html = renderToStaticMarkup(<ResumeView document={backendNodeTypescriptDocument} showControls={false} />);
    expect(html).not.toContain('Exportar PDF');
    expect(html).not.toContain('Imprimir');
  });
});
