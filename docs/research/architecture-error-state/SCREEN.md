# Previous-guide screen

Two ordered extensions were registered in [BLOCK](BLOCK.md). Work
overlapped within the queue. Selection followed queue order. H is
an attributed native test failure, M a valid miss. All eight pilots
are excluded from formal scoring. Full refs accompany the archived
sources. Eligibility uses the repository's documented history.

| GitHub source and tag | Pilot 1 | Pilot 2 | Decision |
|---|---|---|---|
| BurntSushi/toml v1.4.0 | — | — | Native vet failed on unused String result |
| rs/xid v1.6.0 | H | H | Both detected stale ID after invalid padding |
| Masterminds/semver v3.3.1 | H | H | Both detected loss of original spelling after failed Scan |
| hashicorp/go-version v1.7.0 | H | H | Both detected lost metadata after unsupported Scan input |
| golang/snappy | — | — | Prior panel |
| shopspring/decimal | — | — | Prior screening exposure, conservatively excluded |
| pelletier/go-toml v2.2.3 | — | — | Native vet failed on malformed tag. Probe also used wrong return arity |
| pierrec/lz4 v4.1.21 | — | — | [Native vet failed](lz4.log.txt) before fixture preparation |
| magiconair/properties v1.8.9 | M | — | Select |
| ulikunitz/xz v0.5.12 | M | — | Select |

Stop here. The earlier semver panel used blang/semver. No previous
tuning was found for either selected repository. All five piloted
controls passed. The two rejected TOML controls and their logs are
preserved. No pilots used the revised guide or checklist.

The two selected faults share a mechanism. Discarding bytes delivered
with EOF loses a valid property in one project and suppresses rejection
of trailing data in the other. This screen supplies no new formal
nondefault-state case.
