set_option linter.unusedVariables false
def impl (x : Int) : Prop := (x > (5000 : Int))
def spec (x : Int) : Prop := (x ≥ (5000 : Int))
example : (¬ impl (5000 : Int)) ∧ spec (5000 : Int) := by
  unfold impl spec
  decide
