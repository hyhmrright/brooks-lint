# Previous-guide screening record

The [rules](RULES.md) froze the eligibility checks, two-attempt
limit and order before regression. The [additional order](BLOCK.md)
was fixed once the first block could no longer produce two projects.
Only the previous guide was piloted. Selection used the registered
order even where independent jobs overlapped. All pilot scores
are excluded from the formal tables.

| Order | Snapshot | Base IDs | Pilot 1 | Pilot 2 | Decision |
|---:|---|---:|---|---|---|
| 1 | [go-querystring v1.1.0](https://github.com/google/go-querystring/tree/1f4a1f9d6e29d314b2513651973fca5c4d4498f1) | 13 | Hit | Hit | Exclude |
| 2 | [ULID v2.1.0](https://github.com/oklog/ulid/tree/09b4b3eae8826fac0fcc4d1505eb00179d508cf6) | 105 | — | — | Invalid planted control |
| 3 | [decimal v1.4.0](https://github.com/shopspring/decimal/tree/a1bdfc355e9c71119322b748c95f7d6b82566e30) | 106 | Hit | Hit | Exclude |
| 4 | [xxhash v2.3.0](https://github.com/cespare/xxhash/tree/998dce232f17418a7a5721ecf87ca714025a3243) | — | — | — | Invalid clean control |
| 5 | [KSUID v1.0.4](https://github.com/segmentio/ksuid/tree/28dc167a7824cd876a4cf3ce6f1bdaa1dda7c9c2) | 62 | Hit | Hit | Exclude |
| 6 | [orderedcode v0.0.1](https://github.com/google/orderedcode/tree/9a3d15e0d5340bb1ba5db4071afd931e18b6e013) | 11 | Miss | Stopped | Include |
| 7 | [copystructure v1.2.0](https://github.com/mitchellh/copystructure/tree/d4ce1f938f7a7ea2a40bff4544b56be9c00b5e84) | 52 | Hit | Hit | Exclude |
| 8 | [Brotli v1.1.0](https://github.com/andybalholm/brotli/tree/17e5901d050574f228e7d5a3f754a30a7cb55d55) | 23 | Miss | Stopped | Include |

The selected pair is orderedcode and Brotli. Searches of guide and
research report history by module path found no documented tuning
on either. Undocumented exposure cannot be ruled out. All ten
pilots were valid. Eight detected their fault. The [pilot archive](pilots.tar.gz)
includes all ten original submissions and replays plus the two
invalid control logs. Exclusion uses the observed control result
even if a nondeterministic failure might not recur.

## What the controls and pilots tested

- Both go-querystring pilots caught loss of nonempty partial URL
  values when custom encoding returned an error.
- ULID zeroed entropy on a monotonic reader error. TestMonotonicSafe
  failed in the planted control. The log does not establish that
  the mutation caused the failed ordering check.
- Both decimal pilots caught restoration of the old exponent after
  decoding a new exponent and rejecting a malformed coefficient.
- The xxhash dynamic test process was killed on the clean base.
  The proposed mutation was never admitted.
- Both KSUID pilots caught rejection of a complete payload delivered
  with an error. This mutation accepts any non-nil error as its
  trigger. The UUID fault is narrower. The second KSUID pilot used EOF.
- orderedcode loses the Infinity discriminator when Parse rejects
  a malformed input for a single increasing StringOrInfinity
  destination. The probe first parses infinity into that destination.
  The pilot used a string-valued destination in a multi-item test.
  The mutation deliberately excludes multi-item and decreasing calls.
- Both copystructure pilots caught a custom copier's result being
  exposed alongside an error. The public API returns nil with the
  error, even for a non-nil custom result.
- Brotli suppresses a destination error only when the sink reports
  the entire nonempty write. The public writer should propagate that
  error. The probe accepts all bytes and returns a sentinel error.
  The pilot sink returned zero and an error, missing this case.

## Freeze points

Each tree below extends its predecessor with the named material.
The ordered sequence reconstructs the local snapshots from the files
in this directory. Inputs were frozen before the corresponding pilots.
Each bundle has a SHA-256 sidecar. The initial snapshot is the full
tree of [c6563d6](https://github.com/hyhmrright/brooks-lint/commit/c6563d67dc8175ac7989cfd51cfcbc60319b0a80).
The freezes were local. Publication followed repository checks.

| Added material | Git tree prefix |
|---|---|
| Guide, rules, UUID diagnosis and regression inputs | 86f5eac9 |
| [First two candidates](fresh-inputs.tar.gz) | daec7d8a |
| [decimal](decimal.tar.gz) | a548f818 |
| [xxhash](xxhash.tar.gz) | 1dad67b0 |
| Additional candidate order | 672b59ee |
| [KSUID](ksuid.tar.gz) | 9ac3fc8b |
| [orderedcode](ordered.tar.gz) | 80875b88 |
| [copystructure](copy.tar.gz) | 8549e2f8 |
| [Brotli](brotli.tar.gz) | df4eeb78 |
