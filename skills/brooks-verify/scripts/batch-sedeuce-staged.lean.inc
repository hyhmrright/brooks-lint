open BatchUpdate Sedeuce

theorem reviewedSedeuceContract (d : Disk) (paths : List String) (p : String)
    (member : p ∈ paths) (mismatch : Sedeuce.patch (d p) = none) :
    let r := Sedeuce.repaired d paths
    r.mismatch.isSome = true ∧ r.exitCode = 1 ∧ r.events = [] ∧ r.writes = [] ∧ r.disk = d := by
  have rejected : ∃ bad, prepare d (targets paths) = .error bad := by
    induction member with
    | head => exact ⟨p, by simp [targets, prepare, mismatch]⟩
    | tail first _ ih =>
      obtain ⟨bad, hb⟩ := ih
      cases h : Sedeuce.patch (d first) with
      | none => exact ⟨first, by simp [targets, prepare, h]⟩
      | some text =>
        exact ⟨bad, by simpa [targets, prepare, h, Except.map] using
                         congrArg (Except.map ((first, text) :: ·)) hb⟩
  obtain ⟨bad, hb⟩ := rejected
  simp [Sedeuce.repaired, staged, hb, Outcome.events]
