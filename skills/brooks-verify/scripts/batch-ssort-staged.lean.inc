theorem reviewedSsortContract (d : Ssort.Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := Ssort.repaired d ps
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
  preflightRejects Ssort.fixtureSort d ps ps missing
