// A closed expression grammar. The input never reaches a runtime parser or evaluator.
// Preserve token offsets so every candidate is reparsed from the actual edited text.
const name=/^[A-Za-z_]\w*$/;
function expect(ok) {
  if (!ok) throw Error('unsupported decision AST or domain, use explicit rows');
}

function expression(text,params,language) {
  const py=language==='python', ts=language==='typescript';
  const tokens=[...text.matchAll(/[A-Za-z_]\w*|\d+|===|!==|==|!=|<=|>=|&&|\|\||[^\s]/g)];
  expect(tokens.length>0 && tokens.length<=96);
  let pos=0;
  const peek=()=>tokens[pos]?.[0];
  const take=()=>tokens[pos++];
  const node=(op,left,right,token)=>({op,left,right,token,type:'bool'});
  function atom() {
    const token=take();
    expect(token);
    const [s]=token;
    if (s==='(') {
      const tree=or();
      expect(peek()===')');
      take();
      return tree;
    }
    if (s==='-') {
      const right=atom();
      expect(right.type==='int' && peek()!=='--');
      return {op:'-',left:{value:0},right,type:'int'};
    }
    const index=params.indexOf(s);
    expect(index>=0 || /^(0|[1-9]\d*)$/.test(s) && Number.isSafeInteger(+s));
    return {value:index>=0?'$'+index:+s,type:'int',token};
  }
  function fold(next,operators,type) {
    let left=next();
    while (operators.includes(peek())) {
      const token=take(),right=next();
      expect(left.type===type && right.type===type);
      left={...node(token[0],left,right,token),type};
    }
    return left;
  }
  const mul=()=>fold(atom,py?['*']:['*','%'],'int');
  const sum=()=>fold(mul,['+','-'],'int');
  function comparison() {
    let left=sum(),chain;
    while (['<','<=','>','>=','==','!=',...(ts?['===','!==']:[])].includes(peek())) {
      const token=take(),right=sum();
      expect((!chain || py) && left.type==='int' && right.type==='int');
      const term=node(token[0],left,right,token);
      chain=chain?node('and',chain,term):term;
      left=right;
    }
    return chain??left;
  }
  const and=()=>fold(comparison,[py?'and':'&&'],'bool');
  const or=()=>fold(and,[py?'or':'||'],'bool');
  const root=or();
  expect(pos===tokens.length && !/--|\+\+/.test(text));
  return root;
}

function lower(tree) {
  if ('value' in tree) return tree.value;
  const {op,left,right}=tree,a=lower(left),b=lower(right);
  if (op==='and'||op==='&&') return ['if',a,b,false];
  if (op==='or'||op==='||') return ['if',a,true,b];
  if (op==='=='||op==='===') return ['=',a,b];
  if (op==='!='||op==='!==') return ['if',['=',a,b],false,true];
  return [op==='%'?'mod':op,a,b];
}

export function decisionEdits(raw,inputs,add,spec) {
  const {language,params}=spec;
  expect(Object.keys(spec).every(k=>['params','language'].includes(k)) &&
    ['go','python','typescript'].includes(language) && Array.isArray(params) &&
    params.length && params.length<=8 && params.every(p=>typeof p==='string' && name.test(p) &&
      !['and','or','not','true','false','return','if','else','_'].includes(p)) &&
    new Set(params).size===params.length && inputs.every(args=>args.length===params.length &&
      args.every(Number.isSafeInteger)));
  // A literal return or consecutive guarded returns followed by a fallback.
  const py=language==='python',ts=language==='typescript';
  function parse(lines) {
    const parts=[];
    let i=0;
    function read(pattern,type,role) {
      const line=lines[i]?.trim(),match=line?.match(pattern);
      expect(match);
      const tree=expression(match[1],params,language);
      expect(!type || type===tree.type);
      parts.push({i:i++,line,start:line.indexOf(match[1],role==='guard'?2:7),tree,role});
      return lower(tree);
    }
    const ret=()=>read(ts?/^return\s+(.+?);?$/:/^return\s+(.+)$/,undefined,'result');
    const arms=[];
    while (lines[i]?.trim().startsWith('if ')) {
      const guard=read(py?/^if (.+):$/:ts?/^if (\(.+\)) \{$/:/^if (.+) \{$/,'bool','guard');
      if (py) expect(lines[i].startsWith(lines[i-1].match(/^ */)[0]+' '));
      arms.push([guard,ret()]);
      if (!py) expect(lines[i++]?.trim()==='}');
    }
    const fallback=ret();
    expect(i===lines.length && parts.filter(p=>p.role==='result').every(p=>p.tree.type===parts.at(-1).tree.type));
    if (py) expect(lines.every((s,k)=>!s.includes('\t') && (k%2===1 ||
      s.match(/^ */)[0]===lines.at(-1).match(/^ */)[0])));
    return {parts,tree:arms.reduceRight((tail,[g,r])=>['if',g,r,tail],fallback)};
  }
  const {parts,tree}=parse(raw);
  let count=0;
  for (const {i,line,start,tree:root,role} of parts) {
    let decision=0;
    function replace(token,value,key) {
      const offset=start+token.index;
      const changed=line.slice(0,offset)+value+line.slice(offset+token[0].length);
      const lines=raw.slice();
      lines[i]=raw[i].replace(line,()=>changed);
      expect(++count<=64);
      add(key,i,line,changed,tree,parse(lines).tree);
    }
    function visit(n) {
      if (!n.op) return;
      if (n.type==='bool' && n.left.type==='int') {
        const key=role+'.'+i+'.comparison.'+decision++;
        const flip={'<':'<=','<=':'<','>':'>=','>=':'>'};
        for (const op of flip[n.op]?[flip[n.op]]:['<=','>=']) replace(n.token,op,key);
        for (const side of [n.left,n.right]) {
          if (typeof side.value!=='number') continue;
          for (const delta of [-1,1,2,-2]) {
            const value=side.value+delta;
            if (Number.isSafeInteger(value)) replace(side.token,String(value),key);
          }
        }
      }
      visit(n.left);
      visit(n.right);
    }
    visit(root);
    if (role==='result' && root.type==='int') {
      const end=ts && line.endsWith(';')?';':'';
      for (const delta of [' + 1',' - 1']) {
        const changed=line.slice(0,start)+'('+line.slice(start,line.length-end.length)+')'+delta+end;
        const lines=raw.slice();
        lines[i]=raw[i].replace(line,()=>changed);
        add(role+'.'+i,i,line,changed,tree,parse(lines).tree);
        count++;
      }
    }
  }
  expect(count>0 && count<=64);
}
