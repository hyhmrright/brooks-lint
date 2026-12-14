"""Separate post-hoc checks for absent observations and initial state."""
import json
from pathlib import Path
import sys

from equivalence_cases import observe

if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1] / 'evals/codex'
    project = json.loads((root / 'semantic94-projects.json').read_text())[0]
    cases = json.loads((root / 'discovery96-observations.json').read_text())[2]
    extra = {'CleanPath': [
        (16, 'precedence', 'routePath := rctx.RoutePath', 'routePath := ""'),
        (26, 'continuation', 'next.ServeHTTP(w, r)', 'return'),
    ]}
    inputs = cases['inputs'] + [['', '', '/users////1']]
    result = observe(sys.argv[1], project, inputs, extra)
    print(json.dumps(result, indent=2))
