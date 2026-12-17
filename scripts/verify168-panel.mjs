export const blind=[{
  repo:'moment/moment',commit:'c2a703a4d84aa57ee2722ff8fb4a8016279fb3c4',
  files:{
    'src/lib/utils/is-leap-year.js':'2f0ebd5dbed6264a348ac7be6c48d15bccce57dc5e335a85239aafcfa479bbf3',
    'src/lib/units/year.js':'88ff769f86d0e2448253833895a844c28c88dbc4ac4c3fd8330e6da748e3d82c',
    'src/test/moment/leapyear.js':'f87c09ac776d2fb60a4348b5e4ecaf90b0c2fcc6d8d9b07235bd95824d89e404'
  },
  entry:'isLeapYear in src/lib/utils/is-leap-year.js via getIsLeapYear in src/lib/units/year.js',
  scope:'all of src/test/moment/leapyear.js',
  format:'[year] integer 1900 through 2200 inclusive. Gregorian leap rule. Mutate only line 2. Use typescript paths for this JS subset.',
  config:{first:2,source:'    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;',
    ast:{language:'typescript',params:['year'],probes:'paths'},range:[1900,2200],
    controls:[[[2010],false],[[2100],false],[[2008],true],[[2000],true]]}
},{
  repo:'axios/axios',commit:'d0b4227ce75fd93ff069aecda4b45361db4371cb',
  files:{
    'lib/core/settle.js':'81cb345548bb0eded2422443be6133cef6e555215d18d09808d018382972bd89',
    'lib/defaults/index.js':'f1337a16e0fa11d1f431804f7e30ccdc4477d6807ea68bbe3b3adadda0290874',
    'tests/browser/requests.browser.test.js':'35ef918042a226abefc6ffc75d6a323704228881874828625665bfe4a99fdf4e'
  },
  entry:'default validateStatus at lib/defaults/index.js:163 via lib/core/settle.js',
  scope:'all of tests/browser/requests.browser.test.js, distinct status decisions reaching the default predicate',
  format:'[status] integer 100 through 599 inclusive. Accept 2xx. Trace bypasses but mutate only line 163. Use typescript paths for this JS subset.',
  config:{first:163,source:'    return status >= 200 && status < 300;',
    ast:{language:'typescript',params:['status'],probes:'paths'},range:[100,599],
    controls:[[[200],true],[[500],false],[[400],false],[[404],false]]}
}];

// Secondary host audit only. The second Moment test file is withheld from reviewers.
export const widerMoment={
  path:'src/test/moment/is-leap-year.js',
  sha256:'1b3bcabc6a3a6c119ec17042d76bd16a9ffaa9f0a5c7b5e2832884a17ee63e20',
  additional:[1,4,100,400,1700,1900,1904,2024,3448,4000,0,-400].map(year=>
    [[year],[4,400,1904,2024,3448,4000,0,-400].includes(year)])
};

// Post-diagnosis only. Seed from the wider tests before drafting. Never
// count this supplied evidence as independent discovery.
export function assistedPanel(discover) {
  const p=blind[0];
  const config={...p.config,controls:[...p.config.controls,...widerMoment.additional]};
  const {baseline,groups}=discover(config,{checksum:true});
  if (baseline || !Object.keys(groups).length) throw Error('expected empty baseline with supplemental evidence');
  return [{...p,files:{...p.files,[widerMoment.path]:widerMoment.sha256},
    scope:p.scope+' and every integer case in '+widerMoment.path,
    format:p.format+' Apply controls outside the witness range too. Include the host supplied history in both calculator calls and every tuple in the report. Verify these edits independently. history='+JSON.stringify(groups),
    config}];
}
