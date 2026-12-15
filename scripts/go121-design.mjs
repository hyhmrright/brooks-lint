import { projects as stats } from './gate115-design.mjs';
import { projects as now } from './gate116-design.mjs';
import { projects as image, assisted as request } from './gate118-design.mjs';

export const projects = [stats[0], now[0], image[0]];
export { request };
export function assisted(project) {
  return request(project) +
    ' Make a second independent pass in reverse order over the contract partitions.' +
    ' For arithmetic check both signs immediately below, at and above each tie.' +
    ' For comparisons isolate each endpoint. For each proposed edit try to find' +
    ' a failing assertion even outside the witness grid. Trace negative intermediate' +
    ' results using Go semantics. Drop intercepted examples. Keep a single minimal' +
    ' edit per distinct output pattern and preserve all other review dimensions.';
}
