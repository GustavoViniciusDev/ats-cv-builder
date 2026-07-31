# ATS CV Builder

MVP local para montagem determinística de currículos a partir de conteúdo profissional previamente aprovado.

## Executar

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. O perfil de demonstração fica em `src/data/profile.ts` e a configuração da vaga em `src/data/job-profile.json`.

## Regras do MVP

- A geração seleciona e ordena textos existentes; não há paráfrase nem uso de IA.
- IDs, evidências, termos obrigatórios e termos proibidos são validados antes da exportação.
- TXT e JSON podem ser baixados pela interface. A etapa seguinte é conectar o HTML a um worker Playwright para PDF A4.

## Testes

```bash
npm run typecheck
npm test
npm run lint
```
