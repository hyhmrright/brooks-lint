"""Verify local Codex maintenance entry points without starting an agent."""
from pathlib import Path
import tomllib
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Maintenance(unittest.TestCase):
    def test_local_routing(self):
        catalog = ROOT / ".agents/skills"
        harness = (catalog / "brooks-harness/SKILL.md").read_text()
        self.assertIn("Do NOT trigger for:", harness.split("---", 2)[1])
        self.assertIn("npm run check", harness)
        for role in ("consistency-qa", "trigger-boundary-auditor"):
            self.assertIn(role, harness)
            config = tomllib.loads((ROOT / f".codex/agents/{role}.toml").read_text())
            self.assertEqual(config["name"], role)
            self.assertTrue(config["developer_instructions"].strip())

    def test_release_dependencies(self):
        section = (ROOT / "AGENTS.md").read_text().split("## Release Process", 1)[1]
        steps = ["npm run changelog:audit", "npm version", "npm run bump",
                 "npm run changelog:audit", "npm run check", "github:metadata -- --apply",
                 "github:metadata -- --check", "npm run release:ci"]
        for step in steps:
            self.assertIn(step, section)
            section = section.split(step, 1)[1]


if __name__ == "__main__":
    unittest.main()
