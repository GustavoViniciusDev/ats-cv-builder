import { alexandriaEnrichment } from '../src/data/current-cv/alexandria-enrichment.ts';
import { currentCv } from '../src/data/current-cv/index.ts';
import { validateAlexandriaEnrichment } from '../src/domain/alexandria-enrichment-validation.ts';

const report = validateAlexandriaEnrichment(alexandriaEnrichment, currentCv);

console.log(`Validação Alexandria: ${report.valid ? 'válida' : 'inválida'}`);
console.log(`Iniciativas: ${report.counts.initiatives}`);
console.log(`Responsibilities: ${report.counts.responsibilities}`);
console.log(`Achievements: ${report.counts.achievements}`);
console.log(`Métricas: ${report.counts.metrics}`);
console.log(`Notas internas: ${report.counts.internalNotes}`);
console.log(`Erros: ${report.errors.length}`);
report.errors.forEach((issue) => console.log(`  - [${issue.code}] ${issue.message}`));
console.log(`Warnings: ${report.warnings.length}`);
report.warnings.forEach((issue) => console.log(`  - [${issue.code}] ${issue.message}`));
console.log(`Infos: ${report.info.length}`);
report.info.forEach((issue) => console.log(`  - [${issue.code}] ${issue.message}`));

if (!report.valid) process.exitCode = 1;
