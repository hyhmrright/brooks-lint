// Freeze independently of the development panel. Never send controls to the reviewer.
export const holdouts=[
  {
    repo:'python/cpython',commit:'b06494d379bf7b146426f44f721505bcf0abdf99',
    files:{
      'Lib/calendar.py':'af59a85ff831a28bc9d37b0fabcd260b198e55b09db32fb170536f0e2f8daf1c',
      'Lib/test/test_calendar.py':'77b054c9b4d4c5be8996a1acc64e8aad27edee35b7ec9fab333497ccfbe988d4'
    },
    entry:'calendar.isleap',scope:'all direct assertions in test_isleap in Lib/test/test_calendar.py',
    format:'[year] integer 1896 through 2004 inclusive. Return the Gregorian leap Boolean, including the century exception and its override.',
    config:{first:164,source:'    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)',
      ast:{language:'python',params:['year'],probes:'paths'},range:[1896,2004],
      controls:[[[2000],true],[[2001],false],[[2002],false],[[2003],false]]}
  },
  {
    repo:'encode/django-rest-framework',commit:'657e4afe1083eff831f62c9f6454cfaeccc9255d',
    files:{
      'rest_framework/status.py':'8098efb563d511ed80e1258843da2523afcc4e144981227528349bfc8b5188ec',
      'tests/test_status.py':'b8bb2d250379ab135c82812d4fafd49d66b465b74da375282e894b938989faf7'
    },
    entry:'is_success in rest_framework/status.py',scope:'all is_success assertions in test_status_categories',
    format:'[code] integer in [199,200,299,300] in order. Each input is an independent obligation. Return whether the status is 2xx.',
    config:{first:15,source:'    return 200 <= code <= 299',
      ast:{language:'python',params:['code'],probes:'cases'},domain:[[199],[200],[299],[300]],
      controls:[[[199],false],[[200],true],[[299],true],[[300],false]]}
  }
];

export const expanded=[...holdouts,{
  repo:'Rhymond/go-money',commit:'b43ce49343a684c955ffb1a4e4165b81db8989b7',
  files:{
    'calculator.go':'8daadbfe0da8657afc7e4f9f6a59c1cdb09df4c10d48fce64fff82c0a942dcd2',
    'money.go':'db328c3322523eac54d14dad43bec63555a4a148d869f5ee7502172b6ad4fe84',
    'money_test.go':'d0e203ad24c99604b1b89b7d03b3f83d0fa1dbea4d247cbdd3b8dde087ac4fca'
  },
  entry:'the fallback at calculator.go:40 in calculator.absolute',scope:'the complete TestMoney_Absolute table in money_test.go through Money.Absolute',
  format:'[a] integer minor units from 0 through 3 inclusive at the fallback. Return the absolute amount. Trace all table rows including bypasses. Mutate only line 40.',
  config:{first:40,source:'\treturn a',
    ast:{language:'go',params:['a'],probes:'paths'},range:[0,3],
    controls:[[[0],0],[[1],1]]}
}];
