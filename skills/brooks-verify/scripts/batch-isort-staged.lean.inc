open Isort

theorem preflightRejects (sort : String → String) (d : Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := preflightWith sort d ps
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d := by
  obtain ⟨p, member, absent⟩ := missing
  have bad : p ∈ missingPaths d ps := List.mem_filter.mpr ⟨member, by simp [absent]⟩
  cases h : missingPaths d ps with
  | nil => simp [h] at bad
  | cons q qs => simp [preflightWith, h]

theorem reviewedContract (d : Disk) (ps : List String) (missing : ∃ p ∈ ps, d p = none) :
    let r := repaired d ps
    r.failure.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
  preflightRejects fixtureSort d ps missing
