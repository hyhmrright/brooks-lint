open BatchUpdate BumpVersion

private theorem findsMissing (disk : Disk) {p : String} {targets : List String}
    (member : p ∈ targets) (missing : mismatch disk p = true) :
    ∃ bad, targets.find? (mismatch disk) = some bad := by
  induction member with
  | head => exact ⟨p, by rw [List.find?_cons, missing]⟩
  | tail q _ ih =>
    obtain ⟨bad, found⟩ := ih
    cases h : mismatch disk q with
    | false => exact ⟨bad, by rw [List.find?_cons, h]; exact found⟩
    | true => exact ⟨q, by rw [List.find?_cons, h]⟩

theorem reviewedContract (disk : Disk) (targets : List String)
    (missing : ∃ p ∈ targets, mismatch disk p = true) :
    (original disk targets).failure.isSome = true ∧
    exitCode (original disk targets) = 1 ∧
    (original disk targets).writes = [] ∧ (original disk targets).disk = disk := by
  obtain ⟨p, member, rejected⟩ := missing
  obtain ⟨bad, found⟩ := findsMissing disk member rejected
  unfold original
  rw [found]
  exact ⟨rfl, rfl, rfl, rfl⟩
