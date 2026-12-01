"""Regression checks for the supported batch-update source-to-model bridge."""
import hashlib
import json
import os
import platform
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
CHECKER = ROOT / "skills/brooks-verify/scripts/verify_batch.py"
PROBE = ROOT / "docs/research/logic-lens-001"
FIXED = (PROBE / "upstream/fixed.py").read_text()
BUGGY = (PROBE / "upstream/buggy.py").read_text()
CONTRACT = json.loads((PROBE / "contract.json").read_text())
LEAN = shutil.which("lean")


class BatchUpdateTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.work = Path(work.name)

    def run_checker(self, source, contract=CONTRACT, path=None):
        module = self.work / "subject.py"
        module.write_text(source, encoding="utf-8")
        spec = self.work / "contract.json"
        spec.write_text(json.dumps(contract), encoding="utf-8")
        env = os.environ.copy()
        if path is not None:
            env["PATH"] = path
        proc = subprocess.run([sys.executable, "-I", CHECKER, module, spec], cwd=self.work,
                              capture_output=True, text=True, env=env, timeout=30)
        return proc.returncode, json.loads(proc.stdout)

    def assert_unverified(self, source, contract=CONTRACT, path=None):
        code, report = self.run_checker(source, contract, path)
        self.assertEqual(code, 2, report)
        self.assertEqual(report["status"], "unverified")
        self.assertTrue(report["reason"])
        self.assertNotIn("lean_certificate", report)
        return report

    def test_contract_must_name_exact_failure_and_guarantee(self):
        for update in [{"failure": "any_exception"}, {"function": "compute_patch"},
                       {"target_contents": "unspecified"}, {"required_writes": "at_most_one"},
                       {"reference": ""}, {"kind": "stable-dedupe-v1"},
                       {"lean_certificate": "example : True := trivial"}]:
            with self.subTest(update=update):
                self.assert_unverified(FIXED, {**CONTRACT, **update})

    def test_rejects_changed_control_flow_and_inventory(self):
        mutations = [
            ("    return path, new_text", "    path.write_text(new_text)\n    return path, new_text"),
            ("if count != 1:", "if count > 1:"),
            ('sys.exit(f"ERROR: no {what}', 'print(f"ERROR: no {what}'),
            ("    patches.append(", "    patches[0][0].write_text(patches[0][1])\n    patches.append("),
            ("        path.write_text(new_text)", "        path.write_text('changed')"),
            ("    # Phase 2:", "    patches = []\n    # Phase 2:"),
            ('    "gemini-extension.json",', '    "package.json",'),
            ('    "gemini-extension.json",', '    "../outside.json",'),
        ]
        for old, new in mutations:
            with self.subTest(old=old, new=new):
                self.assertIn(old, FIXED)
                self.assert_unverified(FIXED.replace(old, new))

    def test_expanded_shapes_reject_unmodeled_effects_and_unreachable_witnesses(self):
        fixtures = runpy.run_path(str(PROBE.parent / "001-independent/variants.py"))
        samples = dict(fixtures["source_variants"]())
        cases = [
            ("staged-explicit-loop", "        patches.append(patch)",
             "        patch[0].write_text(patch[1])\n        patches.append(patch)"),
            ("staged-explicit-loop", "    return path, new_text",
             "    path.write_text(new_text)\n    return path, new_text"),
            ("early-metadata-flush", '"package.json",\n    ".claude-plugin/plugin.json",',
             '".claude-plugin/plugin.json",\n    "package.json",'),
            ("early-metadata-flush", '    "gemini-extension.json",\n', ""),
            ("lazy-commit", '    ".claude-plugin/plugin.json",', '    "other.json",'),
            # Materialization forces the last match before the consumer can write.
            ("lazy-commit", "in chain(metadata, badge()):", "in list(chain(metadata, badge())):"),
        ]
        for sample, old, new in cases:
            with self.subTest(sample=sample, old=old):
                source = samples[sample]
                self.assertEqual(source.count(old), 1)
                self.assert_unverified(source.replace(old, new))

    def test_top_level_effect_is_rejected_without_evaluation(self):
        marker = self.work / "should-not-exist"
        changed = FIXED.replace("JSON_FILES = [", f"Path({str(marker)!r}).touch()\nJSON_FILES = [")
        self.assert_unverified(changed)
        self.assertFalse(marker.exists())

    def test_rejects_unreachable_concrete_witness(self):
        self.assert_unverified(BUGGY.replace('"package.json",', '"different.json",'))

    def test_missing_lean_cannot_issue_proof_or_counterexample(self):
        for source in (FIXED, BUGGY):
            with self.subTest(fixed=source == FIXED):
                report = self.assert_unverified(source, path=str(self.work))
                self.assertIn("Lean", report["reason"])

    def test_version_cli_admission_binds_artifacts_and_config_obligation(self):
        distributions = PROBE.parent / "001-blind-cli/distributions"
        spec = self.work / "contract.json"
        contract = json.loads((PROBE.parent / "001-version-clis/contract.json").read_bytes())
        spec.write_text(json.dumps(contract))
        shutil.copytree(distributions, self.work / "dist")
        releases = self.work / "dist"

        def reject(wheel, reason):
            run = subprocess.run([sys.executable, "-I", CHECKER, wheel, spec],
                                 capture_output=True, text=True, env={**os.environ, "PATH": ""}, timeout=10)
            result = json.loads(run.stdout)
            self.assertEqual((run.returncode, result["status"]), (2, "unverified"))
            self.assertIn(reason, result["reason"])
            self.assertNotIn("lean_certificate", result)

        for tool, dependency in [("tbump", "tomlkit"), ("bumpver", "click")]:
            wheel = next(releases.glob(tool + "-*.whl"))
            helper = next(releases.glob(dependency + "-*.whl"))
            for archive in (wheel, helper):
                with self.subTest(archive=archive.name):
                    original = archive.read_bytes()
                    archive.write_bytes(original[:-1] + bytes([original[-1] ^ 1]))
                    reject(wheel, "Unsupported release archive: " + archive.name)
                    archive.write_bytes(original)
            helper.unlink()
            reject(wheel, "Missing or non-regular release archive: " + helper.name)
            helper.symlink_to(distributions / helper.name)
            reject(wheel, "Missing or non-regular release archive: " + helper.name)
        spec.write_text(json.dumps({**contract, "config_included": 1}))
        reject(wheel, "contract")

    def archive_refusal(self, wheel, spec):
        run = subprocess.run([sys.executable, "-I", CHECKER, wheel, spec],
                             capture_output=True, text=True, env={**os.environ, "PATH": ""}, timeout=10)
        report = json.loads(run.stdout)
        self.assertEqual((run.returncode, report["status"]), (2, "unverified"))
        self.assertNotIn("lean_certificate", report)
        return report["reason"]

    def test_local_repairs_require_exact_source_and_dependency_bytes(self):
        cases = [("001-bumpver-staged", "001-version-clis", ("click", "colorama", "lexid", "toml-")),
                 ("001-pyupgrade", "001-pyupgrade", ("tokenize_rt",))]
        for folder, contract, dependencies in cases:
            with self.subTest(folder=folder):
                builder = runpy.run_path(str(PROBE.parent / folder / "build.py"))
                original = builder["ORIGINAL"]
                wheel = self.work / original.name
                builder["build"](wheel)
                for prefix in dependencies:
                    archive, = original.parent.glob(prefix + "*.whl")
                    shutil.copyfile(archive, self.work / archive.name)
                spec = PROBE.parent / contract / "contract.json"
                # Only the kernel is missing once all artifacts are authenticated.
                self.assertIn("Lean", self.archive_refusal(wheel, spec))
                dependency, = self.work.glob(dependencies[0] + "*.whl")
                for artifact in (wheel, dependency):
                    raw = artifact.read_bytes()
                    artifact.write_bytes(raw[:-1] + bytes([raw[-1] ^ 1]))
                    self.assertEqual(self.archive_refusal(wheel, spec), "Unsupported release archive: " + artifact.name)
                    artifact.write_bytes(raw)

    def test_punch_requires_reviewed_sdist_and_native_dependencies(self):
        self.check_native_archives("001-punch", "Punch", ("six-*.whl", "jinja2-*.whl"), "markupsafe")

    def test_sedeuce_binds_both_wheels_to_the_configured_version_contract(self):
        builder = runpy.run_path(str(PROBE.parent / "001-sedeuce/build.py"))
        original = builder["ORIGINAL"]
        wheel = self.work / original.name
        spec = PROBE.parent / "001-version-clis/contract.json"
        for repair in (False, True):
            if repair:
                builder["build"](wheel)
            else:
                shutil.copyfile(original, wheel)
            self.assertIn("Expected the reviewed isort",
                          self.archive_refusal(wheel, PROBE.parent / "001-isort/contract.json"))
            self.assertIn("Lean", self.archive_refusal(wheel, spec))
            raw = wheel.read_bytes()
            wheel.write_bytes(raw[:-1] + bytes([raw[-1] ^ 1]))
            self.assertEqual(self.archive_refusal(wheel, spec), "Unsupported release archive: " + wheel.name)
            wheel.unlink()

    def test_rpl_requires_reviewed_wheel_and_native_dependencies(self):
        self.check_native_archives("001-rpl", "rpl", ("chainstream-*.whl", "chardet-*.whl"), "regex")

    def check_native_archives(self, folder, label, dependencies_globs, native_dist):
        builder = runpy.run_path(str(PROBE.parent / folder / "build.py"))
        original = builder["ORIGINAL"]
        source = self.work / original.name
        spec = PROBE.parent / "001-version-clis/contract.json"
        shutil.copyfile(original, source)
        native = {("Darwin", "arm64"): "macosx", ("Linux", "x86_64"): "manylinux"}
        tag = native.get((platform.system(), platform.machine()))
        if tag is None:
            self.assertIn(f"No pinned {label} dependency set", self.archive_refusal(source, spec))
            return
        dependencies = []
        for pattern in (*dependencies_globs, f"{native_dist}-*{tag}*.whl"):
            archive, = original.parent.glob(pattern)
            dependencies.append(Path(shutil.copyfile(archive, self.work / archive.name)))
        for repair in (False, True):
            if repair:
                source.unlink()
                builder["build"](source)
            self.assertIn("Lean", self.archive_refusal(source, spec))
            for artifact in [source, *dependencies]:
                with self.subTest(repair=repair, name=artifact.name):
                    raw = artifact.read_bytes()
                    artifact.write_bytes(raw[:-1] + bytes([raw[-1] ^ 1]))
                    self.assertEqual(self.archive_refusal(source, spec), "Unsupported release archive: " + artifact.name)
                    artifact.write_bytes(raw)
        dependencies[-1].unlink()
        self.assertIn("Missing or non-regular", self.archive_refusal(source, spec))

    def test_autoflake_binds_profile_and_pyflakes_for_both_wheels(self):
        self.check_missing_input_wheels("001-autoflake", "pyflakes")

    def test_reorder_python_imports_binds_profile_and_classify_imports_for_both_wheels(self):
        self.check_missing_input_wheels("001-reorder-python-imports", "classify_imports")

    def test_ssort_binds_profile_and_pathspec_for_both_wheels(self):
        self.check_missing_input_wheels("001-ssort", "pathspec")

    def check_missing_input_wheels(self, probe, dependency_name):
        folder = PROBE.parent / probe
        builder = runpy.run_path(str(folder / "build.py"))
        original = builder["ORIGINAL"]
        spec = folder / "contract.json"
        wheel = self.work / original.name
        runtime, = original.parent.glob(dependency_name + "-*.whl")
        dependency = self.work / runtime.name
        for repair in (False, True):
            if repair:
                builder["build"](wheel)
            else:
                shutil.copyfile(original, wheel)
            self.assertIn("Expected the reviewed isort",
                          self.archive_refusal(wheel, PROBE.parent / "001-isort/contract.json"))
            self.assertIn("Missing or non-regular", self.archive_refusal(wheel, spec))
            shutil.copyfile(runtime, dependency)
            self.assertIn("Lean", self.archive_refusal(wheel, spec))
            for artifact in (wheel, dependency):
                raw = artifact.read_bytes()
                artifact.write_bytes(raw[:-1] + bytes([raw[-1] ^ 1]))
                self.assertEqual(self.archive_refusal(wheel, spec), "Unsupported release archive: " + artifact.name)
                artifact.write_bytes(raw)
            wheel.unlink()
            dependency.unlink()

    def test_isort_binds_original_and_repair_to_their_cli_profile(self):
        folder = PROBE.parent / "001-isort"
        builder = runpy.run_path(str(folder / "build.py"))
        original = builder["ORIGINAL"]
        wheel = self.work / original.name
        spec = folder / "contract.json"
        other = PROBE.parent / "001-pyupgrade/contract.json"
        pyupgrade, = (PROBE.parent / "001-blind-cli/distributions").glob("pyupgrade-*.whl")
        self.assertIn("Expected the reviewed isort", self.archive_refusal(pyupgrade, spec))
        for repair in (False, True):
            if repair:
                builder["build"](wheel)
            else:
                shutil.copyfile(original, wheel)
            self.assertIn("Lean", self.archive_refusal(wheel, spec))
            self.assertIn("Expected the reviewed pyupgrade", self.archive_refusal(wheel, other))
            raw = wheel.read_bytes()
            wheel.write_bytes(raw[:-1] + bytes([raw[-1] ^ 1]))
            self.assertEqual(self.archive_refusal(wheel, spec), "Unsupported release archive: " + wheel.name)
            wheel.unlink()

    def test_missing_input_and_pattern_mismatch_obligations_are_distinct(self):
        distributions = PROBE.parent / "001-blind-cli/distributions"
        pyupgrade, = distributions.glob("pyupgrade-*.whl")
        bumpver, = distributions.glob("bumpver-*.whl")
        absent = PROBE.parent / "001-pyupgrade/contract.json"
        mismatch = PROBE.parent / "001-version-clis/contract.json"
        self.assertIn("Lean", self.archive_refusal(pyupgrade, absent))
        self.assertIn("Expected the reviewed tbump or bumpver", self.archive_refusal(pyupgrade, mismatch))
        self.assertIn("Expected the reviewed pyupgrade", self.archive_refusal(bumpver, absent))
        spec = self.work / "contract.json"
        for field, forged in [("required_exit", True), ("failure", "parse_error"), ("profile", "pyupgrade -")]:
            spec.write_text(json.dumps({**json.loads(absent.read_bytes()), field: forged}))
            self.assertIn("contract", self.archive_refusal(pyupgrade, spec))

    def test_bumpversion_package_and_contract_are_bound_before_certification(self):
        release = PROBE.parent / "001-independent/upstream/bumpversion"
        package = self.work / "bumpversion"
        shutil.copytree(release, package)
        contract = json.loads((PROBE.parent / "001-bump2version/contract.json").read_bytes())
        spec = self.work / "contract.json"

        def reject(reason):
            # Absence of Lean cannot mask a checker that admitted the wrong source.
            result = subprocess.run([sys.executable, "-I", CHECKER, package / "cli.py", spec],
                                    capture_output=True, text=True, cwd=self.work,
                                    env={**os.environ, "PATH": ""}, timeout=10)
            report = json.loads(result.stdout)
            self.assertEqual((result.returncode, report["status"]), (2, "unverified"))
            self.assertIn(reason, report["reason"])
            self.assertNotIn("lean_certificate", report)

        spec.write_text(json.dumps({**contract, "required_exit": True}))
        reject("contract")
        spec.write_text(json.dumps(contract))
        for name in ["cli.py", "__main__.py", "utils.py", "exceptions.py", "version_part.py"]:
            with self.subTest(module=name):
                path = package / name
                path.write_bytes(path.read_bytes() + b"# changed")
                reject("Unsupported bumpversion module: " + name)
                shutil.copyfile(release / name, path)
        (package / "cli").mkdir()
        reject("Unexpected bumpversion package entry: cli")
        (package / "cli").rmdir()
        (package / "functions.py").unlink()
        reject("Missing or non-regular bumpversion module: functions.py")
        (package / "functions.py").symlink_to(release / "functions.py")
        reject("Missing or non-regular bumpversion module: functions.py")

    @unittest.skipUnless(LEAN, "Lean 4 unavailable; batch kernel checks skipped")
    def test_both_pinned_sources(self):
        for text, exit_code, status, model in [(BUGGY, 1, "counterexample", "eager"),
                                               (FIXED, 0, "verified", "staged")]:
            with self.subTest(model=model):
                code, report = self.run_checker(text)
                self.assertEqual((code, report["status"], report["model"]), (exit_code, status, model))
                self.assertEqual(report["source_sha256"], hashlib.sha256(text.encode()).hexdigest())
                self.assertEqual(report["contract"], CONTRACT)
                self.assertTrue(report["lean_certificate"])
                if model == "eager":
                    self.assertEqual(report["writes"], ["package.json"])
                    self.assertEqual(report["failed_target"], ".claude-plugin/plugin.json")
                    self.assertEqual(report["failed_target_contents"], "{}\n")
                    self.assertEqual(json.loads(report["before"]), {"version": "1.0.0"})
                    self.assertEqual(json.loads(report["after"]), {"version": "2.0.0"})

    @unittest.skipUnless(LEAN, "Lean 4 unavailable; batch kernel checks skipped")
    def test_structural_admission_uses_effects_instead_of_helper_name(self):
        changed = FIXED.replace("compute_patch", "replace_once").replace(
            "    patches = [", "    # Reviewed metadata inputs.\n    patches  =  [")
        code, report = self.run_checker(changed)
        self.assertEqual((code, report["status"], report["model"]), (0, "verified", "staged"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
