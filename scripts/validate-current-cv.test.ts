import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { currentCv } from '../src/data/current-cv';
import {
  defaultOutput,
  outputArgument,
  runValidation,
} from './validate-current-cv';

const temporaryDirectories: string[] = [];
const quietDependencies = { log: () => undefined, error: () => undefined };

function temporaryDirectory() {
  const directory = mkdtempSync(join(tmpdir(), 'ats-cv-validation-'));
  temporaryDirectories.push(directory);
  return directory;
}

afterEach(() => {
  temporaryDirectories.splice(0).forEach((directory) => {
    rmSync(directory, { recursive: true, force: true });
  });
});

describe('validate-current-cv CLI', () => {
  it('keeps the default output path when --output is omitted', () => {
    expect(outputArgument([])).toBe(defaultOutput);
  });

  it('writes to a customized output path and creates its directory', () => {
    const directory = temporaryDirectory();
    const output = join(directory, 'nested', 'custom-report.json');

    expect(runValidation(['--output', output], quietDependencies)).toBe(0);
    expect(existsSync(output)).toBe(true);
  });

  it('isolates two simultaneous executions in different files', async () => {
    const firstDirectory = temporaryDirectory();
    const secondDirectory = temporaryDirectory();
    const firstOutput = join(firstDirectory, 'first', 'report.json');
    const secondOutput = join(secondDirectory, 'second', 'report.json');

    const results = await Promise.all([
      Promise.resolve().then(() => runValidation(['--output', firstOutput], quietDependencies)),
      Promise.resolve().then(() => runValidation(['--output', secondOutput], quietDependencies)),
    ]);

    expect(results).toEqual([0, 0]);
    expect(existsSync(firstOutput)).toBe(true);
    expect(existsSync(secondOutput)).toBe(true);
    const firstReport = JSON.parse(readFileSync(firstOutput, 'utf8'));
    const secondReport = JSON.parse(readFileSync(secondOutput, 'utf8'));
    expect(firstReport.valid).toBe(true);
    expect(secondReport.valid).toBe(true);
    expect(firstReport.counts).toEqual(secondReport.counts);
  });

  it('returns a non-zero exit code for an invalid input', () => {
    const directory = temporaryDirectory();
    const input = join(directory, 'invalid.json');
    const output = join(directory, 'invalid-report.json');
    const invalid = structuredClone(currentCv);
    invalid.companies[1].id = invalid.companies[0].id;
    writeFileSync(input, JSON.stringify(invalid));

    expect(runValidation(['--input', input, '--output', output], quietDependencies)).toBe(1);
    expect(existsSync(output)).toBe(true);
  });

  it('never writes the official report when using temporary output paths', () => {
    const officialPath = resolve(defaultOutput);
    const before = existsSync(officialPath) ? readFileSync(officialPath, 'utf8') : undefined;
    const directory = temporaryDirectory();
    const output = join(directory, 'temporary-report.json');

    expect(runValidation(['--output', output], quietDependencies)).toBe(0);

    const after = existsSync(officialPath) ? readFileSync(officialPath, 'utf8') : undefined;
    expect(after).toBe(before);
  });
});
