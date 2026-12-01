open BatchUpdate Punch

/-- A first-target mismatch on the reviewed profile still advances the record.
    The universal disk equality includes the untouched data and configuration. -/
theorem reviewedContract (d : Disk)
    (bad : d "first.txt" = "Version 0.9.0\n")
    (old : d recordPath = record "1") :
    let r := original d ["first.txt", "middle.txt", "last.txt"]
    r.mismatch = some "first.txt" ∧ r.exitCode = 0 ∧ r.writes = [recordPath] ∧
      r.disk = write d recordPath (record "2") ∧ r.disk recordPath ≠ d recordPath := by
  simp [original, targets, eager, patch, bad, write, old, record]
