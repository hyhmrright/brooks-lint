namespace VersionCLIs
open BatchUpdate

/-- Materializing iter_rewritten finishes every ordered read, match and
    replacement in memory before opening the first write handle. -/
def bumpverStage (d : Disk) (targets : List Target) : Result :=
  staged d targets

/-- Projection of the recorded CLI profile onto concrete target operations.
    The universal rejection theorem below also permits other pure matchers. -/
def bumpverStaged (d : Disk) (ps : List String) : Result :=
  let data := ps.map (fun p => (⟨p, bumpverPatch⟩ : Target))
  let config : Target := ⟨"bumpver.toml", fun text =>
    if text = bumpConfig ps "1.0.0" then some (bumpConfig ps "2.0.0") else none⟩
  bumpverStage d (data ++ [config])

private theorem rejectedDuringPreparation (d : Disk) {bad : Target} {targets : List Target}
    (member : bad ∈ targets) (mismatch : bad.patch (d bad.path) = none) :
    ∃ path, prepare d targets = .error path := by
  induction member with
  | head => exact ⟨bad.path, by rw [prepare, mismatch]⟩
  | tail first _ ih =>
    obtain ⟨path, rejected⟩ := ih
    cases h : first.patch (d first.path) with
    | none => exact ⟨first.path, by rw [prepare, h]⟩
    | some _ => exact ⟨path, by rw [prepare, h, rejected]; rfl⟩

end VersionCLIs

open BatchUpdate VersionCLIs

theorem reviewedContract (d : Disk) (targets : List Target) (bad : Target)
    (member : bad ∈ targets) (mismatch : bad.patch (d bad.path) = none) :
    let r := bumpverStage d targets
    r.failure.isSome = true ∧ exitCode r = 1 ∧ r.writes = [] ∧ r.disk = d := by
  obtain ⟨path, rejected⟩ := rejectedDuringPreparation d member mismatch
  dsimp only [bumpverStage, staged]
  rw [rejected]
  exact ⟨rfl, rfl, rfl, rfl⟩
