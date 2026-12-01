set_option linter.unusedVariables false
def impl (x : Int) : Prop := (x ≥ (5000 : Int))
def spec (x : Int) : Prop := (x ≥ (5000 : Int))
example (x : Int) : impl x ↔ spec x := by
  simp [impl, spec] <;> omega
