theorem reviewedReorderContract (d : ReorderImports.Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := ReorderImports.repaired d ps
    r.failure.isSome = true ∧ PyUpgrade.exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d :=
  preflightRejects ReorderImports.fixtureRewrite d ps missing
