namespace Rpl
open BatchUpdate

structure Outcome where
  mismatch : Option String
  exitCode : Nat
  writes : List String
  disk : Disk

/-- The UTF-8 fixed-string profile requires one or more literal matches per
    input. Replacement consumes all non-overlapping occurrences. -/
private def replaceVersion : List Char → Option (List Char)
  | '1' :: '.' :: '0' :: '.' :: '0' :: tail =>
      some ("2.0.0".toList ++ (replaceVersion tail).getD tail)
  | c :: tail => (replaceVersion tail).map (c :: ·)
  | [] => none

def patch (text : String) : Option String :=
  (replaceVersion text.toList).map String.mk

/-- First missed target is a model observation. Upstream prints an aggregate
    match count. A miss discards its temporary output and scanning continues. -/
def original (d : Disk) : List String → Outcome
  | [] => ⟨none, 0, [], d⟩
  | p :: ps =>
    match patch (d p) with
    | none => { original d ps with mismatch := some p }
    | some text =>
      let r := original (write d p text) ps
      { r with writes := p :: r.writes }

/-- The preflight count pass sends replacement output to /dev/null. Under the
    pinned flags its zero-count condition is exactly a failed literal patch. -/
def firstMiss (d : Disk) : List String → Option String
  | [] => none
  | p :: ps => if (patch (d p)).isNone then some p else firstMiss d ps

/-- Only a successful preflight enters the original replacement loop. Scratch
    file writes and cleanup are outside the named-target write contract. -/
def repaired (d : Disk) (paths : List String) : Outcome :=
  match firstMiss d paths with
  | some p => ⟨some p, 1, [], d⟩
  | none => original d paths

def firstMismatch : Disk := fun p =>
  if p = "first.txt" then "Version 0.9.0\n" else "Version 1.0.0\n"

end Rpl
