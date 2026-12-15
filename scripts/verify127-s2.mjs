import { snapshot } from './test-upstream-blind.mjs';
import { measureGo } from './measure-go-panel.mjs';
import { projects,domain,oracle } from './verify126-design.mjs';
const [src,test,encode]=snapshot(process.argv[2],projects[2]).map(f=>f.content.split('\n'));
const inputs=domain(2);
const bodyFor=code=>['package panel','import ("testing"; "math"; "math/bits"; "encoding/binary")',
  ...code.slice(131,148),encode[382],encode[387],...encode.slice(394,424),
  ...test.slice(37,44),'}',...test.slice(68,77)];
// Reviewed after collection. Keep these checks outside the frozen inventory.
const rules=[[133,0,'n == 0',['n < 0']],[146,0,'5',['5 + n/(1<<32-1)','4 + n/4294967285','5 + n/4294967295','5 + (n-(1<<24))%4/2','5 - n/4294967295']]];
for(const [line,bits] of [[139,8],[141,16],[143,24]]) {
  const from='1<<'+bits;
  rules.push([line,0,from,[from+'+1','('+from+')-1']]);
}
const data=measureGo({src,inputs,expected:inputs.map(a=>oracle(2,a)),rules,bodyFor,
    probe:'',calls:inputs.map(a=>'literalExtraSize('+a[0]+')'),type:'integer',testName:'TestMaxEncodedLen'});
for(const r of data.rows) console.log(r.changed,r.caught,r.delta);
