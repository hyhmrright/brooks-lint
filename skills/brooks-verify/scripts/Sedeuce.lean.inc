namespace Sedeuce
open BatchUpdate

abbrev patch := Rpl.patch

structure Outcome extends Rpl.Outcome

/-- For this no-backup invocation sedeuce removes the changed target before
    copy2 opens that same path for writing. Scratch I/O is outside this trace. -/
def Outcome.events (r : Outcome) : List (String × String) :=
  r.writes.flatMap fun p => [("os.remove", p), ("open", p)]

/-- The fixed substitution changes a file exactly when its old literal occurs.
    Upstream installs each changed result and continues past a zero-match file. -/
def original (d : Disk) (paths : List String) : Outcome :=
  ⟨Rpl.original d paths⟩

def targets (paths : List String) : List Target := paths.map (fun p => ⟨p, patch⟩)

/-- All proposed outputs are prepared against the original inputs. Rejection
    discards them before any target remove or copy; success installs in order. -/
def repaired (d : Disk) (paths : List String) : Outcome :=
  let r := staged d (targets paths)
  ⟨⟨r.failure, if r.failure.isSome then 1 else 0, r.writes, r.disk⟩⟩

def firstWitness : Prop :=
  let d := Rpl.firstMismatch
  let paths := ["first.txt", "middle.txt", "last.txt"]
  let r := original d paths
  patch (d "first.txt") = none ∧ r.mismatch = some "first.txt" ∧ r.exitCode = 0 ∧
    r.events = [("os.remove", "middle.txt"), ("open", "middle.txt"),
                ("os.remove", "last.txt"), ("open", "last.txt")] ∧
    r.writes = ["middle.txt", "last.txt"] ∧
    paths.map r.disk = ["Version 0.9.0\n", "Version 2.0.0\n", "Version 2.0.0\n"] ∧
    r.disk "middle.txt" ≠ d "middle.txt" ∧ r.disk "last.txt" ≠ d "last.txt"

end Sedeuce
