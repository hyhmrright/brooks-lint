// Retrospective only. No model-supplied strings enter the compiler.
import { measure } from './retain123-native.mjs';
import { projects,rules } from './retain123-design.mjs';
import { extra } from './verify124-extra.mjs';
console.log(JSON.stringify(projects.map((p,i)=>measure(i,p,rules[i].concat(extra[i])))));
