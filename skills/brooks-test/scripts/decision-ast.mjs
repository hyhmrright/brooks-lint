// A closed expression grammar. The input never reaches a runtime parser or evaluator.
// Preserve token offsets so every candidate is reparsed from the actual edited text.
const name=/^[A-Za-z_]\w*$/;
function expect(ok) {
  if (!ok) throw Error('unsupported decision AST or domain, use explicit rows');
}

function expression(text,params,language,types) {
  const py=language==='python', ts=language==='typescript';
  const tokens=[...text.matchAll(/"[^"\\]*"|[A-Za-z_]\w*|\d+(?:\.\d+)?|===|!==|==|!=|<=|>=|&&|\|\||[^\s]/g)];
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
      expect(numeric(right));
      return {op:'-',left:{value:0},right,type:right.type};
    }
    if (!py && (s==='true'||s==='false')) return {value:s==='true',type:'bool',token};
    if (s.startsWith('"')) {
      expect(/^"[ -~]*"$/.test(s) && s.length>=2);
      return {value:['literal',s.slice(1,-1)],type:'string',token};
    }
    if (peek()==='(' || (s==='Math' && peek()==='.')) {
      let fn=s;
      if (s==='Math') {
        expect(ts && take()[0]==='.');
        fn=take()?.[0];
        expect(peek()==='(');
      } else expect(!ts);
      expect(!params.includes(s));
      take();
      const left=or();
      if (fn==='len' && !ts) {
        expect(left.type==='string' && take()?.[0]===')');
        return {op:'length',left,token,type:'int'};
      }
      expect(['min','max'].includes(fn) && take()?.[0]===',');
      const right=or();
      expect(take()?.[0]===')' && numeric(left) && numeric(right));
      return {op:fn,left,right,type:promote(left,right),token};
    }
    const index=params.indexOf(s);
    if (index>=0) {
      if (ts && types[index]==='string' && peek()==='.') {
        take();
        expect(take()?.[0]==='length');
        return {op:'length',left:{value:'$'+index,type:'string'},token,type:'int'};
      }
      return {value:'$'+index,type:types[index],token};
    }
    expect(/^(0|[1-9]\d*)(?:\.\d+)?$/.test(s) && Math.abs(+s)<=Number.MAX_SAFE_INTEGER);
    return {value:+s,type:s.includes('.')?'float':'int',token};
  }
  const numeric=n=>n.type==='int'||n.type==='float';
  function promote(a,b) {
    expect(language!=='go' || a.type===b.type || [a,b].some(n=>n.type==='int' && typeof n.value==='number'));
    return a.type==='float'||b.type==='float'?'float':'int';
  }
  function fold(next,operators,type) {
    let left=next();
    while (operators.includes(peek())) {
      const token=take(),right=next();
      expect(type?left.type===type && right.type===type:numeric(left) && numeric(right));
      const result=type??promote(left,right);
      if (token[0]==='%') expect(result==='int' && (!py || typeof right.value==='number' && right.value>0));
      left={...node(token[0],left,right,token),type:result};
    }
    return left;
  }
  const mul=()=>fold(atom,['*','%']);
  const sum=()=>fold(mul,['+','-']);
  function comparison() {
    let left=sum(),chain;
    while (['<','<=','>','>=','==','!=',...(ts?['===','!==']:[])].includes(peek())) {
      const token=take(),right=sum();
      const booleanPair=left.type==='bool' && right.type==='bool' &&
        ['==','!=','===','!=='].includes(token[0]);
      expect((!chain || py) && (booleanPair || left.type==='string' && right.type==='string' ||
        numeric(left) && numeric(right) && promote(left,right)));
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

function lower(tree,language) {
  if ('value' in tree) return tree.type==='float' && typeof tree.value==='number'?['literal',tree.value]:tree.value;
  const {op,left,right}=tree,a=lower(left,language);
  if (op==='length') return ['length',a];
  const b=lower(right,language);
  if (op==='%' && language==='python') return ['pyMod',a,b];
  if (tree.type==='float') {
    if (op==='min'||op==='max') return [op==='min'?'jsMin':'jsMax',a,b];
    return ['float'+op,a,b];
  }
  if (['<','<=','>','>='].includes(op) && (left.type!=='int'||right.type!=='int'))
    return ['order'+op,a,b];
  if (op==='and'||op==='&&') return ['if',a,b,false];
  if (op==='or'||op==='||') return ['if',a,true,b];
  if (op==='=='||op==='===') return ['=',a,b];
  if (op==='!='||op==='!==') return ['if',['=',a,b],false,true];
  return [op==='%'?'mod':op,a,b];
}

export function decisionEdits(raw,inputs,add,spec,proposal) {
  expect(spec && typeof spec==='object' && !Array.isArray(spec));
  const defaultType=spec.language==='typescript' && spec.probes==='interval'?'float':'int';
  const {language,params,types=Array.isArray(params)?params.map(()=>defaultType):[]}=spec;
  const valid={
    int:Number.isSafeInteger,
    float:x=>Number.isFinite(x) && Math.abs(x)<=Number.MAX_SAFE_INTEGER,
    string:x=>typeof x==='string' && /^[ -~]*$/.test(x),
  };
  expect(Object.keys(spec).every(k=>['params','language','types','probes'].includes(k)) &&
    ['go','python','typescript'].includes(language) && Array.isArray(params) &&
    params.length && params.length<=8 && params.every(p=>typeof p==='string' && name.test(p) &&
      !['and','or','not','true','false','return','if','else','_'].includes(p)) &&
    new Set(params).size===params.length && Array.isArray(types) && types.length===params.length &&
    types.every(t=>typeof t==='string' && Object.hasOwn(valid,t)) && inputs.every(args=>args.length===params.length &&
      args.every((x,i)=>valid[types[i]](x) && !Object.is(x,-0))));
  const interval=spec.probes==='interval';
  const paths=interval || spec.probes==='paths' || spec.probes==='cases';
  const extended=paths || spec.probes==='extended';
  const threshold=spec.probes==='threshold';
  expect(extended || threshold || spec.probes===undefined);
  // A literal return or consecutive guarded returns followed by a fallback.
  const py=language==='python',ts=language==='typescript';
  // TypeScript has one number return type. Keep integer arithmetic checks
  // inside each expression even when a different arm returns a fraction.
  const compatible=(a,b)=>a===b || (paths && ts &&
    ['int','float'].includes(a) && ['int','float'].includes(b));
  function parse(lines) {
    const parts=[];
    let i=0;
    function read(pattern,type,role) {
      const line=lines[i]?.trim(),match=line?.match(pattern);
      expect(match);
      const tree=expression(match[1],params,language,types);
      expect(!type || type===tree.type);
      parts.push({i:i++,line,start:line.indexOf(match[1],role==='guard'?2:7),text:match[1],tree,role});
      return lower(tree,language);
    }
    const ret=()=>read(ts?/^return\s+(.+?);?$/:/^return\s+(.+)$/,undefined,'result');
    const arms=[];
    const indent=lines[0].match(/^ */)[0];
    function level(nested) {
      if (!py) return;
      const spaces=lines[i]?.match(/^ */)[0];
      expect(spaces!==undefined && !lines[i].includes('\t') &&
        (nested?spaces.length>indent.length:spaces===indent));
    }
    let nested=false;
    while (lines[i]?.trim().startsWith('if ')) {
      // Preserve the physical line and both token offsets for TS early returns.
      const inline=paths && ts && lines[i].trim().match(/^if (\(.+\)) return (.+?);?$/);
      if (inline) {
        const line=lines[i].trim();
        const pair=[inline[1],inline[2]].map((text,k)=>{
          const tree=expression(text,params,language,types);
          if (!k) expect(tree.type==='bool');
          parts.push({i,line,start:k?line.lastIndexOf(text):3,text,tree,role:k?'result':'guard'});
          return lower(tree,language);
        });
        arms.push(pair);
        i++;
        continue;
      }
      let first=true;
      do {
        level(false);
        const pattern=py?(first?/^if (.+):$/:/^elif (.+):$/):
          ts?(first?/^if (\(.+\)) \{$/:/^} else if (\(.+\)) \{$/):
          (first?/^if (.+) \{$/:/^} else if (.+) \{$/);
        const guard=read(pattern,'bool','guard');
        level(true);
        arms.push([guard,ret()]);
        first=false;
      } while (lines[i]?.trim().startsWith(py?'elif ':'} else if '));
      if (lines[i]?.trim()===(py?'else:':'} else {')) {
        level(false);
        i++;
        nested=true;
        break;
      }
      if (!py) expect(lines[i++]?.trim()==='}');
    }
    level(nested);
    const fallback=ret();
    if (nested && !py) expect(lines[i++]?.trim()==='}');
    expect(i===lines.length && parts.filter(p=>p.role==='result').every(p=>compatible(p.tree.type,parts.at(-1).tree.type)));
    return {parts,tree:arms.reduceRight((tail,[g,r])=>['if',g,r,tail],fallback)};
  }
  const {parts,tree}=parse(raw);
  if (spec.probes==='cases') expect(parts.length===1 && parts[0].tree.type==='bool');
  if (threshold) {
    const root=parts[0].tree;
    expect(parts.length===1 && ['<','<=','>','>='].includes(root.op) &&
      root.left.type==='int' && root.right.type==='int' && typeof root.right.value==='string');
  }
  if (proposal!==undefined) {
    const [index,from,to]=proposal;
    const part=parts.find(p=>p.i===index);
    expect(part && typeof from==='string' && from && typeof to==='string' &&
      !/[\r\n]/.test(to) && to!==from && part.line.includes(from) &&
      raw[index].indexOf(from)===raw[index].lastIndexOf(from));
    const changed=raw.slice();
    changed[index]=raw[index].replace(from,()=>to);
    const parsed=parse(changed);
    expect(parsed.parts.length===parts.length && parsed.parts.every((p,k)=>
      p.i===parts[k].i && p.role===parts[k].role && compatible(p.tree.type,parts[k].tree.type)));
    return {before:tree,after:parsed.tree};
  }
  let count=0;
  for (const {i,line,start,text,tree:root,role} of parts) {
    let decision=0,connector=0,call=0;
    function replace(token,value,key) {
      const offset=start+token.index;
      const changed=line.slice(0,offset)+value+line.slice(offset+token[0].length);
      emit(changed,key);
    }
    function emit(changed,key) {
      const lines=raw.slice();
      lines[i]=raw[i].replace(line,()=>changed);
      expect(++count<=64);
      add(key,i,line,changed,tree,parse(lines).tree);
    }
    function wrap(suffix,key) {
      const clause='('+text+') '+suffix;
      emit(line.slice(0,start)+(ts && role==='guard'?'('+clause+')':clause)+line.slice(start+text.length),key);
    }
    if (threshold) {
      // Toggle the tie, move the opposite edge and pin a configurable
      // limit. Outcome grouping is computed later over all legal inputs.
      const flip={'<':'<=','<=':'<','>':'>=','>=':'>'};
      const token=root.right.token;
      const axis=params.indexOf(token[0]);
      replace(root.token,flip[root.op],'tie');
      replace(token,token[0]+(['>=','<'].includes(root.op)?' - 1':' + 1'),'neighbor');
      replace(token,String(Math.min(...inputs.map(args=>args[axis]))),'fixed');
      continue;
    }
    // A Python chain shares its middle token. Moving that token would
    // change two comparisons, so only mutate the operator at such sites.
    const uses=new Map();
    function countUses(n) {
      if (n.token) uses.set(n.token,1+(uses.get(n.token)??0));
      if (n.op) { countUses(n.left); if (n.right) countUses(n.right); }
    }
    countUses(root);
    const bounds=[];
    function visit(n) {
      if (!n.op) return;
      if (n.op==='length') return;
      if (n.op==='min'||n.op==='max') {
        const key=role+'.'+i+'.call.'+call++;
        for (const side of [n.left,n.right]) {
          if (extended && typeof side.value==='string' && uses.get(side.token)===1) {
            const step=side.type==='float'?'0.5':'1';
            for (const op of [' - ',' + '])
              replace(side.token,'('+side.token[0]+op+step+')',key+'.argument.'+side.value.slice(1));
          }
          if (typeof side.value==='number' && uses.get(side.token)===1) {
            for (const d of [-1,1]) replace(side.token,String(side.value+d),key);
          }
        }
      }
      // Only explicit connectors have a token. An implicit Python chain
      // must keep its shared operand and cannot be edited as literal 'and'.
      if (n.token && n.left.type==='bool') {
        const alternate={and:'or',or:'and','&&':'||','||':'&&',
          '==':'!=','!=':'==','===':'!==','!==':'==='};
        replace(n.token,alternate[n.op],role+'.'+i+'.connector.'+connector++);
      }
      if (n.type==='bool' && n.left.type!=='bool') {
        const key=role+'.'+i+'.comparison.'+decision++;
        if (extended && py && n.left.op==='%' && uses.get(n.left.right.token)===1 &&
            Number.isSafeInteger(n.left.right.value*2)) {
          replace(n.left.right.token,String(n.left.right.value*2),key);
        }
        const flip={'<':'<=','<=':'<','>':'>=','>=':'>'};
        for (const op of flip[n.op]?[flip[n.op]]:['<=','>=']) replace(n.token,op,key);
        if (flip[n.op] && uses.get(n.right.token)===1 && typeof n.right.value==='string' && typeof n.left.value==='string') {
          if (extended && ['<','>'].includes(n.op)) {
            replace(n.token,ts?'!==':'!=',key+'.opposite');
            if (n===root && n.left.type==='float') {
              const a=n.left.token[0],b=n.right.token[0];
              const eq=ts?' === ':' == ';
              for (const sign of [' < 0',' > 0'])
                wrap((py?'or ':'|| ')+'('+a+eq+b+(py?' and ':' && ')+b+sign+')',key+'.tie');
            }
          }
          if (n.left.type!=='string') bounds.push({key,token:n.right.token,type:n.right.type});
        }
        for (const side of [n.left,n.right]) {
          if (side.type==='string' && Array.isArray(side.value) && uses.get(side.token)===1) {
            replace(side.token,side.value[1]?'""':'"x"',key);
          }
          if (typeof side.value!=='number' || uses.get(side.token)!==1) continue;
          for (const delta of [-1,1,2,-2]) {
            const value=side.value+delta;
            if (Number.isSafeInteger(value) || side.type==='float' && Math.abs(value)<=Number.MAX_SAFE_INTEGER) replace(side.token,String(value),key);
          }
        }
      }
      visit(n.left);
      visit(n.right);
    }
    visit(root);
    // Shift a variable bound and exchange peer bounds without changing the axis.
    for (const {key,token,type} of bounds) {
      for (const delta of type==='float'?[' - 0.5',' + 0.5']:[' - 1',' + 1']) replace(token,'('+token[0]+delta+')',key);
      for (const peer of new Set(bounds.filter(b=>b.type===type).map(b=>b.token[0]))) {
        if (peer!==token[0]) replace(token,peer,key);
      }
    }
    if (root.type==='string' && Array.isArray(root.value)) {
      replace(root.token,root.value[1]?'""':'"x"',role+'.'+i);
    }
    if (root.type==='int' || root.type==='float') {
      for (const delta of ['+ 1','- 1']) wrap(delta,role+'.'+i);
    }
    // Narrow each guarded edge independently on the unchanged return path.
    // A constant offset alone gets caught by any tested interior point.
    if (interval && i===parts.at(-1).i && role==='result' &&
        typeof root.value==='string' && ['int','float'].includes(root.type)) {
      const seen=new Set();
      for (const {tree:g,role} of parts) {
        if (role!=='guard' || !['<','>','<=','>='].includes(g.op)) continue;
        const left=g.left.value===root.value;
        if (!left && g.right.value!==root.value) continue;
        const edge=left?g.right:g.left;
        if (edge.value===undefined || !edge.token || edge.value===root.value) continue;
        if (edge.type!==root.type && !(root.type==='float' && typeof edge.value==='number')) continue;
        const lower=left===g.op.startsWith('<');
        const fn=ts?'Math':lower?'max':'min';
        if (params.includes(fn)) continue;
        const call=(ts?'Math.':'')+(lower?'max':'min');
        const step=root.type==='float'?'0.5':'1';
        const expr=call+'('+text+', '+edge.token[0]+(lower?' + ':' - ')+step+')';
        if (seen.has(expr)) continue;
        seen.add(expr);
        emit(line.slice(0,start)+expr+line.slice(start+text.length),'interval.'+i);
      }
    }
    // A sign guard can accidentally select only some residue classes of integer inputs.
    if (role==='guard' && !py && root.left?.type==='int' && typeof root.left.value==='string' && root.right.value===0) {
      for (const residue of [0,1,-1,2,-2,3,-3]) {
        wrap('&& '+root.left.token[0]+' % 4 != '+residue,role+'.'+i+'.residue');
      }
    }
    // Partition each signed operand of a remainder predicate independently.
    // For a zero comparison, relaxing equality already covers signed nonmultiples.
    if (!py && role==='result' && root.left?.op==='%' && root.right.value===0 &&
        ['===','=='].includes(root.op)) {
      const {left,right}=root.left;
      if (typeof left.value==='string') {
        wrap('&& '+left.token[0]+' >= 0',role+'.'+i+'.dividend.negative');
        wrap('&& '+left.token[0]+' != 0',role+'.'+i+'.dividend.zero');
      }
      if (typeof right.value==='string') {
        wrap('&& '+right.token[0]+' > 0',role+'.'+i+'.divisor.negative.multiple');
        wrap('|| '+right.token[0]+' < 0',role+'.'+i+'.divisor.negative.remainder');
      }
    }
  }
  expect(count>0 && count<=64);
}
