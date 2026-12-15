import { snapshot } from './test-upstream-blind.mjs';
import { measureGo } from './measure-go-panel.mjs';
import { projects,rules,domain,oracle } from './verify126-design.mjs';

function measure(project,i) {
  if(!i) return null;
  const [src,test,encode]=snapshot(process.argv[2],project).map(f=>f.content.split('\n'));
  const inputs=domain(i);
  const bodyFor=code=>i===1
    ? ['package panel','import ("testing"; "math/bits")',...code.slice(140,146),...test.slice(15,78)]
    : ['package panel','import ("testing"; "math"; "math/bits"; "encoding/binary")',
      ...code.slice(131,148),encode[382],encode[387],...encode.slice(394,424),
      ...test.slice(37,44),'}',...test.slice(68,77)];
  return measureGo({src,inputs,expected:inputs.map(a=>oracle(i,a)),rules:rules[i],bodyFor,
    probe:'',calls:inputs.map(a=>project.entry+'('+a.join(',')+')'),type:'integer',
    testName:i===1?'TestMinPayloadSize':'TestMaxEncodedLen'});
}
console.log(JSON.stringify(projects.map(measure)));
