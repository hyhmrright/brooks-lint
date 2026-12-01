namespace ReorderImports

abbrev Disk := PyUpgrade.Disk

def oldText := "import sys\nimport os\n"
def newText := "import os\nimport sys\n"

-- Concrete rewrite on the recorded UTF-8 fixture. The rejection theorem
-- uses the generic preflight proof and does not inspect the rewrite.
def fixtureRewrite (text : String) := if text = oldText then newText else text

-- main processes argv in order. _fix_file reads each input before rewriting
-- changed bytes; an absent input raises FileNotFoundError and stops the loop.
def original := PyUpgrade.visit fixtureRewrite
def repaired := PyUpgrade.preflightWith fixtureRewrite
def paths := ["first.py", "middle.py", "last.py"]

def initial (missing : String) : Disk := fun p =>
  if p = missing then none else if paths.contains p then some oldText else none

def witness (bad : String) (written : List String) : Prop :=
  let d := initial bad
  let r := original d paths
  r.failure = some bad ∧ PyUpgrade.exitCode r = 1 ∧ r.writes = written ∧
    paths.map r.disk = paths.map (fun p => if written.contains p then some newText else d p) ∧
    r.disk "first.py" ≠ d "first.py" ∧ r.disk bad = none

end ReorderImports
