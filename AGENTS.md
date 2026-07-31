## Visão geral

Este repositório contém o ATS CV Builder, uma aplicação local para gerar currículos personalizados a partir de uma base profissional estruturada.

A aplicação não utiliza IA em tempo de execução.

O sistema recebe uma base de carreira e uma especificação de vaga, seleciona conteúdo previamente aprovado e exporta um currículo em PDF, HTML, TXT e JSON.

## Regra fundamental

O sistema nunca pode inventar, inferir ou completar experiências profissionais.

Somente dados explícitos e verificados podem aparecer no currículo.

Quando uma tecnologia, resultado, métrica ou responsabilidade não possuir evidência na base, o sistema deve emitir alerta ou impedir a exportação, conforme a gravidade.

## Idioma

* Código, nomes técnicos e commits: inglês.
* Interface: português do Brasil.
* Dados do currículo: português do Brasil inicialmente.
* A arquitetura deve permitir outros idiomas no futuro sem implementar internacionalização completa no MVP.

## Stack obrigatória

* Next.js;
* TypeScript estrito;
* App Router;
* Tailwind CSS;
* Zod;
* React Hook Form;
* Playwright;
* Vitest;
* ESLint;
* Prettier.

Não adicione banco de dados, autenticação, Docker, serviços em nuvem ou APIs de IA no MVP sem uma decisão explícita.

## Arquitetura

Mantenha o domínio independente da interface.

A lógica de currículo deve ficar fora dos componentes React.

Módulos principais:

* profile;
* jobs;
* achievements;
* skills;
* resume;
* matching;
* validation;
* export;
* applications.

Evite classes quando funções e tipos forem suficientes.

Evite abstrações prematuras.

## Dados

Os dados são armazenados em JSON e validados por Zod.

Nunca leia arquivos JSON sem validação.

Todos os registros reutilizáveis devem possuir IDs estáveis.

Referências inválidas devem gerar erros compreensíveis.

Datas devem utilizar formato consistente.

## Conteúdo profissional

Nenhuma alteração automática de texto é permitida na geração.

São permitidos:

* seleção;
* remoção;
* ordenação;
* escolha entre variantes previamente aprovadas;
* agrupamento;
* formatação.

Não são permitidos:

* paráfrase automática;
* criação de métricas;
* transformação de pleno em sênior;
* adição de tecnologia por similaridade;
* afirmação de liderança sem evidência;
* preenchimento de lacunas;
* exagero de resultados.

## ATS

O template deve priorizar legibilidade e extração de texto.

Regras:

* uma coluna;
* sem foto;
* sem gráficos;
* sem barras de habilidade;
* sem tabelas complexas;
* sem texto oculto;
* sem palavras-chave invisíveis;
* sem informações essenciais apenas no cabeçalho ou rodapé;
* PDF com texto selecionável;
* seções com nomes convencionais;
* marcadores simples;
* até duas páginas por padrão.

Não apresente uma pontuação genérica de ATS.

Apresente validações objetivas e explicáveis.

## Qualidade

Antes de considerar uma tarefa concluída:

1. Execute lint.
2. Execute typecheck.
3. Execute testes.
4. Verifique erros no console.
5. Verifique a exportação.
6. Revise se algum dado profissional foi inventado.
7. Atualize documentação quando necessário.

Não ignore testes quebrados.

Não remova testes apenas para concluir uma tarefa.

## Segurança

* Não exponha dados pessoais desnecessariamente em logs.
* Não envie arquivos ou dados para serviços externos.
* Não armazene segredos no repositório.
* Não execute comandos destrutivos sem aprovação.
* Não altere arquivos fora do repositório.

## Git

Faça mudanças pequenas e relacionadas.

Sugira commits convencionais, como:

* `feat: add job profile validation`
* `feat: implement ATS resume renderer`
* `test: cover achievement selection`
* `docs: document local export workflow`
* `fix: prevent unverified skills in resume`

Não execute push ou publique o repositório sem autorização.

## Forma de trabalhar

Para tarefas grandes:

1. Investigue o código atual.
2. Explique o que encontrou.
3. Proponha um plano.
4. Identifique riscos.
5. Aguarde autorização quando a mudança afetar arquitetura ou dados.
6. Implemente em partes.
7. Execute e valide.

Ao concluir, informe:

* resumo;
* arquivos alterados;
* testes;
* decisões;
* limitações;
* próximos passos objetivos.
