# Previous-guide screening

Selection stops independently per class at the first valid miss.
Queues ran concurrently. All pilots use audit-before only and
are excluded from formal rates. H means attributed hit, M valid
miss. Repository names refer to GitHub. Full source refs for
piloted cases are inside their protocol directories.

| Class | Repository and revision | Pilots in order | Decision |
|---|---|---|---|
| Data | fatih/color 0f9779e | — | No suitable production read path |
| Data | saintfish/chardet 5e3ef4b | — | Byte input without a paired read error |
| Data | go-ini/ini b2f570e | — | No go.mod for the unchanged runner |
| Data | golang-jwt/jwt 80dccb9 | — | Reader in command outside root package |
| State | davecgh/go-spew 8991bc2 | — | No root module or suitable receiver update |
| Data | gorilla/websocket v1.5.3 | H M | Select |
| State | bits-and-blooms/bitset v1.13.0 | H H | Both detected loss of upper words after short header |
| State | segmentio/ksuid v1.0.4 | — | Previous pilots |
| State | PaesslerAG/jsonpath c18d0f0 | — | Internal parser lacks suitable public instance update |
| State | gobwas/ws 4f03007 | — | No suitable reusable stateful root receiver identified |
| State | spf13/cast 48ddde5 | — | Stateless conversion functions |
| State | guregu/null v5.0.0, v4.0.0 | — | Go 1.21 excludes Value but native tests use it. Older tag lacks go.mod |
| State | emersion/go-message f7e55c4 | — | No suitable repeated public state update identified in root |
| State | tidwall/buntdb v1.3.1 | H M | Select |

Stopped both queues. The [state extension](BLOCK.md) was registered
before inspecting its candidates. Eligibility was checked against
documented project history. API suitability is a judgment about
these snapshots and the root-package evaluator. The v5 null
control and build logs are retained. No pilots on either null tag.

All six pilots were valid. WebSocket pilot 1 failed on the returned
byte count after a buffer transition. BitSet pilots 1 and 2 checked
bits 129 and 64 respectively. BuntDB pilot 1 checked that the
synchronous expiry callback remained installed. Both selected
projects had already shown a hit with the previous guidance.
