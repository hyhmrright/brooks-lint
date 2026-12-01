namespace PyUpgrade

/-- A missing path is distinct from an existing file containing an empty string. -/
abbrev Disk := String → Option String

structure Result where
  failure : Option String
  writes : List String
  disk : Disk

def oldText := "value = set([1, 2])\n"
def newText := "value = {1, 2}\n"

/-- Projection of the real rewrite on the recorded source line and its normal form. -/
def fixtureRewrite (text : String) := if text = oldText then newText else text

/-- The upstream CLI calls _fix_file for each named input. Its write open is
    conditional on changed contents; a failed read propagates out of main. -/
def visit (rewrite : String → String) (d : Disk) : List String → Result
  | [] => ⟨none, [], d⟩
  | p :: ps =>
    match d p with
    | none => ⟨some p, [], d⟩
    | some old =>
      let updated := rewrite old
      if updated = old then visit rewrite d ps
      else
        let rest := visit rewrite (fun k => if k = p then some updated else d k) ps
        ⟨rest.failure, p :: rest.writes, rest.disk⟩

def original := visit fixtureRewrite

/-- A successful stat on each stable filesystem path precedes the rewrite pass. -/
def preflightWith (rewrite : String → String) (d : Disk) (ps : List String) : Result :=
  match ps.find? (fun p => (d p).isNone) with
  | some bad => ⟨some bad, [], d⟩
  | none => visit rewrite d ps

def preflight := preflightWith fixtureRewrite

def exitCode (r : Result) : Nat := if r.failure.isSome then 1 else 0

def paths := ["first.py", "middle.py", "last.py"]

def initial (bad : String) : Disk :=
  fun p => if p = bad then none else if paths.contains p then some oldText else none

def witness (bad : String) (written : List String) : Prop :=
  let d := initial bad
  let r := original d paths
  r.failure = some bad ∧ exitCode r = 1 ∧ r.writes = written ∧
    paths.map r.disk = paths.map (fun p => if written.contains p then some newText else d p) ∧
    r.disk "first.py" ≠ d "first.py" ∧ r.disk bad = none

end PyUpgrade
