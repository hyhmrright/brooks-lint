// Verify physical source slices against numbered output in the first command.
// This establishes availability in the trace, not what the model understood.
import { readFileSync } from 'node:fs';
import { join,basename } from 'node:path';
import { digest } from './codex-eval.mjs';
import assert from 'node:assert/strict';

export function reads(root,p,r){
  const raw=readFileSync(join(root,r.arm,r.i+'-'+r.round,'events.jsonl'),'utf8');
  assert.equal(digest(raw),r.trace);
  const calls=raw.trim().split('\n').map(JSON.parse)
    .filter(e=>e.type==='item.completed' && e.item.type==='command_execution').map(e=>e.item);
  const first=calls[0];
  const output=new Set(first?.aggregated_output.split('\n'));
  const missing=[];
  for(const [file,slices] of Object.entries(p.reads)){
    const text=readFileSync(join(root,basename(p.repo),file),'utf8');
    assert.equal(digest(text),p.files[file]);
    const lines=text.split('\n');
    for(const range of slices.split(';')){
      const [,start,end]=range.match(/^(\d+)(?:,(\d+))?p$/);
      for(let n=Number(start);n<=Number(end??start);n++){
        assert.ok(n<=lines.length);
        if(!output.has(String(n).padStart(6)+'\t'+lines[n-1])) missing.push(file+':'+n);
      }
    }
  }
  return {missing,brief:first?.command.includes('--brief')??false,
    later:calls.slice(1).filter(c=>!c.command.includes('--joint')).map(c=>digest(c.command))};
}
