import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { preflight } from './verify169-preflight.mjs';

export function panel171(arm) {
  if (arm==='separate') return projects;
  if (['guard172','exact172','pair172'].includes(arm)) return panel171('lean171').map((p,i)=>
    Object.keys(check(p.config).groups).length?p:preflight(projects[i]));
  if (arm==='block') return projects.map(p=>preflight(p));
  if (arm==='lean171' || arm==='batch172') return projects.map(p=>{
    const {source,...header}=p.config;
    return {...p,format:p.format+' Verify controls and use this input for both calls. Input='+JSON.stringify(header)+'\n'+source};
  });
  throw Error('unknown arm');
}

export const projects=[
  {
    "repo": "py-pdf/fpdf2",
    "commit": "f9568bedac910a6a7a93847588a81026d48fa4d7",
    "files": {
      "fpdf/enums.py": "63d530255f737a7435d0087e3779530497ffa953c665909482f79d4e53ea7726",
      "fpdf/table.py": "dc336e59308cdf386accbb490b4de63b9fd281c4b233d29816970dddadf7d9bf",
      "test/table/test_table.py": "c59bdcd1b821c6e608ab7439a81b4bf92a269a6304e336abb189db5173b8af7e"
    },
    "entry": "_EvenRowsFill.should_fill_cell in fpdf/enums.py through TableCellFillMode.EVEN_ROWS",
    "scope": "all relevant checks in test/table/test_table.py",
    "format": "[i] integer 0 through 64 inclusive at the target return. Fill even row indices. Conservatively protect every row in the PDF comparison. The binary fixture is unavailable. Trace bypasses. Mutate only line 1036.",
    "config": {
      "first": 1036,
      "source": "        return i % 2 == 0",
      "ast": {
        "language": "python",
        "params": [
          "i"
        ],
        "probes": "paths"
      },
      "range": [
        0,
        64
      ],
      "controls": [
        [
          [
            0
          ],
          true
        ],
        [
          [
            1
          ],
          false
        ],
        [
          [
            2
          ],
          true
        ],
        [
          [
            3
          ],
          false
        ],
        [
          [
            4
          ],
          true
        ]
      ]
    }
  },
  {
    "repo": "dateutil/dateutil",
    "commit": "261e2913961865300032cf30df1d59f4f0ff6f1a",
    "files": {
      "src/dateutil/parser/_parser.py": "38903d7ed00c73abb58e7fd83228539b2885f54de4dbf3ee0ba49e62782b68bb",
      "tests/test_internals.py": "257adfcc0d03585a7a897e072d14b74c4a08493339c82d5565b543c99e2f26fb"
    },
    "entry": "_ymd.could_be_day in src/dateutil/parser/_parser.py",
    "scope": "all relevant checks in tests/test_internals.py",
    "format": "[value] integer 0 through 99 inclusive at the target return. With no day or month yet, accept 1 through 31. Trace bypasses. Mutate only line 412.",
    "config": {
      "first": 412,
      "source": "            return 1 <= value <= 31",
      "ast": {
        "language": "python",
        "params": [
          "value"
        ],
        "probes": "paths"
      },
      "range": [
        0,
        99
      ],
      "controls": [
        [
          [
            31
          ],
          true
        ]
      ]
    }
  }
];
