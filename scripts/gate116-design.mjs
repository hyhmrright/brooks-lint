import { load } from './equivalence-panel.mjs';
import { request, assisted as checklist } from './gate115-design.mjs';

export { request };
export const projects=load('gate116-projects','b7bf3353dac3016937d6dc575b4816452ec3c4c36d7b1c388192d2635a3b814a');
export function assisted(p) {
  return checklist(p)+' For every interval include a strict interior point, equality on each side and values outside. '+
    'Cross each partition with another parameter or prior state. Vary one factor at a time in an existing test, '+
    'including default versus explicit arguments and repeated separators where applicable. '+
    'Trace both original and changed outputs. Put only complete witness tuples in bracketed code spans.';
}

export const labels=[
  ['lower exclusion','upper exclusion','both conditions required'],
  ['reject invalid','preserve existing members','accept valid'],
  ['first separator','render complete name','keep key'],
];
export const rules=[
  [
    ['now.After(beginTime)',['!now.Before(beginTime)','(true || now.After(beginTime))','now.After(beginTime) || now.Equal(beginTime)','now.Before(beginTime)']],
    ['now.Before(endTime)',['!now.After(endTime)','(true || now.Before(endTime))','now.Before(endTime) || now.Equal(endTime)','now.After(endTime)']],
    ['now.After(beginTime) && now.Before(endTime)',['now.After(beginTime) || now.Before(endTime)','true || now.After(beginTime) && now.Before(endTime)']],
  ],[
    ['value not in self._valid_flags',['False','value in self._valid_flags','value not in self._valid_flags and self._flags','value not in self._valid_flags and not self._flags','value not in self._valid_flags and len(self._flags) == 1']],
    ['return self._flags.add(value)',['self._flags = {value}','self._flags.clear(); return self._flags.add(value)','self._flags.discard(value)']],
    ['self._flags.add(value)',['None','self._flags.add(value) if self._flags else None','self._flags.add(value) if not self._flags else None']],
  ],[
    ["replace(splitBy, ' ').split(' ')",["split(splitBy)","replace('_', ' ').split(' ')","replace('.', ' ').split(' ')","replace(splitBy, ' ').split(' ', 2)"]],
    ['${parentName}.${fnKey}',['${parentName}${splitBy}${fnKey}','${parentName}.${fnKey.split(".")[0]}','${parentName}.${fnKey.replace(".", "_")}']],
    ['{ fnKey, fnName, parentName }',["{ fnKey: fnKey.split('.')[0], fnName, parentName }","{ fnKey: fnKey.replace('.', '_'), fnName, parentName }","{ fnKey: fnKey.slice(1), fnName, parentName }"]],
  ],
];
export function domain(i) {
  const days=[1,2,3,4,5];
  if(i===0) return days.flatMap(x=>days.flatMap(a=>days.map(b=>[x,a,b])));
  if(i===1) return [[],['A'],['B'],['A','B']].flatMap(s=>['A','B','X'].map(v=>[s,v]));
  return ['table','column'].flatMap(parent=>['getRow','getSize','_expandRows','a.b','a_b'].flatMap(k=>
    [[parent+'_'+k],[parent+'_'+k,'_'],[parent+'.'+k,'.']]));
}
export function oracle(i,[x,a,b]) {
  if(i===0) return a<x&&x<b;
  if(i===1) return a==='X'?[x,true]:[[...new Set([...x,a])].sort(),false];
  const j=x.indexOf(a??'_');
  return [x.slice(0,j),x.slice(j+1),x.slice(0,j)+'.'+x.slice(j+1)];
}
