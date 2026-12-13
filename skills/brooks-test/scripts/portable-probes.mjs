// Source only. Invoke trusted parsers on data and return edits, never execute a target.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const local = name => fileURLToPath(new URL(name, import.meta.url));
export const design = JSON.parse(readFileSync(local('probe-design.json'), 'utf8'));
export const hash = s => createHash('sha256').update(s).digest('hex');

function typescript(source, entry, compiler) {
  assert.ok(compiler && isAbsolute(compiler), 'Provide the absolute path to a trusted TypeScript installation');
  const ts = createRequire(import.meta.url)(compiler);
  const file = ts.createSourceFile('target.ts', source, ts.ScriptTarget.Latest, true);
  assert.equal(file.parseDiagnostics.length, 0, 'Invalid TypeScript');
  const matches = file.statements.filter(n => ts.isFunctionDeclaration(n) && n.name?.text === entry && n.body);
  assert.equal(matches.length, 1, 'Expected one top-level implementation');
  const sites = [];
  function visit(node) {
    const token = ts.isBinaryExpression(node) ? node.operatorToken : ts.isCallExpression(node) ? node.expression : null;
    if (token) sites.push({ start: Buffer.byteLength(source.slice(0, token.getStart(file))), op: token.getText(file) });
    ts.forEachChild(node, visit);
  }
  visit(matches[0].body);
  return sites;
}

export function generate(path, source, entry, compiler) {
  assert.match(entry, /^[A-Za-z_][A-Za-z_0-9]*$/);
  const opts = { input: source, encoding: 'utf8', timeout: 60000, stdio: 'pipe' };
  const language = extname(path);
  let sites;
  if (language === '.py') {
    sites = JSON.parse(execFileSync('python3', ['-I', local('operator-sites.py'), entry], opts));
  } else if (language === '.go') {
    sites = JSON.parse(execFileSync('go', ['run', local('operator-sites.go'), entry], {
      ...opts, env: { ...process.env, GOENV: 'off', GOFLAGS: '', GOPROXY: 'off', GOWORK: 'off', GOTOOLCHAIN: 'local' },
    }));
  } else if (language === '.ts') sites = typescript(source, entry, compiler);
  else throw new Error('Unsupported source language');
  const bytes = Buffer.from(source);
  const edits = sites.sort((a, b) => a.start - b.start).flatMap(({ start, op }) => {
    if (!Object.hasOwn(design.operators, op)) return [];
    const end = start + Buffer.byteLength(op);
    assert.equal(bytes.subarray(start, end).toString(), op);
    return design.operators[op].map(replacement => ({
      start, op, replacement, line: bytes.subarray(0, start).toString().split('\n').length,
      mutation: hash(Buffer.concat([bytes.subarray(0, start), Buffer.from(replacement), bytes.subarray(end)])),
    }));
  });
  assert.equal(new Set(edits.map(e => e.mutation)).size, edits.length);
  return { source: hash(bytes), language, entry, edits };
}

export function inputs(domain) {
  const axes = { integer: design.axis, real: design.axis.flatMap(n => [n, ...design.fractions.map(f => n + f)]),
    unit: [0, ...design.fractions, 1], optionalInteger: [undefined, ...design.axis] };
  assert.ok(Array.isArray(domain) && domain.length && domain.length <= 3);
  return domain.reduce((rows, name, i) => {
    assert.ok(Object.hasOwn(axes, name) && (name !== 'optionalInteger' || i === domain.length - 1));
    return rows.flatMap(row => axes[name].map(x => x === undefined ? row : [...row, x]));
  }, [[]]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [path, entry, compiler] = process.argv.slice(2);
  console.log(JSON.stringify(generate(path, readFileSync(path, 'utf8'), entry, compiler), null, 2));
}
