// Offline only. Both historical suites pin all skill Markdown, including files
// that were never sent to the model. Never substitute guidance in a live run.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {cpSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {hash, read, root} from '../evals/research/focused-skill-retest/suite.mjs';

const suite = 'evals/research/focused-skill-retest';
const frozen = read(join(root, suite, 'freeze.json'));
const extra = read(join(root, 'scripts/focused-replay-guidance.json'));
const args = process.argv.slice(2);
assert(args.length === 0 || (args.length === 1 && args[0] === '--bounded'));

function historicalContent(file) {
  const marker = 'FILE ' + file + '\n';
  const prompt = frozen.cases.find(c => c.prompts.C.text.includes(marker));
  if (!prompt) return extra[file];
  const sections = prompt.prompts.C.text.split(marker);
  assert.equal(sections.length, 2, file);
  return sections[1].split('\n\nFILE ')[0];
}

const checkout = mkdtempSync(join(tmpdir(), 'brooks-focused-archive-'));
try {
  for (const name of ['evals', 'scripts', 'skills', 'docs', 'package.json']) {
    cpSync(join(root, name), join(checkout, name), {recursive: true});
  }
  for (const [file, digest] of Object.entries(frozen.sources)) {
    if (!file.startsWith('skills/') || !file.endsWith('.md')) continue;
    assert(/^skills\/(?:_shared|brooks-[a-z]+)\/[a-zA-Z-]+\.md$/.test(file), file);
    const content = historicalContent(file);
    assert.equal(typeof content, 'string', file);
    assert.equal(hash(content), digest, file);
    rmSync(join(checkout, file));
    writeFileSync(join(checkout, file), content, {flag: 'wx'});
  }
  // The bounded archive restores its four earlier revisions over this snapshot.
  const commands = args.length
    ? [[suite + '/archive-bounded.mjs']]
    : [[suite + '/suite.mjs', 'validate'], ['--test', suite + '/protocol.test.mjs']];
  for (const command of commands) {
    execFileSync(process.execPath, command, {cwd: checkout, stdio: 'inherit', timeout: 900000});
  }
} finally {
  rmSync(checkout, {recursive: true, force: true});
}
