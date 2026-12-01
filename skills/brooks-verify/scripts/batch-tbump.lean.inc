open BatchUpdate VersionCLIs

private theorem preparationFails (d : Disk) {p : String} {ps : List String}
    (member : p ∈ ps) (missing : tbumpPatch (d p) = none) :
    ∃ bad, prepare d (tbumpTargets ps) = .error bad := by
  induction member with
  | head => exact ⟨p, by rw [tbumpTargets, List.map_cons, prepare]; dsimp only; rw [missing]⟩
  | tail q _ ih =>
    obtain ⟨bad, failed⟩ := ih
    cases h : tbumpPatch (d q) with
    | none => exact ⟨q, by rw [tbumpTargets, List.map_cons, prepare]; dsimp only; rw [h]⟩
    | some _ =>
      exact ⟨bad, by rw [tbumpTargets, List.map_cons, prepare]; dsimp only; rw [h]; rw [← tbumpTargets, failed]; rfl⟩

theorem reviewedContract (d : Disk) (ps : List String) (missing : ∃ p ∈ ps, tbumpPatch (d p) = none) :
    (tbump d ps).failure.isSome = true ∧ exitCode (tbump d ps) = 1 ∧
    (tbump d ps).writes = [] ∧ (tbump d ps).disk = d := by
  obtain ⟨p, member, miss⟩ := missing
  obtain ⟨bad, failed⟩ := preparationFails d member miss
  unfold tbump
  rw [failed]
  exact ⟨rfl, rfl, rfl, rfl⟩
