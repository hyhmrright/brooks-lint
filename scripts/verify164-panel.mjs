import { expanded } from './verify163-panel.mjs';
// First encounter. Only the final predicate is under mutation.
export const fresh=[{
  repo:'date-fns/date-fns',commit:'a9739fb3e5384a810e90d7376446f6d84ecc5029',
  files:{
    'pkgs/core/src/isLeapYear/index.ts':'507968b8345fa6b0eda9e1ecf98a3d7cfc4ef5530b50f30212e3ff3b10464ee4',
    'pkgs/core/src/isLeapYear/test.ts':'1edd91456cba2aefe0222e69c583d1009d9908b208cb41616c8f08e69a759618'
  },
  entry:'the final return at pkgs/core/src/isLeapYear/index.ts:30',
  scope:'the first four direct local Date cases in pkgs/core/src/isLeapYear/test.ts, before the timestamp test',
  format:'[year] integer local calendar year 1996 through 2104 inclusive after getFullYear. Return the Gregorian leap Boolean. Mutate only the final predicate.',
  config:{first:30,source:'  return year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0);',
    ast:{language:'typescript',params:['year'],probes:'paths'},range:[1996,2104],
    controls:[[[2012],true],[[2014],false],[[2100],false],[[2000],true]]}
}];
export const ranges=[expanded[0],...fresh];
export const remaining=expanded.slice(1);
