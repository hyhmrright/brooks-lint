// Recognize entire, deliberately narrow function shapes. No source evaluation.
import { decisionEdits } from './decision-ast.mjs';
import { compoundEdits } from './compound-edits.mjs';
import { numericEdits } from './numeric-edits.mjs';

const name='([A-Za-z_]\\w*)';
const pattern=s=>new RegExp('^'+s+'$');
function expect(ok) {
  if (!ok) throw Error('unsupported source shape or domain, use manual replay');
}

export function sourceEdits(source,first,inputs,ast) {
  expect(typeof source==='string' && Number.isSafeInteger(first) && first>0);
  const raw=source.replace(/\r?\n$/,'').split(/\r?\n/);
  const lines=Object.fromEntries(raw.map((s,i)=>[first+i,s]));
  const s=raw.map(x=>x.trim());
  expect(s.length<=80 && Number.isSafeInteger(first+s.length));
  const edits=[];
  function add(id,i,from,to,before,after) {
    expect(s[i].includes(from) && s[i].indexOf(from)===s[i].lastIndexOf(from));
    edits.push({id,edit:[first+i,from,to],before,after});
  }
  if (ast!==undefined) {
    decisionEdits(raw,inputs,add,ast);
    return {edits,lines};
  }
  if (compoundEdits(raw,inputs,add) || numericEdits(raw,inputs,add)) return {edits,lines};
  expect(s.at(-1)==='}');
  const cap=s[0].match(pattern('func '+name+'\\('+name+' uint32, '+name+' int\\) uint32 \\{'));
  const split=s[0].match(pattern('export const '+name+' = \\('+name+': string\\): string\\[\\] => \\{'));
  const band=s[0].match(pattern('func '+name+'\\('+name+' int64\\) int64 \\{'));
  const natural=n=>Number.isSafeInteger(n)&&n>=0;
  if (cap) {
    const [,fn,a,b]=cap, rhs='int64('+a+')';
    expect(s.length===6 && s[1]==='if int64('+b+') > '+rhs+' {' &&
      s[2]==='return '+a && s[3]==='}' && s[4]==='return uint32('+b+')');
    expect(inputs.every(([x,y,...rest])=>natural(x)&&x<2**32&&natural(y)&&!rest.length));
    const tree=(threshold='$0',yes='$0',no=['u32','$1'])=>['if',['>','$1',threshold],yes,no];
    for (const k of [-1,-2,1]) {
      add(fn+'.threshold',1,rhs,rhs+(k>0?'+':'')+k,tree(),tree(['+','$0',k]));
    }
    add(fn+'.comparisonWidth',1,rhs,'int64(uint16('+a+'))',tree(),tree(['u16','$0']));
    add(fn+'.capped',2,'return '+a,'return uint32(uint16('+a+'))',tree(),tree('$0',['u16','$0']));
    add(fn+'.uncapped',4,'uint32('+b+')','uint32(uint16('+b+'))',tree(),tree('$0','$0',['u16','$1']));
  } else if (band) {
    const [,fn,x]=band;
    expect(inputs.every(args=>args.length===1&&natural(args[0])));
    expect(s[1]==='if '+x+' == 0 {' && s[2]==='return 0' && s[3]==='}' &&
      s[4]==='switch {' && s.at(-4)==='default:' && s.at(-2)==='}' && s.length>=11 && s.length%2===1);
    const cuts=[],values=[];
    for (let i=5;i<s.length-3;i+=2) {
      if (i!==s.length-4) {
        const m=s[i].match(/^case (\w+) < (1<<)?([1-9]\d*):$/);
        expect(m && m[1]===x);
        const n=m[2]?2**Number(m[3]):Number(m[3]);
        expect(natural(n+1)&&n>(cuts.at(-1)??1));
        cuts.push(n);
      }
      const m=s[i+1].match(/^return (0|[1-9]\d*)$/);
      expect(m && natural(Number(m[1])+1));
      values.push(Number(m[1]));
    }
    expect(values.length===cuts.length+1);
    function tree(index,delta,value,zero=['=','$0',0]) {
      const output=i=>i===index && value!==undefined?value:values[i];
      return ['if',zero,0,cuts.reduceRight((tail,n,i)=>
        ['if',['<','$0',i===index && delta?n+delta:n],output(i),tail],output(cuts.length))];
    }
    add(fn+'.zero',1,'== 0','<= 1',tree(),tree(null,null,null,['<=','$0',1]));
    cuts.forEach((n,i)=>{
      for (const k of [-1,1]) add(fn+'.cut.'+n,5+2*i,s[5+2*i],
        'case '+x+' < '+(n+k)+':',tree(),tree(i,k));
    });
    values.forEach((n,i)=>{
      const line=6+2*i, key=fn+'.value.'+(cuts[i-1]??1);
      add(key,line,s[line],'return '+(n+1),tree(),tree(i,0,n+1));
      const max=Math.max(...inputs.map(a=>a[0]));
      if (i===cuts.length && max>=cuts.at(-1)) add(key,line,s[line],s[line]+' - '+x+'/'+max,
        tree(),tree(i,0,['-',n,['div','$0',max]]));
    });
  } else if (split) {
    const [,fn,x]=split;
    const m=s[1].match(/^const (\w+) = (\w+)\.split\('\/'\)$/);
    expect(m && m[2]===x && s.length===7 && inputs.every(a=>a.length===1&&typeof a[0]==='string'));
    const a=m[1], call=x+".split('/')";
    expect(s[2]==="if ("+a+"[0] === '') {" && s[3]===a+'.shift()' && s[4]==='}' && s[5]==='return '+a);
    const parts=['split','$0','/'], drop=p=>['dropLeadingEmpty',p], before=drop(parts);
    add(fn+'.repeat',1,call,x+'.split(/\\/+/)',before,drop(['slashes','$0']));
    add(fn+'.relative',2,s[2],'if (true) {',before,['slice',parts,1]);
    add(fn+'.empty',2,s[2],"if ("+x+" !== '' && "+a+"[0] === '') {",before,
      ['if',['=','$0',''],parts,before]);
    add(fn+'.depth',1,call,x+".split('/', 2)",before,drop(['take',parts,2]));
    add(fn+'.trailing',5,s[5],s[5]+".length > 1 && "+a+"["+a+".length - 1] === '' ? "+a+".slice(0, -1) : "+a,
      before,['trimLastEmpty',before]);
  } else expect(false);
  return {edits,lines};
}
