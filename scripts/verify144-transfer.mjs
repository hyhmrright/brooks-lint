// Only hand-reviewed semantic translations. Never interpret reported source as code.
import assert from 'node:assert/strict';
import {parseReport} from './report-parse.mjs';

const lines={
  73:'measurement = measurement.with_minimum(min_width)',
  74:'if max_width is not None:',
  75:'measurement = measurement.with_maximum(max_width)',
  389:'return false;',
  392:'if (x >= this.x && x < this.x + this.width)',
  394:'if (y >= this.y && y < this.y + this.height)',
  400:'return false;',
};
function rich([a,b,l,h],edit='') {
  const lower=l??0;
  let x=Math.max(a,lower),y=Math.max(b,lower);
  if(l!==null) {
    if(edit==='zeroMin' && !l) [x,y]=[Math.max(a,1),Math.max(b,1)];
    if(edit==='missSecond') y=b;
    if(edit==='capFirst') x=Math.min(x,b);
  }
  if(h===null || (edit==='zeroMax' && !h) || (edit==='skip' && h<lower))return [x,y];
  if(edit==='defaultMax' && !h)h=1;
  if(edit==='ignoreLower' && l!==null && l>h)return [Math.min(a,h),Math.min(b,h)];
  if(edit==='expand' && h>y)return [h,h];
  if(edit==='floorFirst')h=Math.max(h,x);
  if(edit==='reverse')return [Math.max(Math.min(a,h),lower),Math.max(Math.min(b,h),lower)];
  if(edit==='raise')h=Math.max(h,lower);
  return [edit==='missFirst'?x:Math.min(x,h),edit==='force'?h:Math.min(y,h)];
}
function rectangle([a,b,w,h,x,y],edit='') {
  if(!w||!h)return edit==='empty' && !w;
  return (x>=(edit==='left'?b:a) && x<(edit==='rightOrigin'?b:a)+(edit==='rightWidth'?h:w) &&
    y>=(edit==='top'?a:b) && y<(edit==='bottomOrigin'?a:b)+(edit==='bottomHeight'?w:h)) ||
    (edit==='corner' && x<a && y<b);
}
const catalog=new Map([
  ['73 measurement = measurement.with_minimum(min_width or 1)','zeroMin'],
  ['73 measurement = Measurement(max(measurement.minimum, min_width), measurement.maximum)','missSecond'],
  ['73 measurement = Measurement(min(max(measurement.minimum, min_width), measurement.maximum), max(measurement.maximum, min_width))','capFirst'],
  ['74 if max_width:','zeroMax'],
  ['74 if max_width is not None and max_width != 0:','zeroMax'],
  ['74 if max_width is not None and (min_width is None or max_width >= min_width):','skip'],
  ['75 measurement = Measurement(measurement.minimum, min(measurement.maximum, max_width))','missFirst'],
  ['75 measurement = Measurement(min(measurement.minimum, max_width), max_width)','force'],
  ['75 measurement = self.with_maximum(max_width).with_minimum(min_width) if min_width is not None else measurement.with_maximum(max_width)','reverse'],
  ['75 measurement = measurement.with_maximum(max_width).with_minimum(min_width or 0)','reverse'],
  ['75 measurement = measurement.with_maximum(max(max_width, min_width or 0))','raise'],
  ['75 measurement = self.with_maximum(max_width) if min_width is not None and min_width > max_width else measurement.with_maximum(max_width)','ignoreLower'],
  ['75 measurement = Measurement(max_width, max_width) if max_width > measurement.maximum else measurement.with_maximum(max_width)','expand'],
  ['75 measurement = measurement.with_maximum(max_width if min_width is None else max(min_width, max_width))','raise'],
  ['75 measurement = measurement.with_maximum(max(max_width, measurement.minimum))','floorFirst'],
  ['75 measurement = measurement.with_maximum(max(max_width, min_width) if min_width is not None else max_width)','raise'],
  ['75 measurement = measurement.with_maximum(max_width or 1)','defaultMax'],
  ['75 measurement = self.with_maximum(max_width).with_minimum(min_width or 0)','reverse'],
  ['75 measurement = measurement.with_maximum(max_width) if measurement.maximum > max_width else Measurement(measurement.minimum, max_width)','force'],
  ['389 return this.height > 0;','empty'],
  ['389 return this.width === 0 && this.height > 0;','empty'],
  ['389 return this.width === 0;','empty'],
  ['392 if (x >= this.y && x < this.x + this.width)','left'],
  ['392 if (x >= this.x && x < this.y + this.width)','rightOrigin'],
  ['392 if (x >= this.x && x < this.x + this.height)','rightWidth'],
  ['394 if (y >= this.x && y < this.y + this.height)','top'],
  ['394 if (y >= this.y && y < this.x + this.height)','bottomOrigin'],
  ['394 if (y >= this.y && y < this.y + this.width)','bottomHeight'],
  ['400 return x < this.x && y < this.y;','corner'],
]);
const controls=[[[10,50],[30,50],[null,50],[30,null],[null,null]].map(a=>[20,100,...a]),
  [10,0].flatMap(h=>[[10,10],[15,15],[10,9],[9,10],[21,21],...(h?[[10,19],[19,10],[10,20],[20,10]]:[[20,20]])].map(p=>[10,10,10,h,...p]))];
export function transfer({index:i,answer}) {
  const f=i?rectangle:rich;
  const ids=[],pending=[];
  for (const finding of parseReport(answer,{mode:'test'}).findings) {
    const examples=[...finding.symptom.matchAll(/\x60\s*(\[\d+,\s*"[^\x60]+\])\x60/g)];
    if (!examples.length) pending.push(finding.symptom);
    for (const [,span] of examples) {
      const [line,b,a,args,x,y]=JSON.parse(span);
      assert.equal(lines[line].split(b).length,2);
      const key=line+' '+lines[line].replace(b,()=>a);
      const id=catalog.get(key);
      if (!id) {pending.push(key);continue;}
      if(i) {
        assert.ok([[10,10,10,10],[10,10,10,0],[2,4,3,6],[4,2,6,3],[2,4,0,6]].some(r=>r.every((v,k)=>args[k]===v)));
        assert.ok(args.length===6&&args.slice(4).every(n=>Number.isInteger(n)&&n>=0&&n<=21));
      } else {
        assert.ok([[20,100],[0,5],[5,5]].some(r=>r.every((v,k)=>args[k]===v)));
        assert.ok(args.length===4&&args.slice(2).every(n=>[null,0,1,10,30,50,120].includes(n)));
      }
      assert.deepEqual(f(args),x);
      assert.deepEqual(f(args,id),y);
      assert.notDeepEqual(x,y);
      for(const c of controls[i]) assert.deepEqual(f(c,id),f(c));
      ids.push(id);
    }
  }
  return {ids,pending};
}
