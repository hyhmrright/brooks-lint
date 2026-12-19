// Reference only. Repeated map iteration can expose either comparator order.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { originals } from './verify162-panel.mjs';
import { baseline,lines } from './verify184-inputs.mjs';
import { mutations } from './verify174-suite.mjs';

const root=resolve(process.argv[2]);
const cwd=join(root,'spec');
const p=baseline[0];
const [file]=originals(root,p);
const run=(cmd,args)=>spawnSync(cmd,args,{cwd,encoding:'utf8',env:{
  ...process.env,GOPROXY:'off',GOWORK:'off',GOFLAGS:'',GOTOOLCHAIN:'local'
}});
assert.equal(run('git',['rev-parse','HEAD']).stdout.trim(),p.commit);
assert.equal(run('git',['status','--porcelain']).stdout,'');
for(const k of [0,3]){
  const rows=file.content.split('\n');
  const {first,source}=p.config;
  if(k){
    rows[first-1]=lines(0,mutations)[k];
    assert.equal(rows[first-1],source.replace('<','!='));
  }
  rows.splice(first-1,0,'println("INPUT",ii,ij);debug.PrintStack()');
  rows.splice(rows.indexOf('package spec')+1,0,'import "runtime/debug"');
  const name=join(root,'sibling'+k);
  writeFileSync(name+'.go',rows.join('\n'),{flag:'wx'});
  writeFileSync(name+'.json',JSON.stringify({Replace:{[join(cwd,file.path)]:name+'.go'}}),{flag:'wx'});
  const result=run('go',['test','-v','-count=40','-overlay='+name+'.json',
    '-run','^TestSchemaPropertiesMarshalJSON$/^properties_should_marshal_in_x-order$','.']);
  writeFileSync(name+'.log',result.stdout+result.stderr,{flag:'wx'});
  assert.equal(result.status,k?1:0);
}
