"""Command line entry point for the alias replay panel."""
import json
import sys

from alias_runner import execute

if __name__ == '__main__':
    print(json.dumps(execute(json.load(sys.stdin))))
