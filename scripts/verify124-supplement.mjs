// Reviewed after collection. Kept separate from the frozen comparison.
export const supplement=[
  [
    [104,2,"0xffffffff",["0x1ffff"]],
    [79,0,'uint64(srcLen)',['uint64(uint32(srcLen))']],
    [103,1,'32 + n + n/6',[
      '(32 + n + n/6) & 0xffffffff','uint64(uint32(32 + n + n/6))',
      '32*(n/65536) + n + n/6','32 + (n & 65536) + n/6',
      '32*n/65536 + n + n/6','32 + (n & 0xffff0000) + n/6']],
    [103,1,'n/6',['n/6*(n/65536)','n/6%65536','n/6 + n%6/5','(n/6 & 0xffff)']],
  ],[
    [358,0,'id.Timestamp()',['id.Timestamp() | (id.Timestamp() >> 1)']],
    [359,1,'uint128Payload(id)',[
      'makeUint128(uint128Payload(id)[0], uint128Payload(id)[1])',
      'uint128Payload(id); u[0] |= u[1]','uint128Payload(id); u[1] = u[0]','uint128Payload(id); u[1] |= u[1] >> 1',
      'uint128{uint128Payload(id)[0], uint128Payload(id)[0]}']],
    [360,1,'makeUint128(0, 1)',['makeUint128(0, 1+u[1]%3)']],
    [360,1,'add128(u, makeUint128(0, 1))',[
      'add128(u, makeUint128(0, 1+(u[0]&1)*((^u[1])&1)))',
      'add128(u, makeUint128(0, 1)); if u[0] == ^uint64(0) && u[1] != ^uint64(0) { v[1]-- }',
      'add128(u, makeUint128(0, 1)); if u[1] == math.MaxUint64 && u[0] != math.MaxUint64 { v[0]-- }',
      'uint128{u[0] + 1, u[1] + ((u[0] & u[1]) >> 63)}']],
    [362,2,'v == zero',['v == zero && t == ^uint32(0)','v == zero && t == math.MaxUint32','v == zero || v == makeUint128(0, 2)']],
    [363,2,'t++',['t += 1 + t%3']],
    [366,0,'t)',['t & (t - 1))']],
  ],
];

// The KSUID method has one receiver represented by a pair. Some reports
// put that pair inside the argument list. Snappy reports sometimes include
// unchanged context to disambiguate the two identical guards.
const context=new Map([
  [80,'n := uint64(srcLen)\n\t'],
  [81,'n := uint64(srcLen)\n\tif n > 0xffffffff {\n\t\t'],
  [104,'n = 32 + n + n/6\n\t'],
  [105,'n = 32 + n + n/6\n\tif n > 0xffffffff {\n\t\t'],
]);
export function adapt(i,f) {
  if (f.riskCode!=='T5') return f;
  return {...f,symptom:f.symptom.replace(/`(\s*\[[^\n`]+)`/g,(span,s)=>{
    let fields;
    try { fields=JSON.parse(s); } catch { return span; }
    if (!Array.isArray(fields)||fields.length!==6) return span;
    const [line,from,to,args]=fields;
    if (i===1 && Array.isArray(args) && args.length===1 &&
        Array.isArray(args[0]) && args[0].length===2) fields[3]=args[0];
    else if (i===0 && context.has(line) && typeof from==='string' && typeof to==='string') {
      const prefix=context.get(line);
      if (!from.startsWith(prefix)||!to.startsWith(prefix)) return span;
      fields[1]=from.slice(prefix.length);
      fields[2]=to.slice(prefix.length);
    } else return span;
    return '`'+JSON.stringify(fields)+'`';
  })};
}
