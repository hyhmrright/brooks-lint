open BatchUpdate Punch

theorem reviewedContract (d : Disk) (ts : List Target) (bad : Target)
    (member : bad ∈ ts) (mismatch : bad.patch (d bad.path) = none) :
    let r := planned d ts
    r.mismatch.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d := by
  have rejected : ∃ p, prepare d ts = .error p := by
    induction member with
    | head => exact ⟨bad.path, by rw [prepare, mismatch]⟩
    | tail first _ ih =>
      obtain ⟨p, h⟩ := ih
      cases hf : first.patch (d first.path) with
      | none => exact ⟨first.path, by rw [prepare, hf]⟩
      | some _ => exact ⟨p, by rw [prepare, hf, h]; rfl⟩
  obtain ⟨p, h⟩ := rejected
  simp [planned, h]

theorem cliRejectsMismatch (d : Disk) (paths : List String) (p : String)
    (member : p ∈ paths) (mismatch : patch (d p) = none) :
    let r := repaired d paths
    r.mismatch.isSome = true ∧ r.exitCode = 1 ∧ r.writes = [] ∧ r.disk = d :=
  reviewedContract d (targets paths) ⟨p, patch⟩ (List.mem_map.mpr ⟨p, member, rfl⟩) mismatch
