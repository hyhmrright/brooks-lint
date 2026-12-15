// Exploratory operators added after inspecting responses. No model text
// enters the generators. These edits have a separate measurement scope.
import assert from 'node:assert/strict';
import { digest } from './codex-eval.mjs';
import { domain, projects, generate } from './edit111-design.mjs';

export function extraEdits(i,source) {
  const rows = [];
  const lines = source.split('\n');
  function emit(pattern,replacements,kind) {
    const k = lines.findIndex(s => pattern.test(s));
    assert.ok(k >= 0);
    const original = lines[k];
    for (const replacement of replacements) {
      const changed = original.replace(pattern,replacement);
      const id = digest(JSON.stringify([projects[i].commit,k,changed]));
      rows.push({id,line:k+1,original,changed,kind});
    }
  }
  if (i === 0) {
    const loop = lines.find(s => s.includes('for i := min; i <= max; i += step'));
    assert.ok(loop);
    const k = lines.indexOf(loop);
    for (let n = 0; n < 4; n++) {
      const changed = loop.replace(':= min',':= uint('+n+')');
      rows.push({id:digest(JSON.stringify([projects[i].commit,k,changed])),line:k+1,
        original:loop,changed,kind:'typed start'});
    }
    const stops = new Set(domain(0).map(([,max]) => 'i <= max && i <= '+max));
    stops.add('i <= max && min != max');
    // The loop only runs for step >= 2. Subtract at most two to avoid
    // unsigned wraparound when max is zero.
    for (let n = 0; n <= 2; n++) stops.add('i <= max + step - '+n);
    emit(/i <= max;/,[...stops].map(s => s+';'),'stop');
  } else if (i === 1) {
    const body = lines.find(s => s.startsWith('    return max(abs(square_file')).trim().slice(7);
    const args = body.slice(4,-1).split(', ');
    assert.equal(args.length,2);
    emit(/max\(abs\(square_file.*$/,['float('+body+')'],'float result');
    emit(/max\(abs\(square_file.*$/,['|','&','^','+'].map(op => '('+args.join(' '+op+' ')+')'),'aggregation');
  } else {
    const chars = domain(i).flatMap(([s]) => s.length === 1 && /\W/.test(s) ? [s] : []);
    const classes = new Set();
    for (const word of ['\\w','a-zA-Z0-9_','A-Za-z0-9_']) {
      for (const c of chars) {
        classes.add('['+word+(c === ']' ? '\\]' : c)+']');
        if (c === '[') classes.add('['+word+'\\[]');
      }
    }
    emit(/\\w/,[...classes],'character class');
    emit(/IS_KEY_RE\.test\(value\)/,['1 : 0',"'yes' : ''","'true' : ''"].map(pair => '$& ? '+pair),'truthiness');
  }
  const primary = new Set(generate(i,source).map(r => r.id));
  return rows.filter(r => !primary.has(r.id));
}
