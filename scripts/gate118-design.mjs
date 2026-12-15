import { load } from './equivalence-panel.mjs';
import { request, assisted as checklist } from './gate115-design.mjs';
export { request };
export const projects=load('gate118-projects','eedc46ccdc2e601e94dade25cc4340d1ff0764b3b73bb4b324d86d706df7ca90');
export function assisted(p) {
  return checklist(p)+' Work backwards from distinct observable effects. For each, make a table of asserted versus legal inputs. '+
    'Probe the smallest unasserted difference with a one-token change first, then try deleting an update or narrowing a guard. '+
    'Check prior and final state independently. Try a second witness from a different partition before finishing. '+
    'Group equivalent edits, retain distinct effects and give exact JSON tuples for each. No checklist in the answer.';
}
export const labels=[['rounding','scale'],['capacity boundary','oversize reset','insertion order','size accounting','eviction'],
  ['string preservation','warning predicate','conversion']];
const guard="typeof value !== 'number' || !Number.isFinite(value)";
export const rules=[
  [
    ['1<<5',['31','33','30','34','0','1<<4','1<<6','(1<<5)-1','(1<<5)+1','1<<5 - 1','1<<5 + 1']],
    ['>> 6',['>> 5','>> 7','/ 64','/ (1 << 6)']],
  ],[
    ['size > self._maxsize',['size >= self._maxsize','size > self._maxsize + 1','size > self._maxsize - 1','size == self._maxsize']],
    ['self.dynamic_entries.clear()',['pass','None']],
    ['self._current_size = 0',['pass','None','self._current_size = size']],
    ['appendleft',['append']],
    ['self._current_size += size',['self._current_size = size','self._current_size += size - 1']],
    ['self._shrink()',['pass','None','self._shrink() if self._current_size > self._maxsize + 1 else None']],
  ],[
    ["value === ''",["value.trim() === ''","value.length <= 1","!value.trim()","value.length < 2"]],
    [' : value',[' : value.trim()',' : value.toLowerCase()',' : value.toUpperCase()']],
    [guard,['!Number.isFinite(value)','!Number.isFinite(Number(value))',"typeof value !== 'boolean' && ("+guard+")",guard+' || value < 0',guard+' || value > 0',guard+' || !Number.isInteger(value)']],
    ['String(value)',['String(Number(value))',"String(typeof value === 'number' ? Math.abs(value) : value)","String(typeof value === 'number' ? Math.round(value) : value)","String(typeof value === 'boolean' ? '' : value)"]],
  ],
];
export const duties=[[0,1],[0,1,1,2,3,4],[0,0,1,2]];
export function domain(i) {
  const ints=[-65,-64,-33,-32,-31,-2,-1,0,1,2,31,32,33,64,65];
  if(i===0) return ints.flatMap(x=>ints.map(y=>[x,y]));
  if(i===1) return [33,34,35,36,67,68,69,70].flatMap(n=>(n<34?['']:['','A']).flatMap(s=>['A','B','CCC'].map(v=>[n,s,v])));
  return [null,true,false,-1,0,0.5,1,2,'',' ','  ',' a ','foo','0','initial'].map(x=>[x]);
}
export function oracle(i,[x,y,v]) {
  if(i===0) return Math.floor((x*y+32)/64);
  if(i===1) {
    if(x<33+v.length) return [[],0];
    const keep=y==='A'&&x>=67+v.length;
    return [keep?[v,y]:[v],33+v.length+(keep?34:0)];
  }
  return [x===null?'initial':x===''?' ':String(x),Number(typeof x==='boolean')];
}
