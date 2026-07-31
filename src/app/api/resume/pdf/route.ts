import { chromium } from 'playwright';
import { NextResponse } from 'next/server';
import { backendNodeTypescriptDocument } from '../../../../data/current-cv/resume-document';
import { resumeBuilderData } from '../../../../data/current-cv/resume-builder-data';
import { buildResumeDocumentFromConfiguration, safePdfFilename } from '../../../../domain/resume-builder';
import { validatePublicResumeDocument } from '../../../../domain/public-resume-validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let document = backendNodeTypescriptDocument;
  let configuration;
  try {
    const body = await request.text();
    if (body.trim()) {
      const built = buildResumeDocumentFromConfiguration(JSON.parse(body), resumeBuilderData);
      document = built.document;
      configuration = built.configuration;
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Configuração inválida.' }, { status: 422 });
  }
  const validation = validatePublicResumeDocument(document);
  if (!validation.valid) return NextResponse.json({ error: validation.message }, { status: 422 });
  const origin = request.headers.get('origin') ?? `http://${request.headers.get('host') ?? 'localhost:3000'}`;
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch {
    return NextResponse.json({ error: 'Geração server-side indisponível: Chromium não pôde ser iniciado.' }, { status: 503 });
  }
  try {
    const page = await browser.newPage();
    const query = configuration ? `?config=${encodeURIComponent(JSON.stringify(configuration))}` : '';
    await page.goto(`${origin}/resume/backend-node-typescript${query}`, { waitUntil: 'networkidle' });
    const pdf = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '14mm', right: '14mm', bottom: '14mm', left: '14mm' } });
    const filename = configuration ? safePdfFilename(resumeBuilderData.resume.profile.name, configuration.targetRole, configuration.company) : 'gustavo-vinicius-backend-node-typescript.pdf';
    return new Response(new Uint8Array(pdf), { status: 200, headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${filename}"` } });
  } finally {
    await browser.close();
  }
}
