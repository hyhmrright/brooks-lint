import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { isAbsolute } from 'node:path';
import { planFor } from './behavior-panel.mjs';
import { digest } from './codex-eval.mjs';
import { inventory } from '../skills/brooks-test/scripts/behavior-inventory.mjs';

function typeScript(file, entry, compiler) {
  assert.ok(compiler && isAbsolute(compiler), 'Supply a trusted TypeScript compiler path');
  const ts = createRequire(import.meta.url)(compiler);
  const source = ts.createSourceFile(file.path, file.content, ts.ScriptTarget.Latest, true);
  assert.equal(source.parseDiagnostics.length, 0);
  const functions = source.statements.flatMap(s => ts.isVariableStatement(s)
    ? s.declarationList.declarations.filter(d => d.name.getText(source) === entry).map(d => d.initializer)
    : ts.isFunctionDeclaration(s) && s.name?.text === entry && s.body ? [s] : []);
  assert.equal(functions.length, 1);
  assert.ok(functions[0] && ts.isFunctionLike(functions[0]) && functions[0].body);
  const sites = [];
  const line = pos => source.getLineAndCharacterOfPosition(pos).line + 1;
  function emit(node, kind) {
    const start = node.getStart(source);
    const id = digest(JSON.stringify([file.path, entry, kind, start, node.end]));
    sites.push({ id, scope: entry, kind, line: line(start), end: line(node.end - 1), text: node.getText(source) });
  }
  function visit(n) {
    // A directly returned closure is part of a curried entry.
    if (ts.isFunctionLike(n) && !ts.isReturnStatement(n.parent)) return;
    if (ts.isIfStatement(n)) emit(n.expression, 'If');
    if (ts.isConditionalExpression(n)) emit(n.condition, 'IfExp');
    if (ts.isWhileStatement(n) || ts.isDoStatement(n)) emit(n.expression, 'While');
    if (ts.isForStatement(n) && n.condition) emit(n.condition, 'For');
    if (ts.isForOfStatement(n)) emit(n.expression, 'iterate');
    if (ts.isCallExpression(n)) emit(n, 'Call');
    if (ts.isThrowStatement(n)) emit(n, 'Raise');
    if (ts.isReturnStatement(n) && !(n.expression && ts.isFunctionLike(n.expression))) emit(n, 'Return');
    if (ts.isBinaryExpression(n)) {
      const op = n.operatorToken.kind;
      if (op >= ts.SyntaxKind.FirstAssignment && op <= ts.SyntaxKind.LastAssignment) emit(n, 'update');
      if (['&&', '||'].includes(n.operatorToken.getText(source))) {
        for (const child of [n.left, n.right]) emit(child, n.operatorToken.getText(source));
      }
    }
    ts.forEachChild(n, visit);
  }
  const body = functions[0].body;
  if (!ts.isBlock(body)) emit(body, 'Return');
  visit(body);
  return inventory([{ path: file.path, digest: digest(file.content), sites }]);
}

export function duties(file, entry, compiler) {
  const plan = file.path.endsWith('.ts') ? typeScript(file, entry, compiler) : planFor(file);
  const rows = plan.rows.filter(r => r.scope === entry);
  assert.ok(rows.length, 'Missing entry');
  const sites = rows.filter(r => r.kind !== 'Call' ||
    !rows.some(s => s.kind !== 'Call' && s.line <= r.line && s.end >= r.end && s.text.includes(r.text)));
  return sites.map(({ id, line, kind, text, probe }) => {
    const question = /^(If|IfExp|And|Or|&&|\|\|)$/.test(kind) ?
      'check equality, either side and earlier guards masking this decision' :
      ['While', 'iterate', 'For'].includes(kind) ? 'zero, one, two and repeated passes with a non-default argument' :
      ['update', 'AugAssign', 'Call'].includes(kind) ? 'check argument substitution, dropped update and accumulated effects' :
      probe;
    return { id, line, kind, text, question };
  });
}
