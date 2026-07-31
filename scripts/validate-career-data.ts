import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { validateCareerData } from '../src/domain/career-data-validation.ts';
import { CareerDataValidationReportSchema } from '../src/domain/career-data-validation.ts';

export const defaultCurrentCv = 'src/data/current-cv/resume-base.json';
export const defaultAlexandriaEnrichment = 'src/data/current-cv/alexandria-enrichment.json';
export const defaultOutput = 'output/validation-career-data.json';

type Dependencies = {
  read: typeof readFileSync;
  makeDirectory: typeof mkdirSync;
  write: typeof writeFileSync;
  resolvePath: typeof resolve;
  log: (...messages: unknown[]) => void;
  error: (...messages: unknown[]) => void;
};

const defaultDependencies: Dependencies = {
  read: readFileSync,
  makeDirectory: mkdirSync,
  write: writeFileSync,
  resolvePath: resolve,
  log: console.log,
  error: console.error,
};

function argument(args: string[], name: string, fallback: string) {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}

export function runCareerDataValidation(
  args = process.argv.slice(2),
  injectedDependencies: Partial<Dependencies> = {},
) {
  const dependencies = { ...defaultDependencies, ...injectedDependencies };
  const currentCvPath = argument(args, '--current-cv', defaultCurrentCv);
  const enrichmentPath = argument(args, '--alexandria', defaultAlexandriaEnrichment);
  const variantsPath = argument(args, '--variants', 'src/data/current-cv/alexandria-editorial-variants.json');
  const profilesPath = argument(args, '--profiles', 'src/data/current-cv/resume-profiles.json');
  const versionsPath = argument(args, '--versions', 'src/data/current-cv/resume-versions.json');
  const output = argument(args, '--output', defaultOutput);

  let report;
  try {
    const currentCv = JSON.parse(dependencies.read(currentCvPath, 'utf8'));
    const enrichment = JSON.parse(dependencies.read(enrichmentPath, 'utf8'));
    let variants: unknown;
    let profiles: unknown;
    let versions: unknown;
    try {
      variants = JSON.parse(dependencies.read(variantsPath, 'utf8'));
    } catch {
      variants = undefined;
    }
    try {
      profiles = JSON.parse(dependencies.read(profilesPath, 'utf8'));
      versions = JSON.parse(dependencies.read(versionsPath, 'utf8'));
    } catch {
      profiles = undefined;
      versions = undefined;
    }
    report = validateCareerData(currentCv, enrichment, variants, {
      currentCv: currentCvPath,
      alexandriaEnrichment: enrichmentPath,
      alexandriaEditorialVariants: variantsPath,
      resumeProfiles: profilesPath,
      resumeVersions: versionsPath,
    }, undefined, profiles, versions);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    dependencies.error(`Falha ao validar os dados profissionais: ${message}`);
    return 1;
  }

  const validatedReport = CareerDataValidationReportSchema.parse(report);
  const absoluteOutput = dependencies.resolvePath(output);
  dependencies.makeDirectory(dirname(absoluteOutput), { recursive: true });
  dependencies.write(absoluteOutput, `${JSON.stringify(validatedReport, null, 2)}\n`);

  dependencies.log(`Validação integrada: ${validatedReport.valid ? 'válida' : 'inválida'}`);
  dependencies.log(`Erros: ${validatedReport.errors.length}`);
  dependencies.log(`Warnings: ${validatedReport.warnings.length}`);
  dependencies.log(`Infos: ${validatedReport.info.length}`);
  dependencies.log(`Relatório JSON: ${output}`);

  return validatedReport.valid ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = runCareerDataValidation();
}
