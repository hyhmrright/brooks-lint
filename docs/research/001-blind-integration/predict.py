"""Reuse the sealed fourth-study predictor with the new sample definitions."""
from pathlib import Path
import json
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from samples import HERE, packages
import runpy

predict = runpy.run_path(str(HERE.parent / '001-blind-next/predict.py'))['predict']
if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        packages(work / 'site')
        print(json.dumps(predict(work, work / 'site'), indent=2))
