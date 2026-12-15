import { load } from './equivalence-panel.mjs';
export { request } from './gate115-design.mjs';

export const projects=load('verify130-projects','441fdc43ec357522e573a696d3414d8bbd2e8948031b0e15c88c6da34d1db549');
export const labels=[['clamp'],['path components']];
export const rules=[
  [
    [174,'value < 1',['value <= 1','value < 0','value < 2','value < 3','value <= 2','value == 0','False','True']],
    [175,'1',['0','2','value']],
    [176,'value > 2',['value >= 2','value > 1','value > 0','value >= 1','value > 3','value == 3','True','False']],
    [177,'2',['1','3','value']],
    [178,'value',['0','1','2','3','value + 1','value - 1','3 - value','value+1','value-1']],
  ],
  [
    [9,"path.split('/')",["path.split('/', 2)","path.split('/', 3)","path.split('/').slice(0, 2)",
      "path.split(/\\/+/)","path.split('/').filter(Boolean)","path.split('/').reverse()"]],
    [10,"paths[0] === ''",['true','false','paths.length > 1','paths.length === 2',
      "paths[0] !== ''","paths[0] === '' && paths.length > 1","paths[0] === '' && paths.length === 2",
      "path.startsWith('/')","paths.includes('')","!paths[0]"]],
    [11,'paths.shift()',["paths.pop()","paths.splice(0, 2)","paths.splice(0, 1)","while (paths[0] === '') paths.shift()"]],
    [13,'paths',['paths.reverse()','paths.slice(0, 1)','paths.slice(0, 2)','paths.slice(-1)',
      'paths.filter(Boolean)','[paths[0] ?? \'\']','paths.sort()','[...new Set(paths)]']],
  ],
];
export const domain=i=>(i ? ['','/','/hello','hello','hello/world','/hello/world','//hello','/hello/','hello//world','//','///hello','hello/'] :
  [-2,-1,0,1,2,3,4,99]).map(x=>[x]);
export function oracle(i,[x]) {
  if(!i) return Math.max(1,Math.min(2,x));
  return x==='' ? [] : x.replace(/^\//,'').split('/');
}
