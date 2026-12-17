import { republican } from './verify165-panel.mjs';

export const supplemental=[...republican,{
  repo:'encode/httpx',commit:'e347fb5e93b91f7cf63a575f595f33db8d90fe20',
  files:{
    'httpx/_status_codes.py':'0d89fedae7c180c797cb9b3cc77fd307bc2302e00031ec136a43eb9b9ad712c7',
    'httpx/_models.py':'af118b075a5bcece608acbc989b221703935cbea128a4a98ca21a23ff3e860ac',
    'tests/models/test_responses.py':'8bc046610e0faa1c4531c4d2006bfc87c5ba2aaecf82b135413e64eb86712de3'
  },
  entry:'codes.is_error at httpx/_status_codes.py:85 via Response.is_error in httpx/_models.py',
  scope:'all direct response.is_error assertions in tests/models/test_responses.py',
  format:'[value] integer status 199 through 600 inclusive. Return true for client and server errors (4xx and 5xx). Mutate only line 85.',
  config:{first:85,source:'        return 400 <= value <= 599',
    ast:{language:'python',params:['value'],probes:'paths'},range:[199,600],
    controls:[[[200],false],[[403],true],[[500],true],[[200],false]]}
}];

// Use the calculator's TypeScript grammar for the shared JavaScript subset.
export const luxon=[{
  repo:'moment/luxon',commit:'f427515a38f6a671f8de663e6bcc040ed81f114e',
  files:{
    'src/impl/util.js':'73fdbf27c029c7fea52bb27b7a3c280d253d90d25f3d9202d876041c7acd56ca',
    'src/datetime.js':'3d9f621bf75bf5d2f2e1646cd30afdfac1987f704344ce5c49f835ae1f59c696',
    'test/datetime/misc.test.js':'8953498b3b22dc5f3bd35c2467bf5d0282dc0278464913159ed01308ae315702'
  },
  entry:'isLeapYear in src/impl/util.js:190 via DateTime.isInLeapYear in src/datetime.js',
  scope:'the two valid DateTime.local assertions at test/datetime/misc.test.js:86-87',
  format:'[year] integer local year 1996 through 2104 inclusive. Return Gregorian leap status including century exceptions. Mutate only line 190. Use the typescript calculator grammar for this JS subset.',
  config:{first:190,source:'  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);',
    ast:{language:'typescript',params:['year'],probes:'paths'},range:[1996,2104],
    controls:[[[2017],false],[[2020],true]]}
}];
