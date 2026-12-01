open PyUpgrade

private theorem findsAbsent (d : Disk) {p : String} {ps : List String}
    (member : p ∈ ps) (absent : d p = none) :
    ∃ bad, ps.find? (fun path => (d path).isNone) = some bad := by
  induction member with
  | head => exact ⟨p, by rw [List.find?_cons, absent]; rfl⟩
  | tail q _ ih =>
    obtain ⟨bad, found⟩ := ih
    cases h : d q with
    | none => exact ⟨q, by rw [List.find?_cons, h]; rfl⟩
    | some _ => exact ⟨bad, by rw [List.find?_cons, h]; exact found⟩

theorem preflightRejects (rewrite : String → String) (d : Disk) (ps : List String)
    (missing : ∃ p ∈ ps, d p = none) :
    let r := preflightWith rewrite d ps
    r.failure.isSome = true ∧ exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d := by
  obtain ⟨p, member, absent⟩ := missing
  obtain ⟨bad, found⟩ := findsAbsent d member absent
  unfold preflightWith
  rw [found]
  exact ⟨rfl, rfl, rfl, rfl⟩

theorem reviewedContract (d : Disk) (ps : List String) (missing : ∃ p ∈ ps, d p = none) :
    let r := preflight d ps
    r.failure.isSome = true ∧ exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d :=
  preflightRejects fixtureRewrite d ps missing
