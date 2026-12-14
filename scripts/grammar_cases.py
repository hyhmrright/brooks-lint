"""Post-hoc challenges on the previous panel, separate from primary edits."""
import json
from pathlib import Path
import sys

from equivalence_cases import observe

EXTRA = {
    'CleanPath': [
        (17, 'precedence', 'routePath == ""', 'routePath == "" || routePath == "/"'),
        (17, 'precedence', 'routePath == ""', 'routePath != "sentinel"'),
        (17, 'precedence', 'routePath == ""', """routePath == "" || routePath[0] == '/'"""),
        (18, 'raw', 'r.URL.RawPath != ""', 'r.URL.RawPath == "/"'),
        (18, 'raw', 'r.URL.RawPath != ""', 'r.URL.RawPath != "" && len(r.URL.RawPath) > 4'),
        (21, 'escaping', 'r.URL.Path', 'r.URL.EscapedPath()'),
        (23, 'clean', 'path.Clean(routePath)', 'path.Clean(path.Dir(routePath)) + "/" + path.Base(routePath)'),
    ],
    'simple_html_strip': [
        (487, 'comments', '.*?', '[^>]*?'),
        (487, 'tags', '[^>]*', '[^>]{2,}'),
        (487, 'tags', '[^>]*', r'[^>\n]*'),
        (487, 'text', '[^<]+', '[^<]{2,}'),
        (488, 'whitespace', 'finditer(s)', 'finditer(s.strip())'),
        (488, 'bare text', 'html_stripper.finditer(s)', "(html_stripper.finditer(s) if '<' in s else ())"),
    ],
    'remap': [
        (38, 'positive origin', 'n - inMin', 'n - Math.min(inMin, 0)'),
        (38, 'positive origin', 'inMax - inMin', 'inMax - Math.min(inMin, 0)'),
        (38, 'positive origin', 'n - inMin', 'n + Math.abs(inMin)'),
        (38, 'positive origin', 'inMax - inMin', 'inMax + Math.abs(inMin)'),
        (38, 'negative input', 'n - inMin', 'Math.max(n, 0) - inMin'),
        (38, 'negative input', 'n - inMin', 'Math.abs(n) - inMin'),
        (38, 'negative ceiling', 'inMax - inMin', 'Math.abs(inMax) - inMin'),
        (39, 'orientation', 'outMin, outMax', 'Math.min(outMin, outMax), outMax'),
        (39, 'zero ceiling', 'outMax', 'outMax || 1'),
    ],
}

if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1] / 'evals/codex'
    projects = json.loads((root / 'semantic94-projects.json').read_text())
    matrices = json.loads((root / 'semantic94-observations.json').read_text())
    print(json.dumps([observe(sys.argv[1], p, m['inputs'], EXTRA)
                      for p, m in zip(projects, matrices, strict=True)], indent=2))
