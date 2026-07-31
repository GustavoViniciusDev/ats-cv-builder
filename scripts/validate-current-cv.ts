import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { loadResumeBaseFile } from '../src/data/current-cv/loader.ts';
import { ValidationReportSchema } from '../src/domain/validation-report.ts';

export const defaultInput = 'src/data/current-cv/resume-base.json';
export const defaultOutput = 'output/validation-current-cv.json';

export type CliDependencies = {
  load: typeof loadResumeBaseFile;
  makeDirectory: typeof mkdirSync;
  write: typeof writeFileSync;
  resolvePath: typeof resolve;
  log: (...messages: unknown[]) => void;
  error: (...messages: unknown[]) => void;
};

const dependencies: CliDependencies = {
  load: loadResumeBaseFile,
  makeDirectory: mkdirSync,
  write: writeFileSync,
  resolvePath: resolve,
  log: console.log,
  error: console.error,
};

export function inputArgument(args: string[]) {
  const index = args.indexOf('--input');
  return index >= 0 && args[index + 1] ? args[index + 1] : defaultInput;
}

export function outputArgument(args: string[]) {
  const index = args.indexOf('--output');
  return index >= 0 && args[index + 1] ? args[index + 1] : defaultOutput;
}

function printList(
  log: CliDependencies['log'],
  label: string,
  count: number,
  messages: string[],
) {
  log(`${label}: ${count}`);
  messages.slice(0, 8).forEach((message) => log(`  - ${message}`));
  if (messages.length > 8) log(`  - ... e mais ${messages.length - 8}`);
}

export function runValidation(
  args = process.argv.slice(2),
  injectedDependencies: Partial<CliDependencies> = {},
) {
  const cli = { ...dependencies, ...injectedDependencies };
  const input = inputArgument(args);
  const output = outputArgument(args);
  let report;

  try {
    report = cli.load(input).report;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    cli.error(`Falha ao carregar ${input}: ${message}`);
    return 1;
  }

  const validatedReport = ValidationReportSchema.parse(report);
  const absoluteOutput = cli.resolvePath(output);
  cli.makeDirectory(dirname(absoluteOutput), { recursive: true });
  cli.write(absoluteOutput, `${JSON.stringify(validatedReport, null, 2)}\n`);

  cli.log(`Validação: ${validatedReport.valid ? 'válida' : 'inválida'}`);
  cli.log(`Arquivo: ${validatedReport.sourceFile}`);
  cli.log(`Registros: ${JSON.stringify(validatedReport.counts)}`);
  printList(cli.log, 'Erros', validatedReport.errors.length, validatedReport.errors.map((item) => `[${item.code}] ${item.message}`));
  printList(cli.log, 'Warnings', validatedReport.warnings.length, validatedReport.warnings.map((item) => `[${item.code}] ${item.message}`));
  printList(cli.log, 'Infos', validatedReport.info.length, validatedReport.info.map((item) => `[${item.code}] ${item.message}`));
  cli.log(`Relatório JSON: ${output}`);

  return validatedReport.valid ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = runValidation();
}
