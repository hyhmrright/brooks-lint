namespace BumpVersion
open BatchUpdate

/-- Literal, non-overlapping replacement for the default major version bump.
    Keep a hit flag so the preflight reads only the predicate. -/
def scan : List Char → Bool × List Char
  | [] => (false, [])
  | '1' :: '.' :: '0' :: '.' :: '0' :: rest =>
    (true, "2.0.0".toList ++ (scan rest).2)
  | c :: rest =>
    let (hit, chars) := scan rest
    (hit, c :: chars)

/-- Default version search, with a single-line nonempty literal on UTF-8/LF
regular files. Both serialized and original current version are "1.0.0". -/
def mismatch (d : Disk) (p : String) : Bool :=
  !(scan (d p).toList).1

/-- ConfiguredFile.replace re-reads the target and opens it in write mode
even if its bytes would stay the same. -/
def replaceAll (d : Disk) : List String → Result
  | [] => ⟨none, [], d⟩
  | p :: ps =>
    let rest := replaceAll (write d p (String.mk (scan (d p).toList).2)) ps
    ⟨rest.failure, p :: rest.writes, rest.disk⟩

def original (d : Disk) (ps : List String) : Result :=
  match ps.find? (mismatch d) with
  | some bad => ⟨some bad, [], d⟩
  | none => replaceAll d ps

def perFile (d : Disk) : List String → Result
  | [] => ⟨none, [], d⟩
  | p :: ps =>
    if mismatch d p then ⟨some p, [], d⟩
    else
      let applied := replaceAll d [p]
      let rest := perFile applied.disk ps
      ⟨rest.failure, applied.writes ++ rest.writes, rest.disk⟩

/-- An uncaught VersionNotFoundException at the CPython module entry exits 1. -/
def exitCode (r : Result) : Nat := if r.failure.isSome then 1 else 0

end BumpVersion
