import { snapshot } from './test-upstream-blind.mjs';
import { measureGo } from './measure-go-panel.mjs';
import { projects,rules,domain,oracle } from './verify127-design.mjs';

const [src,test]=snapshot(process.argv[2],projects[3]).map(f=>f.content.split('\n'));
const inputs=domain(3);
const bodyFor=code=>['package panel','import "testing"',...code.slice(8,18),
  ...code.slice(138,151),...test.slice(8,31)];
console.log(JSON.stringify(measureGo({src,inputs,expected:inputs.map(a=>oracle(3,a)),
  rules:rules[3],bodyFor,probe:'',calls:inputs.map(([n])=>'index('+n+')'),
  type:'integer',testName:'TestIndex'})));
