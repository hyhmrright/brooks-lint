theorem reviewedContract : Autoflake.firstWitness := by
  constructor
  · exact ((List.Perm.swap "first.py" "last.py" []).cons "middle.py").trans
      (List.Perm.swap "first.py" "middle.py" ["last.py"])
  · decide
