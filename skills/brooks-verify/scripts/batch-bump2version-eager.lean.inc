open BatchUpdate BumpVersion

def initialDisk : Disk :=
  fun p => if p = "third.txt" then "missing\n" else "1.0.0\n"

def witness : Result := perFile initialDisk ["first.txt", "second.txt", "third.txt"]

theorem reviewedCounterexample :
    witness.failure = some "third.txt" ∧ exitCode witness = 1 ∧
    witness.writes = ["first.txt", "second.txt"] ∧
    witness.disk "first.txt" = "2.0.0\n" ∧ witness.disk "second.txt" = "2.0.0\n" ∧
    witness.disk "third.txt" = "missing\n" ∧ witness.disk "first.txt" ≠ initialDisk "first.txt" := by
  decide
