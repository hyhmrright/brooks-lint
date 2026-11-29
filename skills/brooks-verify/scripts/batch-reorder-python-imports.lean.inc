open ReorderImports

theorem reviewedCounterexamples :
    witness "middle.py" ["first.py"] ∧ witness "last.py" ["first.py", "middle.py"] := by
  constructor <;> unfold witness <;> decide
