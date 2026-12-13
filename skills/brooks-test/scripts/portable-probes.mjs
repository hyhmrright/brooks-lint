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

function typescript(source, entry, compiler, semantic) {
  assert.ok(compiler && isAbsolute(compiler), 'Provide the absolute path to a trusted TypeScript installation');
  const ts = createRequire(import.meta.url)(compiler);
  const file = ts.createSourceFile('target.ts', source, ts.ScriptTarget.Latest, true);
  assert.equal(file.parseDiagnostics.length, 0, 'Invalid TypeScript');
  const matches = file.statements.filter(n => ts.isFunctionDeclaration(n) && n.name?.text === entry && n.body);
  assert.equal(matches.length, 1, 'Expected one top-level implementation');
  const sites = [];
  function visit(node) {
    if (semantic) {
      if (ts.isFunctionLike(node)) return;
      const offset = pos => Buffer.byteLength(source.slice(0, pos));
      const span = n => [offset(n.getStart(file)), offset(n.end)];
      const add = (kind, n, parts = []) => sites.push({ kind, span: span(n), parts: parts.map(span) });
      if (semantic === 'effects') {
        if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
          node.expression.name.text === 'join' && node.arguments.length === 1) {
          const [arg] = node.arguments;
          if (ts.isStringLiteral(arg) && arg.text) add('delimiter', arg);
          if (ts.isBinaryExpression(arg) && arg.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken &&
            ts.isStringLiteral(arg.right)) {
            add('omit', arg, [arg.left, arg.right]);
            // Empty strings only distinguish these operators with a nonempty fallback.
            if (arg.right.text) add('falsy', arg.operatorToken);
          }
        }
        if (ts.isExpressionStatement(node) && ts.isBlock(node.parent) &&
          ts.isBinaryExpression(node.expression) && node.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
          add('skip', node);
        }
        ts.forEachChild(node, visit);
        return;
      }
      if (ts.isIfStatement(node)) add('branch', node.expression);
      if (ts.isConditionalExpression(node)) add('branch', node.condition);
      if (ts.isBinaryExpression(node) && ['&&', '||'].includes(node.operatorToken.getText(file))) {
        add('omit', node, [node.left, node.right]);
      }
      if (ts.isCallExpression(node) && node.arguments.length === 2 && !node.arguments.some(ts.isSpreadElement)) {
        add('swap', node, node.arguments);
      }
      ts.forEachChild(node, visit);
      return;
    }
    const token = ts.isBinaryExpression(node) ? node.operatorToken : ts.isCallExpression(node) ? node.expression : null;
    if (token) sites.push({ start: Buffer.byteLength(source.slice(0, token.getStart(file))), op: token.getText(file) });
    ts.forEachChild(node, visit);
  }
  visit(matches[0].body);
  return sites;
}

export function generate(path, source, entry, compiler, semantic = false) {
  assert.ok(typeof semantic === 'boolean' || semantic === 'effects');
  const args = semantic ? [entry, semantic === 'effects' ? 'effects' : 'semantic'] : [entry];
  assert.match(entry, /^[A-Za-z_][A-Za-z_0-9]*$/);
  const opts = { input: source, encoding: 'utf8', timeout: 60000, stdio: 'pipe' };
  const language = extname(path);
  let sites;
  if (language === '.py') {
    sites = JSON.parse(execFileSync('python3', ['-I', local('operator-sites.py'), ...args], opts));
  } else if (language === '.go') {
    sites = JSON.parse(execFileSync('go', ['run', local('operator-sites.go'), ...args], {
      ...opts, env: { ...process.env, GOENV: 'off', GOFLAGS: '', GOPROXY: 'off', GOWORK: 'off', GOTOOLCHAIN: 'local' },
    }));
  } else if (language === '.ts') sites = typescript(source, entry, compiler, semantic);
  else throw new Error('Unsupported source language');
  const bytes = Buffer.from(source);
  if (semantic) return { source: hash(bytes), language, entry, edits: semanticEdits(bytes, language, sites) };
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

// Include locations only. Keep replacements and test outcomes out of discovery.
export function entryInstructions(plan) {
  const lines = [...new Set(plan.edits.map(e => e.line))];
  assert.ok(lines.length, 'No mapped sites. Review the source directly.');
  const scope = plan.includeHelpers
    ? 'Score changes in the named function and in the helpers explicitly included in scope. Report other helper changes as unscored context after the summary. '
    : 'Score changes in the named function, including arguments it forwards. ' +
      'Report changes confined to helpers outside that function separately as unscored context after the summary. ';
  return 'For this named-entry review, use the following source line inventory of decisions and calls: ' +
    lines.join(', ') + '. For each line name the public outcome and the distinguishing assertion or surviving change. ' +
    'Also check missing sites. ' + scope +
    'Before scoring, group witnesses only when the same violated guarantee, defective decision and corrective assertion ' +
    'are shared. Keep independent failures separate even on the same line. Review all six risks.';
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
  const args = process.argv.slice(2);
  const inventory = args[0] === '--inventory';
  const semantic = args[0] === '--effects' ? 'effects' : inventory || args[0] === '--semantic';
  const [path, entry, compiler] = semantic ? args.slice(1) : args;
  const plan = generate(path, readFileSync(path, 'utf8'), entry, compiler, semantic);
  console.log(inventory ? entryInstructions(plan) : JSON.stringify(plan, null, 2));
}

// Keep each edit independent. Replacing a Go guard must still use its bindings.
function semanticEdits(bytes, language, sites) {
  const edits = new Map();
  const read = ([lo, hi]) => bytes.subarray(lo, hi).toString();
  for (const { kind, span, parts } of sites) {
    function emit([start, end], replacement) {
      const op = read([start, end]);
      if (op === replacement) return;
      const mutation = hash(Buffer.concat([bytes.subarray(0, start), Buffer.from(replacement), bytes.subarray(end)]));
      edits.set(mutation, { kind, start, op, replacement, line: read([0, start]).split('\n').length, mutation });
    }
    if (kind === 'repeat') {
      const [a, b] = parts;
      emit(a, read(b));
      emit(b, read(a));
    } else if (kind === 'delimiter') emit(span, '""');
    else if (kind === 'falsy') emit(span, '||');
    else if (kind === 'skip') emit(span, ';');
    else if (kind === 'drop') emit(span, '');
    else if (kind === 'branch') {
      for (const value of [false, true]) {
        if (language === '.go') emit(span, '(' + read(span) + ')' + (value ? ' || true' : ' && false'));
        else emit(span, language === '.py' ? (value ? 'True' : 'False') : String(value));
      }
    } else if (kind === 'omit') {
      for (const part of parts) emit(span, '(' + read(part) + ')');
    } else {
      assert.equal(kind, 'swap');
      const [a, b] = parts;
      if (read(a) !== read(b)) emit([a[0], b[1]], read(b) + read([a[1], b[0]]) + read(a));
    }
  }
  return [...edits.values()].sort((a, b) => a.start - b.start);
}
