// Match complete methods. The receiver fields precede the explicit arguments.
// A decision key comes from the role of the changed operand, never the test title.
function expect(ok) {
  if (!ok) throw Error('unsupported compound source or domain');
}

const integer=n=>Number.isSafeInteger(n) && Math.abs(n)<2**50;
const choose=(condition,yes,no)=>['if',condition,yes,no];
const and=(a,b)=>choose(a,b,false);

function rectangle(lines,inputs,add,fn,x,y) {
  const offsets=lines.flatMap((line,i)=>line?[i]:[]);
  const s=offsets.map(i=>lines[i]);
  const guard='if (this.width <= 0 || this.height <= 0)';
  const horizontal='if ('+x+' >= this.x && '+x+' < this.x + this.width)';
  const vertical='if ('+y+' >= this.y && '+y+' < this.y + this.height)';
  const body=['{',guard,'{','return false;','}',horizontal,'{',vertical,'{','return true;','}','}','return false;','}'];
  expect(x!==y && s.length===body.length+1 && body.every((line,i)=>s[i+1]===line));
  expect(inputs.every(args=>args.length===6 && args.every(integer)));
  const [left,top,w,h,u,v]=['$0','$1','$2','$3','$4','$5'];
  const tree=({lx=left,rx=left,dx=w,ly=top,ry=top,dy=h,empty=false}={})=>
    choose(and(['>',w,0],['>',h,0]),
      and(and(['>=',u,lx],['<',u,['+',rx,dx]]),and(['>=',v,ly],['<',v,['+',ry,dy]])),empty);
  const probe=(key,i,from,to,change)=>add(fn+'.'+key,offsets[i],from,to,tree(),tree(change));
  for (const [dim,arg] of [['width',w],['height',h]]) {
    probe('empty',4,'return false;','return this.'+dim+' === 0;',{empty:['=',arg,0]});
  }
  probe('left',6,x+' >= this.x',x+' >= this.y',{lx:top});
  probe('right',6,'this.x + this.width','this.y + this.width',{rx:top});
  probe('right',6,'this.x + this.width','this.x + this.height',{dx:h});
  probe('top',8,y+' >= this.y',y+' >= this.x',{ly:left});
  probe('bottom',8,'this.y + this.height','this.x + this.height',{ry:left});
  probe('bottom',8,'this.y + this.height','this.y + this.width',{dy:w});
}

function pair(raw,inputs,add) {
  // Verify the two helper implementations as well as the optional dispatch.
  const indent=raw[0].match(/^ */)[0];
  const code=[];
  let doc=false;
  for (const [i,line] of raw.entries()) {
    if (!line.trim()) continue;
    const text=line.trim();
    if (doc) {
      if (text==='"""') doc=false;
      else expect(!text.includes('"""') && !text.includes('\\'));
      continue;
    }
    if (text.startsWith('"""')) {
      expect(line.startsWith(indent+'    """') && !text.includes('\\') &&
        !text.slice(3).replace(/"""$/,'').includes('"""'));
      doc=!text.slice(3).endsWith('"""');
      continue;
    }
    expect(line.startsWith(indent));
    code.push({i,s:line.slice(indent.length).trimEnd()});
  }
  expect(!doc && code.length===16);
  const s=code.map(c=>c.s);
  const head=s[0].match(/^def with_maximum\(self, width: int\) -> "(\w+)":$/);
  expect(head);
  const type=head[1];
  const fn=s[7].match(/^def ([A-Za-z_]\w*)\($/);
  const params=s[8].match(/^    self, (\w+): int \| None = None, (\w+): int \| None = None$/);
  const bind=s[10].match(/^    (\w+) = self$/);
  expect(fn && params && bind);
  const [,lo,hi]=params,m=bind[1];
  expect(new Set([lo,hi,m,'self',type]).size===5);
  const lower=m+'.with_minimum('+lo+')',upper=m+'.with_maximum('+hi+')';
  const expected=[
    s[0],'    minimum, maximum = self','    return '+type+'(min(minimum, width), min(maximum, width))',
    'def with_minimum(self, width: int) -> "'+type+'":','    minimum, maximum = self',
    '    width = max(0, width)','    return '+type+'(max(minimum, width), max(maximum, width))',
    s[7],s[8],') -> "'+type+'":',s[10],'    if '+lo+' is not None:',
    '        '+m+' = '+lower,'    if '+hi+' is not None:','        '+m+' = '+upper,'    return '+m,
  ];
  expect(expected.length===s.length && expected.every((line,i)=>line===s[i]));
  const natural=n=>integer(n)&&n>=0;
  expect(inputs.every(args=>args.length===4 && args.slice(0,2).every(natural) &&
    args[0]<=args[1] && args.slice(2).every(n=>n===null||natural(n))));
  const absent=n=>['=',n,['literal',null]];
  const lowerBound=(a,n='$2')=>choose(absent('$2'),a,['max',a,n]);
  const upperBound=(a,n='$3')=>choose(absent('$3'),a,['min',a,n]);
  const a=lowerBound('$0'),b=lowerBound('$1');
  const normal=['pair',upperBound(a),upperBound(b)];
  const probe=(key,i,from,to,after)=>add(fn[1]+'.'+key,code[i].i,from,to,normal,after);
  const fallback=n=>choose(['=',n,0],1,n);
  probe('lower.zero',12,lower,m+'.with_minimum('+lo+' or 1)',
    ['pair',...['$0','$1'].map(t=>upperBound(lowerBound(t,fallback('$2'))))]);
  probe('lower.second',12,lower,type+'(max('+m+'.minimum, '+lo+'), '+m+'.maximum)',
    ['pair',upperBound(a),upperBound('$1')]);
  probe('upper.zero',14,upper,m+'.with_maximum('+hi+' or 1)',
    ['pair',upperBound(a,fallback('$3')),upperBound(b,fallback('$3'))]);
  probe('upper.first',14,upper,type+'('+m+'.minimum, min('+m+'.maximum, '+hi+'))',
    ['pair',a,upperBound(b)]);
  probe('upper.preserve',14,upper,type+'(min('+m+'.minimum, '+hi+'), '+hi+')',
    ['pair',upperBound(a),choose(absent('$3'),b,'$3')]);
  probe('order',14,upper,'self.with_maximum('+hi+').with_minimum('+lo+' or 0)',
    ['pair',lowerBound(upperBound('$0')),lowerBound(upperBound('$1'))]);
}

export function compoundEdits(raw,inputs,add) {
  const s=raw.map(line=>line.trim());
  const method=s[0].match(/^public (\w+)\((\w+): number, (\w+): number\): boolean$/);
  if (method) rectangle(s,inputs,add,...method.slice(1));
  else if (s[0].startsWith('def with_maximum(')) pair(raw,inputs,add);
  else return false;
  return true;
}
