import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  validateResumeBase,
  ValidationReport,
} from '../../domain/validation-report.ts';

export function loadResumeBaseFile(
  inputPath: string,
): { input: unknown; report: ValidationReport } {
  const absolutePath = resolve(inputPath);
  const input = JSON.parse(readFileSync(absolutePath, 'utf8')) as unknown;
  return {
    input,
    report: validateResumeBase(input, inputPath),
  };
}
