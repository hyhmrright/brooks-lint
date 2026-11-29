open BatchUpdate Rpl

theorem reviewedContract (d : Disk) (paths : List String) (p : String)
    (member : p ∈ paths) (mismatch : patch (d p) = none) :
    let r := repaired d paths
    r.mismatch.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d := by
  have rejected : ∃ bad, firstMiss d paths = some bad := by
    induction member with
    | head => exact ⟨p, by simp [firstMiss, mismatch]⟩
    | tail first _ ih =>
      obtain ⟨bad, hb⟩ := ih
      cases h : patch (d first) with
      | none => exact ⟨first, by simp [firstMiss, h]⟩
      | some text => exact ⟨bad, by simp [firstMiss, h, hb]⟩
  obtain ⟨bad, hb⟩ := rejected
  simp [repaired, hb]

theorem cliRejectsMismatch (d : Disk) (paths : List String) (p : String)
    (member : p ∈ paths) (mismatch : patch (d p) = none) :
    let r := repaired d paths
    r.mismatch.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
  reviewedContract d paths p member mismatch
