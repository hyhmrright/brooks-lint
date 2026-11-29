open BatchUpdate Rpl

theorem reviewedContract :
    let d := firstMismatch
    let r := original d ["first.txt", "middle.txt", "last.txt"]
    r.mismatch = some "first.txt" ∧ r.exitCode = 0 ∧ r.writes = ["middle.txt", "last.txt"] ∧
    r.disk "first.txt" = d "first.txt" ∧ r.disk "middle.txt" = "Version 2.0.0\n" ∧
    r.disk "last.txt" = "Version 2.0.0\n" ∧ r.disk "middle.txt" ≠ d "middle.txt" := by decide
