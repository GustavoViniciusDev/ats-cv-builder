# Relatório de importação do currículo-base

Fonte analisada: `import/Gustavo_Vinicius_CV_pt_BR.pdf`.

Todos os registros importados usam a origem `{ "type": "current-cv", "reference": "Gustavo_Vinicius_CV_pt_BR.pdf" }`. Os textos foram preservados em português e com a capitalização observada no PDF.

## Decisões de modelagem

- `Company` representa somente a organização; o cargo e o período estão em `Experience`.
- Cada bullet profissional virou um `Achievement` ligado a uma experiência.
- Skills da seção técnica e competências principais foram marcadas como evidência global. Relações com achievements foram adicionadas somente quando o achievement menciona explicitamente o termo.
- Os três projetos permanecem independentes, sem empresa, experiência ou tecnologia associada.
- A formação não recebeu datas, pois o PDF não informa datas.
- `Sistema Fiep (SENAI)` foi mantido como uma única organização.
- Os períodos sobrepostos foram preservados.

## Alterações de representação

- O marcador visual de bullet (`•`) foi removido de `approvedText`; a separação em registros representa a mesma estrutura sem misturar formatação ao conteúdo.
- O nome, o resumo, os títulos de cargo e as descrições foram encapsulados como conteúdo aprovado, com `verified: true` e origem do PDF.
- Os labels de portfólio, GitHub e LinkedIn preservam o texto do PDF. Os campos `url` recebem a forma navegável com `https://`.
- Os nomes dos projetos foram separados do texto após `:` apenas para atender ao modelo `name`/`description`; o texto descritivo permanece inalterado.

## Não importado ou não inferido

- Não foram adicionadas certificações, formações, datas, empresas, tecnologias ou idiomas ausentes do PDF.
- Nenhuma tecnologia foi associada aos projetos, pois o PDF não faz essa associação de forma explícita.
- Não foram criadas métricas além da menção original a mais de 65 mil usuários ativos.

## Enriquecimento da Alexandria

- `initiative` representa uma iniciativa delimitada; `continuous-area` representa uma área contínua de atuação.
- As áreas contínuas permanecem com status `in-progress`, que indica atividade corrente e não percentual de conclusão.
- A responsabilidade de colaboração com áreas não técnicas é transversal à experiência, mas foi vinculada à área de CRM e plataformas internas porque o modelo atual relaciona responsibilities por meio de iniciativas.
- `npm run validate:career-data` é a validação recomendada antes da geração de qualquer currículo, pois verifica conjuntamente o currículo-base, o enriquecimento da Alexandria e as referências entre os dois arquivos.
