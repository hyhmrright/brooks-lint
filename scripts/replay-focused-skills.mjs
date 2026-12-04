// Restore only historical audit inputs in a disposable offline checkout.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {cpSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {hash, read, root} from '../evals/research/focused-skill-retest/suite.mjs';

const suite = 'evals/research/focused-skill-retest';
const frozen = read(join(root, suite, 'freeze.json'));
const prompt = frozen.cases.find(c => c.mode === 'audit').prompts.C.text;
const checkout = mkdtempSync(join(tmpdir(), 'brooks-focused-archive-'));
try {
  for (const name of ['evals', 'scripts', 'skills', 'docs', 'package.json']) {
    cpSync(join(root, name), join(checkout, name), {recursive: true});
  }
  for (const name of ['SKILL.md', 'architecture-guide.md']) {
    const file = 'skills/brooks-audit/' + name;
    const sections = prompt.split('FILE ' + file + '\n');
    assert.equal(sections.length, 2, file);
    const content = sections[1].split('\n\nFILE ')[0];
    assert.equal(hash(content), frozen.sources[file], file);
    rmSync(join(checkout, file));
    writeFileSync(join(checkout, file), content, {flag: 'wx'});
  }
  console.log('Offline focused-skill replay using both frozen audit files.');
  for (const args of [[suite + '/suite.mjs', 'validate'], ['--test', suite + '/protocol.test.mjs']]) {
    execFileSync(process.execPath, args, {cwd: checkout, stdio: 'inherit', timeout: 900000});
  }
} finally {
  rmSync(checkout, {recursive: true, force: true});
}
