open VersionCLIs

set_option maxRecDepth 8192 in
theorem reviewedCounterexamples :
    witness "middle.txt" ["first.txt"] ∧ witness "last.txt" ["first.txt", "middle.txt"] := by
  exact ⟨by unfold witness; decide, by unfold witness; decide⟩
