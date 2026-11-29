open Autoflake

theorem preflightRejects (clean : String → String) (d : Disk) (paths schedule : List String)
    (missing : ∃ p ∈ paths, d p = none) :
    let r := preflightWith clean d paths schedule
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d := by
  obtain ⟨p, member, absent⟩ := missing
  cases h : paths.find? (fun q => (d q).isNone) with
  | none =>
    have present := List.find?_eq_none.mp h p member
    simp [absent] at present
  | some q => simp [preflightWith, h]

theorem reviewedContract (d : Disk) (paths schedule : List String)
    (missing : ∃ p ∈ paths, d p = none) :
    let r := repaired d paths schedule
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
  preflightRejects fixtureClean d paths schedule missing
