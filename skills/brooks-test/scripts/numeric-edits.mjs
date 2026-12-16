// Whole functions only. Recognize a bounded grammar and build data, never run input.
function expect(ok) {
  if (!ok) throw Error('unsupported numeric source or domain');
}

const x='$0';
const integer=n=>Number.isSafeInteger(n)&&Math.abs(n)<2**48;

export function numericEdits(raw,inputs,add) {
  const lines=raw.map(s=>s.trim());
  const py=lines[0].match(/^def ([A-Za-z_]\w*)\(([A-Za-z_]\w*): int\) -> int:$/);
  const ts=lines[0].match(/^export function ([A-Za-z_]\w*)\(([A-Za-z_]\w*): number\): number \{$/);
  if (!py && !ts) return false;
  expect(inputs.every(args=>args.length===1 && integer(args[0])));
  const [,fn,v]=py||ts;
  if (py) {
    const last=lines.length-1;
    const body=lines.slice(1,last).join('\n').trim();
    expect(/^ +return /.test(raw[last]) && (!body ||
      (/^"""[^"]*"""$/.test(body) && raw[1].match(/^ */)[0]===raw[last].match(/^ */)[0])));
    const m=lines[last].match(/^return (-?\d+) if (\w+) < (-?\d+) else (-?\d+) if (\w+) > (-?\d+) else (\w+)$/);
    expect(m && m[2]===v && m[5]===v && m[7]===v && m[1]===m[3] && m[4]===m[6]);
    const lo=Number(m[1]),hi=Number(m[4]);
    expect(integer(lo)&&integer(hi)&&String(lo)===m[1]&&String(hi)===m[4]&&hi-lo>=4);
    const tree=(a=lo,b=hi,result=x)=>['if',['<',x,a],lo,['if',['>',x,b],hi,result]];
    // An inward move of one selects the same endpoint. Move two to change a value.
    for (const k of [-1,2]) {
      add(fn+'.lower',last,v+' < '+lo,v+' < '+(lo+k),tree(),tree(lo+k));
      add(fn+'.upper',last,v+' > '+hi,v+' > '+(hi-k),tree(),tree(lo,hi-k));
    }
    const pivot=Math.ceil((lo+hi)/2);
    add(fn+'.interior',last,'else '+v,'else '+v+' if '+v+' <= '+pivot+' else '+hi,
      tree(),tree(lo,hi,['if',['<=',x,pivot],x,hi]));
    return true;
  }

  // Preserve raw offsets through blank and comment lines.
  const indices=lines.flatMap((s,i)=>s&&!s.startsWith('//')?[i]:[]);
  const s=indices.map(i=>lines[i]);
  const match=s[1]?.match(/^(\w+) = (\w+) % ([1-9]\d*);$/);
  expect(match && match[1]===v && match[2]===v && !raw.some(t=>/[\u2028\u2029\r]/.test(t)));
  const period=Number(match[3]),half=period/2;
  expect(integer(period)&&Number.isInteger(half)&&half>=2);
  const pos=v+' > '+half,neg=v+' < -'+half;
  expect(s.length===9 && s[2]==='if ('+pos+') {' && s[3]==='return '+v+' - '+period+';' &&
    s[4]==='} else if ('+neg+') {' && s[5]==='return '+v+' + '+period+';' &&
    s[6]==='}' && s[7]==='return '+v+';' && s[8]==='}');
  const tree=(p=period,a=half,b=-half,floor=null)=>{
    const r=p===null?['mod',['+',['mod',x,period],period],period]:['mod',x,p];
    return ['if',['>',r,a],['-',r,period],
      ['if',['<',r,b],['+',r,period],floor===null?r:['if',['<',r,floor],floor,r]]];
  };
  add(fn+'.remainder',indices[1],'% '+period,'% '+(period*2),tree(),tree(period*2));
  const remainder=v+' % '+period;
  add(fn+'.remainder',indices[1],remainder,'('+remainder+' + '+period+') % '+period,tree(),tree(null));
  for (const k of [-1,1]) {
    add(fn+'.positive',indices[2],pos,v+' > '+(half+k),tree(),tree(period,half+k));
    add(fn+'.negative',indices[4],neg,v+' < '+(-half-k),tree(),tree(period,half,-half-k));
  }
  const floor=-Math.floor(half/2);
  add(fn+'.unwrapped',indices[7],'return '+v,'return '+v+' < '+floor+' ? '+floor+' : '+v,
    tree(),tree(period,half,-half,floor));
  return true;
}
