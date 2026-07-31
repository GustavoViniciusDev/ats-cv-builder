import { expect, test } from '@playwright/test';

test('renders the ATS resume without internal metadata', async ({ page }) => {
  await page.goto('/resume/backend-node-typescript');
  await expect(page.getByRole('heading', { name: 'Gustavo Vinicius' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Experiência profissional' })).toBeVisible();
  await expect(page.getByText('variant-alexandria-structured-services-default')).toHaveCount(0);
});

test('PDF endpoint returns the expected downloadable file', async ({ request }) => {
  const response = await request.post('/api/resume/pdf');
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toContain('application/pdf');
  expect(response.headers()['content-disposition']).toContain('gustavo-vinicius-backend-node-typescript.pdf');
});

test('edita, salva e recarrega uma versão local', async ({ page }) => {
  await page.goto('/resume-builder');
  await page.getByLabel('Cargo').fill('Backend Engineer');
  const firstBullet = page.getByLabel('Personalizar currículo').getByText('Desenvolvimento de serviços de backend com Node.js, TypeScript e Fastify', { exact: false });
  await expect(firstBullet).toBeVisible();
  await firstBullet.locator('..').locator('input[type="checkbox"]').uncheck();
  await page.getByText(/^Skills \(/).click();
  await page.getByLabel('Pesquisar skills').fill('Docker');
  await page.getByLabel('Docker').check();
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('Versão salva.', { exact: false })).toBeVisible();
  await page.reload();
  await page.getByLabel('Versões salvas').selectOption({ label: 'Backend Node.js/TypeScript v1' });
  await expect(page.getByText('Backend Engineer')).toBeVisible();
});

test('adapta uma vaga no celular e recupera a versão', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/resume-builder');
  await page.getByLabel('Descrição original da vaga').fill('Buscamos Backend Engineer com Node.js e TypeScript.');
  await page.getByRole('button', { name: 'Gerar prompt para o ChatGPT' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Fechar' }).click();
  const analysis = {
    schemaVersion: '1.0', company: 'Empresa X', targetRole: 'Backend Engineer', language: 'pt-BR', profileId: 'resume-profile-backend-node-typescript',
    vacancyAnalysis: { normalizedTitle: 'Backend Engineer', seniority: 'senior', requiredKeywords: ['Node.js'], preferredKeywords: [], responsibilities: [], technologies: [], domainKeywords: [] },
    selectedVariantIds: ['variant-alexandria-structured-services-default'], selectedAchievementIds: [], selectedSkillIds: ['skill-nodejs'], selectedProjectIds: [], selectedEducationIds: [], selectedLanguageIds: ['language-portugues'], keywordCoverage: [{ keyword: 'Node.js', status: 'supported', sourceIds: ['variant-alexandria-structured-services-default'], explanation: 'Evidência pública.' }], warnings: [],
  };
  await page.getByLabel('JSON da análise do ChatGPT').fill(JSON.stringify(analysis));
  await page.getByRole('button', { name: 'Validar e aplicar' }).click();
  await expect(page.getByLabel('Cargo')).toHaveValue('Backend Engineer');
  await page.getByRole('button', { name: 'Prévia', exact: true }).last().click();
  await expect(page.getByText('Backend Engineer').last()).toBeVisible();
  await page.getByRole('button', { name: 'Configuração', exact: true }).last().click();
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await page.reload();
  await page.getByLabel('Versões salvas').selectOption({ label: 'Backend Node.js/TypeScript v1' });
  await page.getByRole('button', { name: 'Prévia', exact: true }).last().click();
  await expect(page.getByText('Backend Engineer').last()).toBeVisible();
});

test('impressão oculta os controles do editor', async ({ page }) => {
  await page.goto('/resume-builder');
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('heading', { name: 'Gustavo Vinicius' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Personalizar currículo' })).toBeHidden();
});
