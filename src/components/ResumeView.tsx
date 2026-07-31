'use client';

import React from 'react';
import type { ResumeBuilderConfiguration, ResumeDocument } from '../domain/schemas';

export function ResumeView({ document, showControls = true, pdfConfiguration }: { document: ResumeDocument; showControls?: boolean; pdfConfiguration?: ResumeBuilderConfiguration }) {
  const exportPdf = async () => {
    const response = await fetch('/api/resume/pdf', { method: 'POST', headers: pdfConfiguration ? { 'content-type': 'application/json' } : undefined, body: pdfConfiguration ? JSON.stringify(pdfConfiguration) : undefined });
    if (!response.ok) throw new Error('Não foi possível gerar o PDF.');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = response.headers.get('content-disposition')?.match(/filename="([^"]+)/)?.[1] ?? 'gustavo-vinicius-backend-node-typescript.pdf';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <article className="resume-page" aria-labelledby="resume-title">
      {showControls && <div className="resume-actions no-print"><button type="button" onClick={exportPdf}>Exportar PDF</button><button type="button" className="secondary" onClick={() => window.print()}>Imprimir</button></div>}
      <header className="resume-header">
        <h1 id="resume-title">{document.personalInfo.name}</h1>
        <p className="resume-headline">{document.headline}</p>
        <p className="resume-contact">{document.personalInfo.location} · {document.personalInfo.email}{document.personalInfo.phone ? ` · ${document.personalInfo.phone}` : ''}</p>
        {document.personalInfo.links.length > 0 && <p className="resume-links">{document.personalInfo.links.map((link) => <a key={link.url} href={link.url}>{link.label}</a>)}</p>}
      </header>

      {document.summary && <section><h2>Resumo profissional</h2><p>{document.summary}</p></section>}
      <section><h2>Experiência profissional</h2>{document.experiences.map((experience) => <article className="resume-experience" key={experience.experienceId}><h3>{experience.title} — {experience.companyName}</h3><p className="resume-period">{experience.startDate} – {experience.endDate ?? 'Atual'}</p><ul>{experience.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul></article>)}</section>
      <section><h2>Competências técnicas</h2><p>{document.skills.join(' · ')}</p></section>
      <section><h2>Projetos</h2>{document.projects.map((project) => <article className="resume-project" key={project.id}><h3>{project.name}</h3><p>{project.description.text}</p></article>)}</section>
      <section><h2>Formação</h2>{document.education.map((item) => <p key={item.id}>{item.title} — {item.institution}</p>)}</section>
      <section><h2>Idiomas</h2>{document.languages.map((item) => <p key={item.id}>{item.name} — {item.proficiency}</p>)}</section>
    </article>
  );
}
