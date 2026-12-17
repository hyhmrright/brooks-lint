// Only the last decision is mutable. The reviewer derives intermediate sums.
export const identifiers=[{
  repo:'python-validators/validators',commit:'22786cc6e7283a0fa452c179797e447f798db9f0',
  files:{
    'src/validators/finance.py':'abdd4c64d64584f37d9a05aa014f826cca2546e21d07ecebecc89fc2e0d09aa4',
    'tests/test_finance.py':'3bc554dd739435187f9bcdb7bfb5a935fdb7253e19b1464a4f48d7484555e182'
  },
  entry:'sedol in src/validators/finance.py',
  scope:'only test_returns_true_on_valid_sedol in tests/test_finance.py',
  format:'[check] integer weighted sum 0 through 300 inclusive at the final return. Test divisibility by ten. Trace bypasses but mutate only line 150. Use Python paths.',
  config:{first:150,source:'    return (check % 10) == 0',
    ast:{language:'python',params:['check'],probes:'paths'},range:[0,300],
    controls:[[[130],true],[[60],true],[[20],true]]}
},{
  repo:'validatorjs/validator.js',commit:'9ff342479591ca5a43cb30000195bcf55c1bbed9',
  files:{
    'src/lib/isISSN.js':'388624edadc23e3631ff10b3d5f77f5675161c05f0ad2418039a758e318cf538',
    'test/validators.test.js':'3c8dee37839b28341ef92085348e400fb4c9abc72860bc960c533e504a61a313'
  },
  entry:'isISSN in src/lib/isISSN.js',
  scope:'only the case_sensitive true block at test/validators.test.js:7194-7206 without require_hyphen',
  format:'[checksum] integer weighted sum 0 through 325 inclusive at the final return. Test divisibility by eleven. Trace bypasses but mutate only line 19. Use typescript paths for this JavaScript subset.',
  config:{first:19,source:'  return checksum % 11 === 0;',
    ast:{language:'typescript',params:['checksum'],probes:'paths'},range:[0,325],
    controls:[[[132],true],[[132],true],[[165],true],[[165],true]]}
}];

// A later holdout from the same JS repository. All invalid cases bypass the sum.
export const routing=[{
  repo:identifiers[1].repo,commit:identifiers[1].commit,
  files:{
    'src/lib/isAbaRouting.js':'d6742621b06dc79c66bf9876055fadbf575d7c144d98f56485d854ab641add43',
    'test/validators.test.js':identifiers[1].files['test/validators.test.js']
  },
  entry:'isAbaRouting in src/lib/isAbaRouting.js',
  scope:'the complete isAbaRouting test in test/validators.test.js',
  format:'[checkSumVal] integer weighted sum 0 through 297 inclusive at the final return. Test divisibility by ten. Trace bypasses but mutate only line 19. Use typescript paths for this JavaScript subset.',
  config:{first:19,source:'  return (checkSumVal % 10 === 0);',
    ast:{language:'typescript',params:['checkSumVal'],probes:'paths'},range:[0,297],
    controls:[[[140],true],[[80],true],[[160],true],[[80],true]]}
}];

// Additional distinct decisions from tests outside the two requested blocks.
// Keep these out of the blind prompts and the scoped score.
export const wider=[
  [[[58],false],[[120],true],[[100],true]],
  [[[0],true],[[110],true],[[164],false],[[1],false],[[161],false],[[195],false]]
];
