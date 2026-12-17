import { preflight } from './verify169-preflight.mjs';

export const projects=[
  {"repo":"django/django-localflavor","commit":"5f2278d0a697904eb5c90dd8b9d0d45844fa69a4",
    "files":{"localflavor/pl/forms.py":"1dc1d6ca92b7bb6dff36e3c676a73006eada9a2787017789702285b8a45691bd","tests/test_pl.py":"6af2d0a69e3ba3df12999cb7ce99c9197143c6aa909f61b4496fb5527ac7e2e0"},
    "entry":"PLPESELField.has_valid_checksum via clean in localflavor/pl/forms.py","scope":"all relevant assertions in tests/test_pl.py",
    "format":"[result] integer 0 through 405 inclusive at the target return. Accept weighted sums divisible by ten before date validation. Trace bypasses and apply all observable controls even outside range. Mutate only line 67.",
    "config":{"first":67,"source":"        return result % 10 == 0","ast":{"language":"python","params":["result"],"probes":"paths"},"range":[0,405],"controls":[[[110],true],[[200],true],[[106],false]]}},
  {"repo":"TheAlgorithms/JavaScript","commit":"5c39e87a9a31f279c60f830ad74a845e4788a517",
    "files":{"String/ValidateCreditCard.js":"742670d4ff4b42d56fe515bdb9c3a642bd6e62bf20bac688387087a22c8e741d","String/test/ValidateCreditCard.test.js":"1429fde84c68f9bd6243d15b086ef7c6febba610a4035f430ff58823b9452561"},
    "entry":"luhnValidation via validateCreditCard in String/ValidateCreditCard.js","scope":"all relevant assertions in String/test/ValidateCreditCard.test.js",
    "format":"[validationSum] integer 1 through 143 inclusive at the target return. Accept weighted sums divisible by ten. Use typescript paths for JS. Trace bypasses and apply all observable controls even outside range. Mutate only line 31.",
    "config":{"first":31,"source":"  return validationSum % 10 === 0","ast":{"language":"typescript","params":["validationSum"],"probes":"paths"},"range":[1,143],"controls":[[[30],true],[[29],false],[[34],false],[[125],false]]}},
  {"repo":"TheAlgorithms/TypeScript","commit":"19b4ced86c99815f142d4a46a028f55487b8038a",
    "files":{"maths/is_leap_year.ts":"4d7e44492e2ebcdfe7185ffa4987e49e0a55e34e25682833bd64e5943d911092","maths/test/is_leap_year.test.ts":"e3c47d88a23ac7f13cb95fa7ca9f8427e23c037de9c49d7995d9bce3aa817139"},
    "entry":"isLeapYear in maths/is_leap_year.ts","scope":"all relevant assertions in maths/test/is_leap_year.test.ts",
    "format":"[year] integer 1800 through 2200 inclusive at the target return. Gregorian leap rule. Nonthrow checks alone do not constrain Boolean output. Trace bypasses and apply all observable controls even outside range. Mutate only line 17.",
    "config":{"first":17,"source":"  return year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)","ast":{"language":"typescript","params":["year"],"probes":"paths"},"range":[1800,2200],"controls":[[[4],true],[[8],true],[[12],true],[[2004],true],[[400],true],[[800],true],[[1200],true],[[1600],true],[[2000],true],[[2400],true],[[40000],true],[[1],false],[[313],false],[[1997],false],[[2001],false],[[2021],false],[[13337],false],[[100],false],[[200],false],[[300],false],[[700],false],[[2100],false]]}},
  {"repo":"TheAlgorithms/Python","commit":"9059f70e80e3be3c987b9e7c20d63f5053b0d440",
    "files":{"maths/special_numbers/evil_number.py":"36a482550d48bf4c0391acdff7598779a5c89986c02a1bc0ac220aeae2a3c7c0"},
    "entry":"is_evil_number in maths/special_numbers/evil_number.py","scope":"all relevant assertions in maths/special_numbers/evil_number.py",
    "format":"[count] integer 0 through 64 inclusive at the target return. Accept even popcounts. Include all doctests. Trace bypasses and apply all observable controls even outside range. Mutate only line 61.",
    "config":{"first":61,"source":"    return count % 2 == 0","ast":{"language":"python","params":["count"],"probes":"paths"},"range":[0,64],"controls":[[[0],true],[[2],true],[[1],false],[[3],false]]}}
];

export function isolation(arm) {
  if (arm==='separate') return projects;
  if (arm==='block' || arm==='compact170') return projects.map(p=>preflight(p));
  throw Error('unknown isolation arm');
}
