
namespace PatchNgStaged

/-- An ordinary existing target. The two pure functions abstract strict source
    hunk validation and rendering of that target's prepared hunks. -/
structure Target where
  path : String
  «matches» : String → Bool
  render : String → String

structure Result where
  exitCode : Nat
  mutations : List (String × String)
  disk : BatchUpdate.Disk

/-- Preflight inspects the original files and accumulates failed checks. -/
def failures (d : BatchUpdate.Disk) : List Target → Nat
  | [] => 0
  | t :: ts => if t.matches (d t.path) then failures d ts else (failures d ts).succ

/-- The commit records the two mutations of each target name. Backup cleanup
    does not mutate the target name. Ordinary targets are distinct and stable. -/
def commit (d : BatchUpdate.Disk) : List Target → Result
  | [] => ⟨0, [], d⟩
  | t :: ts =>
    let rest := commit (BatchUpdate.write d t.path (t.render (d t.path))) ts
    ⟨rest.exitCode, ("os.rename", t.path) :: ("open", t.path) :: rest.mutations, rest.disk⟩

def run (d : BatchUpdate.Disk) (ts : List Target) : Result :=
  if failures d ts = 0 then commit d ts else ⟨255, [], d⟩

private theorem passesEach (d : BatchUpdate.Disk) (ts : List Target)
    (ok : failures d ts = 0) (t : Target) (member : t ∈ ts) :
    t.matches (d t.path) = true := by
  induction ts with
  | nil => cases member
  | cons x xs ih =>
    unfold failures at ok
    cases h : x.matches (d x.path) with
    | false => rw [h] at ok; cases ok
    | true =>
      rw [h] at ok
      cases member with
      | head => exact h
      | tail _ m => exact ih ok m

theorem rejectMismatch (d : BatchUpdate.Disk) (ts : List Target) (bad : Target)
    (member : bad ∈ ts) (mismatch : bad.matches (d bad.path) = false) :
    let r := run d ts
    r.exitCode = 255 ∧ r.mutations = [] ∧ r.disk = d := by
  have rejects : failures d ts ≠ 0 := by
    intro ok
    have passed := passesEach d ts ok bad member
    rw [mismatch] at passed
    contradiction
  unfold run
  rw [if_neg rejects]
  exact ⟨rfl, rfl, rfl⟩

end PatchNgStaged

theorem reviewedContract (d : BatchUpdate.Disk) (ts : List PatchNgStaged.Target)
    (bad : PatchNgStaged.Target) (member : bad ∈ ts)
    (mismatch : bad.matches (d bad.path) = false) :
    let r := PatchNgStaged.run d ts
    r.exitCode = 255 ∧ r.mutations = [] ∧ r.disk = d :=
  PatchNgStaged.rejectMismatch d ts bad member mismatch
