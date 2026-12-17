// Experimental single-return searches. Infer boundaries from source and
// controls only. discover() rejects caught edits and equivalent vectors.
export function* boundaries({source,ast,controls,range:[lo,hi]}) {
  const interval=ast.language==='python' && source.match(/^\s*return ((\d+) <= (\w+) <= (\d+))$/);
  if (interval) {
    const [,predicate,min,x,max]=interval;
    const a=Number(min),b=Number(max);
    if (!(lo<=a && a<b && b<=hi)) return;
    for (const edge of [a,b]) {
      yield [predicate,x+' == '+edge];
      yield [predicate,x+(edge===a?' <= ':' >= ')+edge];
    }
    for (const point of new Set([a,a+Math.floor((b-a)/2),b]))
      yield [predicate,predicate+' and '+x+' != '+point];
    yield [predicate,min+' <= '+x+' or '+x+' <= '+max];
    yield [predicate,min+' != '+x+' <= '+max];
    yield [predicate,min+' <= '+x+' != '+max];
    return;
  }
  const period=source.match(/^\s*return ((\w+) % \d+ (===?) 0);?$/);
  if (!period || !controls.length) return;
  const [,predicate,x,eq]=period;
  const link=ast.language==='python'?' or ':' || ';
  const next=Math.max(...controls.map(([[n]])=>n))+1;
  if (next>=lo && next<=hi) for (const op of [eq,'>='])
    yield [predicate,predicate+link+x+' '+op+' '+next];
}
