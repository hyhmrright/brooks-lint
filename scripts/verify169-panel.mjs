import { blind,widerMoment } from './verify168-panel.mjs';
import { preflight } from './verify169-preflight.mjs';

export const fresh=[{
  repo:'braintree/card-validator',commit:'a260bc94ce1772b00c0cae0d2f3d73f690338d55',
  files:{
    'src/luhn-10.js':'38ed89e2aada95f9d7f2990b371c8f3d354295cbf3c4885e84a9dcbee96f6b3a',
    'src/card-number.ts':'bcda53944fedc5c43d3221c860f7176f57f066eb686fc6c1df8e2d6be854a440',
    'src/__tests__/card-number.ts':'dc1b5259faf72d4a497b2264497c81433df797e3c6ca9b4d0a1b6220f42999c9'
  },
  entry:'luhn10 in src/luhn-10.js via cardNumber in src/card-number.ts',
  scope:'all distinct checksum decisions observable in src/__tests__/card-number.ts',
  format:'[sum] integer 1 through 171 inclusive after weighting. Accept multiples of ten. Trace length masks and bypasses. Mutate only line 49 using typescript paths for JS.',
  config:{first:49,source:'  return sum % 10 === 0;',
    ast:{language:'typescript',params:['sum'],probes:'paths'},range:[1,171],
    controls:[90,30,50,31,60,62,1,9,10,11,6,40,21,61].map(n=>[[n],n%10===0])}
},{
  repo:'sympy/sympy',commit:'5a5360a0e55913935aaa93d9a3cbf4272b40b51f',
  files:{
    'sympy/solvers/diophantine/diophantine.py':'894ebdebd29eb04ba6f464e8fc5ece82266429cd3b56e0136e5a788e6939184c',
    'sympy/solvers/diophantine/tests/test_diophantine.py':'9f13fd57138b539060a3dca9c87175e31518436b2a5e628f07420f833200c31b'
  },
  entry:'_even in sympy/solvers/diophantine/diophantine.py',
  scope:'all direct _even assertions in sympy/solvers/diophantine/tests/test_diophantine.py, excluding indirect solver coverage',
  format:'[i] integer 0 through 32 inclusive. Accept even integers. Mutate only line 1250.',
  config:{first:1250,source:'    return i % 2 == 0',
    ast:{language:'python',params:['i'],probes:'paths'},range:[0,32],
    controls:[[[1],false],[[0],true]]}
}];

export const control={
  repo:'nodejs/undici',commit:'e5cacdd15b48b7d5944eced515221cdb87dfde20',
  files:{
    'lib/web/websocket/util.js':'bb4a7bd7f2bf57e45245e41e05cc8d0bdb55feabfd16bbaff7a381863ba5907f',
    'test/websocket/permessage-deflate-windowbits.js':'f3f0d1b84b5d1aeb5a8e337d05151a217c350323dddf85b4b8096669fb81e368'
  },
  scope:'all direct numeric window size assertions in permessage-deflate-windowbits.js',
  config:{first:246,source:'  return num >= 8 && num <= 15',
    ast:{language:'typescript',params:['num'],probes:'paths'},range:[0,100],
    controls:[0,1,7,8,9,10,11,12,13,14,15,16,100,1000,999999].map(n=>[[n],n>=8 && n<=15])}
};

const p=blind[0];
export const regression={...p,files:{...p.files,[widerMoment.path]:widerMoment.sha256},
  scope:p.scope+' and every integer case in '+widerMoment.path,
  format:p.format+' Apply controls outside the witness range too.',
  config:{...p.config,controls:[...p.config.controls,...widerMoment.additional]}};

export function trial(arm) {
  const panel=[...fresh,regression];
  if (arm==='brief') return panel;
  if (arm==='early' || arm==='block') return panel.map(p=>preflight(p,{legacyJSON:arm==='early'}));
  throw Error('unknown trial arm');
}
