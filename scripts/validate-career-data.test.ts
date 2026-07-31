import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { defaultOutput, runCareerDataValidation } from './validate-career-data';

const directories: string[] = [];
const quiet = { log: () => undefined, error: () => undefined };

afterEach(() => {
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

describe('validate:career-data CLI', () => {
  it('writes a valid integrated report and returns zero', () => {
    const directory = mkdtempSync(join(tmpdir(), 'ats-career-validation-'));
    directories.push(directory);
    const output = join(directory, 'nested', 'report.json');
    expect(runCareerDataValidation(['--output', output], quiet)).toBe(0);
    expect(existsSync(output)).toBe(true);
    expect(JSON.parse(readFileSync(output, 'utf8')).valid).toBe(true);
  });

  it('returns a non-zero code for a broken cross-file reference', () => {
    const directory = mkdtempSync(join(tmpdir(), 'ats-career-validation-'));
    directories.push(directory);
    const input = join(directory, 'resume-invalid.json');
    const output = join(directory, 'report.json');
    const resume = JSON.parse(readFileSync('src/data/current-cv/resume-base.json', 'utf8'));
    resume.skills[0].evidence.responsibilityIds = ['responsibility-missing'];
    writeFileSync(input, JSON.stringify(resume));
    expect(runCareerDataValidation(['--current-cv', input, '--output', output], quiet)).toBe(1);
  });

  it('returns a non-zero code and writes a report when variants are absent', () => {
    const directory = mkdtempSync(join(tmpdir(), 'ats-career-validation-'));
    directories.push(directory);
    const output = join(directory, 'missing-variants-report.json');
    expect(runCareerDataValidation(['--variants', join(directory, 'missing.json'), '--output', output], quiet)).toBe(1);
    expect(JSON.parse(readFileSync(output, 'utf8')).valid).toBe(false);
  });

  it('keeps the official output path as the default', () => {
    expect(defaultOutput).toBe('output/validation-career-data.json');
  });
});
