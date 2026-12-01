"""Bind a supported file-update workflow to its Lean validation/write model."""
import ast
import hashlib
import json
import platform
from pathlib import Path
import sys
from subprocess import TimeoutExpired

# With -I, Python omits the script directory. Import only from this installed skill.
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from lean_review import certify, read_small, statements


HEADER = """import re
import subprocess
import sys
from pathlib import Path
REPO = Path(__file__).resolve().parent.parent
"""
HELPER = """text = path.read_text()
new_text, count = re.subn(pattern, replacement, text, count=1)
if count != 1:
    sys.exit(f"ERROR: no {what} found in {path.relative_to(REPO)}")
"""
ARGUMENTS = r'''if len(sys.argv) != 2:
    sys.exit("Usage: python3 scripts/bump-version.py <new-version>   (e.g. 0.7.0)")
version = sys.argv[1].lstrip("v")
if not re.fullmatch(r"\d+\.\d+\.\d+", version):
    sys.exit(f"ERROR: '{version}' is not a X.Y.Z version")'''
JSON_PATCH = r'''HELPER(REPO / rel, r'("version"\s*:\s*")[^"]*(")', rf"\g<1>{version}\g<2>", '"version" field')'''
README_PATCH = r'''HELPER(REPO / "README.md", r"(version-)[^-]*(-blue)", rf"\g<1>{version}\g<2>", "version-X-blue badge")'''
POST_COMMIT = '''print(f"Bumped version to {version} across {len(JSON_FILES)} metadata files + README badge.")
print("Running validate-repo.sh ...", flush=True)
sys.exit(subprocess.run(["bash", "scripts/validate-repo.sh"], cwd=REPO).returncode)'''
ENTRY = '''if __name__ == "__main__":
    main()'''

# The early-flush certificate gives an exact trace and byte changes for this inventory.
METADATA_WITNESS = ["package.json", ".claude-plugin/plugin.json", ".claude-plugin/marketplace.json",
                    ".codex-plugin/plugin.json", "gemini-extension.json"]
DRAIN = "for path, new_text in patches:\n    path.write_text(new_text)"

CONTRACT = {"kind": "validate-before-write-v1", "function": "main",
            "failure": "target_pattern_mismatch", "required_writes": "none",
            "target_contents": "unchanged"}


def same(nodes, code):
    return ast.dump(ast.Module(body=nodes, type_ignores=[])) == ast.dump(ast.parse(code))


def function_shape(fn, signature):
    if not isinstance(fn, ast.FunctionDef):
        return False
    skeleton = ast.FunctionDef(**{key: getattr(fn, key) for key in fn._fields})
    skeleton.body = [ast.Pass()]
    return same([skeleton], signature + "\n    pass")


def update_model(main, helper, writes_in_helper, lazy_import):
    """Match the entire main body, including exactly when each patch is evaluated."""
    json_call = JSON_PATCH.replace("HELPER", helper)
    badge_call = README_PATCH.replace("HELPER", helper)
    badge = f"patches.append({badge_call})"
    if lazy_import and not writes_in_helper:
        # Pulling one value from chain computes one pure patch. The consumer
        # writes that value before requesting the next one: eager disk semantics.
        lazy = (f"metadata = ({json_call} for rel in JSON_FILES)\n"
                f"def badge():\n    yield {badge_call}\n"
                "for path, new_text in chain(metadata, badge()):\n    path.write_text(new_text)")
        candidates = [("lazy", lazy)]
    elif writes_in_helper and not lazy_import:
        candidates = [("eager", f"for rel in JSON_FILES:\n    {json_call}\n{badge_call}")]
    elif not writes_in_helper:
        collect = f"patches = []\nfor rel in JSON_FILES:\n    patch = {json_call}\n    patches.append(patch)"
        comprehension = f"patches = [{json_call} for rel in JSON_FILES]"
        candidates = [("staged", "\n".join([comprehension, badge, DRAIN])),
                      ("staged", "\n".join([collect, badge, DRAIN])),
                      ("early-flush", "\n".join([collect, DRAIN, "patches = []", badge, DRAIN]))]
    else:
        candidates = []
    for model, updates in candidates:
        if same(statements(main.body), "\n".join((ARGUMENTS, updates, POST_COMMIT))):
            return model
    raise ValueError("Unsupported call order, validation phase or write phase")


def source_model(tree):
    nodes = statements(tree.body)
    lazy_import = same(nodes[:1], "from itertools import chain")
    if lazy_import:
        nodes = nodes[1:]
    header_len = len(ast.parse(HEADER).body)
    if len(nodes) != header_len + 4 or not same(nodes[:header_len], HEADER):
        raise ValueError("Unsupported module initialization or imports")
    inventory, helper, main, entry = nodes[header_len:]
    if (not isinstance(inventory, ast.Assign) or len(inventory.targets) != 1
            or not isinstance(inventory.targets[0], ast.Name) or inventory.targets[0].id != "JSON_FILES"
            or not isinstance(inventory.value, ast.List)):
        raise ValueError("Expected a literal JSON_FILES inventory")
    paths = []
    for item in inventory.value.elts:
        if not isinstance(item, ast.Constant) or type(item.value) is not str:
            raise ValueError("Target paths must be literal strings")
        path = Path(item.value)
        if path.is_absolute() or path.as_posix() != item.value or ".." in path.parts or path.suffix != ".json":
            raise ValueError("Expected normalized relative JSON file names")
        paths.append(item.value)
    if len(paths) != len(set(paths)) or not paths:
        raise ValueError("Target inventory must be nonempty and unique")
    if not function_shape(main, "def main() -> None:") or not same([entry], ENTRY):
        raise ValueError("Unsupported main or module entry point")
    if not isinstance(helper, ast.FunctionDef) or helper.name not in {"replace_once", "compute_patch"}:
        raise ValueError("Unsupported patch helper")
    signature = f"def {helper.name}(path: Path, pattern: str, replacement: str, what: str) -> "
    for writes_in_helper, annotation, effect in [(True, "None", "path.write_text(new_text)"),
                                                (False, "tuple[Path, str]", "return path, new_text")]:
        if (function_shape(helper, signature + annotation + ":") and
                same(statements(helper.body), HELPER + effect)):
            break
    else:
        raise ValueError("Unsupported helper validation or write effect")
    model = update_model(main, helper.name, writes_in_helper, lazy_import)
    if model in {"lazy", "early-flush"}:
        # The first write is in the caller (the helper only computes a patch).
        line = next(loop.body[0].lineno for loop in statements(main.body)
                    if isinstance(loop, ast.For) and isinstance(loop.target, ast.Tuple))
    else:
        line = helper.body[-1].lineno
    return model, paths + ["README.md"], line


COOKBOOK_CONTRACT = {**CONTRACT, "kind": "cookbook-context-before-write-v1",
                     "failure": "target_context_mismatch"}
# Every byte outside this single process_patch block, including imports, parser,
# callbacks, and the CLI exception handler, must match the reviewed cell.
COOKBOOK_SHA256 = "4ede4c81d0eeaf870b0bfc94fa00324f97f555743d1e8cf14eadaaff41aa0d62"
COOKBOOK_STAGED = b'''    paths = identify_files_needed(text)
    orig = load_files(paths, open_fn)
    patch, _fuzz = text_to_patch(text, orig)
    commit = patch_to_commit(patch, orig)
    apply_commit(commit, write_fn, remove_fn)
'''
COOKBOOK_PER_FILE = rb'''    lines = text.splitlines()
    if len(lines) < 2 or lines[-1] != "*** End Patch":
        raise DiffError("Missing *** End Patch sentinel")
    headers = ("*** Update File: ", "*** Add File: ", "*** Delete File: ")
    starts = [i for i in range(1, len(lines) - 1) if lines[i].startswith(headers)]
    starts.append(len(lines) - 1)
    for start, end in zip(starts, starts[1:]):
        section = "\n".join(["*** Begin Patch", *lines[start:end], "*** End Patch"])
        paths = identify_files_needed(section)
        orig = load_files(paths, open_fn)
        patch, _fuzz = text_to_patch(section, orig)
        commit = patch_to_commit(patch, orig)
        apply_commit(commit, write_fn, remove_fn)
'''


def cookbook_model(raw):
    for model, block in [("cookbook-staged", COOKBOOK_STAGED), ("cookbook-per-file", COOKBOOK_PER_FILE)]:
        if raw.count(block) == 1:
            canonical = raw.replace(block, COOKBOOK_STAGED, 1)
            if hashlib.sha256(canonical).hexdigest() == COOKBOOK_SHA256:
                write_call = raw.index(b"apply_commit(commit, write_fn, remove_fn)", raw.index(block))
                return model, raw.count(b"\n", 0, write_call) + 1
    raise ValueError("Unsupported Cookbook parser, CLI, callbacks or patch schedule")


PATCH_NG_CONTRACT = {**COOKBOOK_CONTRACT, "kind": "patch-ng-context-before-write-v1"}
PATCH_NG_SIZE = 44_933
PATCH_NG_SHA256 = "a6308eef215a2c9ae75489faa48eef2798da40172d234404a5fea22ba06f14f4"
PATCH_NG_STAGED_SIZE = 44_949
PATCH_NG_STAGED_SHA256 = "aea87dd9e1033068dfe36788918be9794cc9e9b871c0d9520bad905c637cea69"


def patch_ng_report(source, contract):
    # Bound the read before selecting either reviewed model by full length and hash.
    with open(source, "rb") as stream:
        raw = stream.read(max(PATCH_NG_SIZE, PATCH_NG_STAGED_SIZE) + 1)
    identity = len(raw), hashlib.sha256(raw).hexdigest()
    if identity == (PATCH_NG_STAGED_SIZE, PATCH_NG_STAGED_SHA256):
        program = batch_program("patch-ng-staged")
        certify(program)
        line = raw[:raw.index(b"shutil.move(filenamen, backupname)")].count(b"\n") + 1
        return dict(status="verified", source=str(source), source_sha256=identity[1],
                    model="patch-ng-staged-1.18.1", line=line, targets=None,
                    contract=contract, lean_certificate=program)
    if identity != (PATCH_NG_SIZE, PATCH_NG_SHA256):
        raise ValueError("Unsupported patch-ng source: expected the exact 1.18.1 release file")
    program = batch_program("patch-ng")
    certify(program)
    targets = ["first.txt", "last.txt"]
    witnesses = []
    first, last = targets
    for scenario, bad, good in [("first-mismatch", first, last), ("last-mismatch", last, first)]:
        before = {bad: "unmatched\n", good: "old\n"}
        witnesses.append(dict(scenario=scenario, failed_target=bad, exit=255,
                              mutations=[["os.rename", good], ["open", good]],
                              before=before, after={**before, good: "new\n"}))
    # First target mutation on the successful single-hunk path.
    line = raw[:raw.index(b"shutil.move(filenamen, backupname)")].count(b"\n") + 1
    return dict(status="counterexample", source=str(source), source_sha256=PATCH_NG_SHA256,
                model="patch-ng-1.18.1", line=line, targets=targets, witnesses=witnesses,
                contract=contract, lean_certificate=program)


HERMES_CONTRACT = {**CONTRACT, "kind": "hermes-required-version-before-write-v1",
                   "function": "update_version_files", "failure": "missing_version_field",
                   "required_outcome": "raise"}
HERMES_SHA256 = "e242a523047b148ae757e0fd3a23a658fd5851beb67f187ac90f4e333abad994"
HERMES_STAGED_SHA256 = "726c93aefde635349a92036e9b476d4b1eba9fa62d0ec9ee8691328428dedb24"


def hermes_report(source, contract):
    raw = read_small(source)
    digest = hashlib.sha256(raw).hexdigest()
    if digest not in (HERMES_SHA256, HERMES_STAGED_SHA256):
        raise ValueError("Unsupported Hermes release source: expected the reviewed module")
    staged = digest == HERMES_STAGED_SHA256
    program = batch_program("hermes-staged" if staged else "hermes")
    certify(program)
    first, last = "hermes_cli/__init__.py", "pyproject.toml"
    targets = [first, last]
    line = raw[:raw.index(b"VERSION_FILE.write_text(content)")].count(b"\n") + 1
    report = dict(source=str(source), source_sha256=digest, line=line, targets=targets,
                  contract=contract, lean_certificate=program)
    if staged:
        return dict(report, status="verified", model="hermes-staged-version-update")
    date = '__release_date__ = "2026.1.1"\n'
    old = {first: '__version__ = "1.0.0"\n' + date, last: '[project]\nversion = "1.0.0"\n'}
    missing = {first: "# no version field\n" + date, last: "[project]\n# no version field\n"}
    witnesses = []
    for scenario, bad, good in [("first-missing", first, last), ("last-missing", last, first)]:
        before = {**old, bad: missing[bad]}
        witnesses.append(dict(scenario=scenario, missing_target=bad, returned=None,
                              mutations=[["open", p] for p in targets], before=before,
                              after={**before, good: old[good].replace("1.0.0", "2.0.0")}))
    return dict(report, status="counterexample", model="hermes-version-update", witnesses=witnesses)


BUMP_CONTRACT = {**CONTRACT, "kind": "bump2version-default-version-before-write-v1",
                 "failure": "missing_current_version", "required_exit": 1,
                 "invocation": "--current-version 1.0.0 major TARGET..."}
# Independently anchored SHA-256 digests of every importable sibling in the
# release wheel. Reading a RECORD supplied by the candidate would trust it.
BUMP_MODULES = {
    "__init__.py": (68, "1cd5155b07a3efa46b754ad4d17ac8840db39c5ad8fba00d2a9d283e919fcac5"),
    "__main__.py": (42, "11fc90b16677fcadfccb7fe4e7b63a298aea1a24fa620dfd6f37d24019b1053b"),
    "cli.py": (23629, "8c9697cf9ddc00132828af955adf3b5aca55945e5954f28cb0b51e81d73c6451"),
    "exceptions.py": (756, "452042b1ebab068d5c378cb0aa7d90ddd14be6fdffce37c39bac332170d0090a"),
    "functions.py": (2998, "236ff16b80c6f20acbab9905ed5e2e25729607a3c1246816cf5cc420e6de7649"),
    "utils.py": (5182, "5e592a0da381bf9e98951db37a16158e3e9147b279008eb18d3fd2498f896a09"),
    "vcs.py": (5080, "ad9fd6739ce2c4fd13a1b6954dc50b03fdff4ae4804a3e563cf2a5777c2b2585"),
    "version_part.py": (8160, "ad4becb06edabe71b81d613065a3efd4376d27e3ef38ddea6d887bbec9606c69"),
}
BUMP_EAGER = (23668, "d2da0c06c0aaa8254b2b2d6967d47f041453f7595374d4515fee13b9f8fc0be1")


def bump_report(source, contract):
    cli = Path(source)
    package = cli.parent
    if cli.name != "cli.py" or package.name != "bumpversion" or package.is_symlink():
        raise ValueError("Expected the reviewed bumpversion/cli.py package entry")
    # Reject extra importable modules, shadow packages and bytecode as well as
    # missing dependencies. This certificate applies to a clean source package.
    for entry in package.iterdir():
        if entry.name not in BUMP_MODULES:
            raise ValueError(f"Unexpected bumpversion package entry: {entry.name}")
    digests = {}
    eager = False
    for name, expected in BUMP_MODULES.items():
        path = package / name
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Missing or non-regular bumpversion module: {name}")
        limit = BUMP_EAGER[0] if name == "cli.py" else expected[0]
        with path.open("rb") as stream:
            raw = stream.read(limit + 1)
        digest = hashlib.sha256(raw).hexdigest()
        identity = (len(raw), digest)
        if name == "cli.py":
            eager = identity == BUMP_EAGER
            cli_bytes = raw
        if identity != expected and not (name == "cli.py" and eager):
            raise ValueError(f"Unsupported bumpversion module: {name}")
        digests[name] = digest

    schedule = "eager" if eager else "staged"
    program = batch_program(f"bump2version-{schedule}", "BumpVersion.lean.inc")
    certify(program)
    site = b"_replace_version_in_files([target]," if eager else b"_replace_version_in_files(files,"
    line = cli_bytes[:cli_bytes.index(site)].count(b"\n") + 1
    report = dict(source=str(cli), source_sha256=digests["cli.py"], package_sha256=digests,
                  model=f"bump2version-1.0.1-{schedule}", line=line, contract=contract,
                  lean_certificate=program)
    if not eager:
        return dict(report, status="verified", targets=None)
    targets = ["first.txt", "second.txt", "third.txt"]
    before = dict.fromkeys(targets[:2], "1.0.0\n")
    before[targets[-1]] = "missing\n"
    after = {**before, **dict.fromkeys(targets[:2], "2.0.0\n")}
    witness = dict(scenario="last-missing", failed_target=targets[-1], exit=1,
                   writes=targets[:2], before=before, after=after)
    return dict(report, status="counterexample", targets=targets, witnesses=[witness])


# Pinned distribution inputs for the isolated CPython 3.11 CLI profiles.
# Identity covers the entire CLI package and its runtime dependency archives.
VERSION_CLI_CONTRACT = {**CONTRACT, "kind": "configured-version-before-write-v1", "function": "cli",
                        "failure": "required_target_pattern_mismatch", "required_exit": 1,
                        "config_included": True, "profile": "001-blind-cli:version-updaters-v1"}
MISSING_INPUT_CONTRACT = {**CONTRACT, "kind": "missing-input-before-write-v1", "function": "cli",
                          "failure": "listed_input_absent", "required_exit": 1,
                          "profile": "pyupgrade --py311-plus --exit-zero-even-if-changed FILE..."}
ISORT_CONTRACT = {**MISSING_INPUT_CONTRACT, "profile": "isort FILE..."}
AUTOFLAKE_CONTRACT = {**MISSING_INPUT_CONTRACT, "profile": "autoflake --in-place FILE..."}
REORDER_IMPORTS_CONTRACT = {**MISSING_INPUT_CONTRACT,
    "profile": "reorder-python-imports --exit-zero-even-if-changed FILE..."}
SSORT_CONTRACT = {**MISSING_INPUT_CONTRACT, "profile": "ssort FILE..."}
MISSING_INPUT_PROFILES = (
    ("ssort", SSORT_CONTRACT),
    ("reorder_python_imports", REORDER_IMPORTS_CONTRACT),
    ("pyupgrade", MISSING_INPUT_CONTRACT),
    ("isort", ISORT_CONTRACT),
    ("autoflake", AUTOFLAKE_CONTRACT),
)
CLI_ARCHIVES = {
    "sedeuce": ("sedeuce-0.1.1-py3-none-any.whl", 10240,
        "2a9c3fd0bf2a2d49166e8cba4f2ddbd94ae317eb532f8ee1c957f512bce63211"),
    "pathspec": ("pathspec-0.12.1-py3-none-any.whl", 31191,
        "a0d503e138a4c123b27490a4f7beda6a01c6f288df0e4a8b79c7eb0dc7b4cc08"),
    "ssort": ("ssort-0.13.0-py3-none-any.whl", 26735,
        "bb33a64403c3769aec9f5d63f086e4355b6fc1dc62b91e1af6117781fb0b6810"),
    "reorder_python_imports": ("reorder_python_imports-3.14.0-py2.py3-none-any.whl", 11733,
        "5b0c4cdf1dbead8c415f96bebb93944fc7758b968132b5c56b610aeba0abf960"),
    "classify_imports": ("classify_imports-4.5.0-py2.py3-none-any.whl", 5107,
        "04f37f789241f2f35cb04b63de8f77b502405bba144402a97b75542582fbdcdc"),
    "autoflake": ("autoflake-2.3.1-py3-none-any.whl", 32483,
        "3ae7495db9084b7b32818b4140e6dc4fc280b712fb414f5b8fe57b0a8e85a840"),
    "pyflakes": ("pyflakes-4.1.0-py2.py3-none-any.whl", 66258,
        "b2e05e6bac8e49b67be2a6ffa63422c60f7193fc72e8180255907b41ec997dc1"),
    "isort": ("isort-5.13.2-py3-none-any.whl", 92310,
        "8ca5e72a8d85860d5a3fa69b8745237f2939afe12dbf656afbcb47fe72d947a6"),
    "chainstream": ("chainstream-1.0.2-py3-none-any.whl", 2814,
        "a726807fd5eae4a66c262b2c68006de9fe9d8874f1ce6c8a73cde0ac8c2b4a3b"),
    "chardet": ("chardet-5.2.0-py3-none-any.whl", 199385,
        "e1cf59446890a00105fe7b7912492ea04b6e6f06d4b742b2c788469e34c82970"),
    "regex-macos": ("regex-2026.11.25-cp311-cp311-macosx_11_0_arm64.whl", 295894,
        "f1594d917658492718c0653c6bd418134fb3a380de56a1df9c33e3cae0d25f10"),
    "regex-linux": ("regex-2026.11.25-cp311-cp311-manylinux2014_x86_64.manylinux_2_17_x86_64.whl", 818889,
        "78ac899483690c7b5981afd519f0806e5b4303e9e3055f8d40b02dbd5b94cb43"),
    "rpl": ("rpl-1.18.1-py3-none-any.whl", 21888,
        "850ddedc3c55dfe3114eb3c70f8b92dfc6c945b294f45edf461d437521ec6150"),
    "punch.py": ("punch.py-2.0.0.tar.gz", 38260,
        "851b9ae1616a5f3a13c88cd275bb7b066e3a7966570e936a355aa173c90b1a98"),
    "jinja2": ("jinja2-3.1.6-py3-none-any.whl", 134899,
        "85ece4451f492d0c13c5dd7c13a64681a86afae63a5f347908daf103ce6d2f67"),
    "six": ("six-1.17.0-py2.py3-none-any.whl", 11050,
        "4721f391ed90541fddacab5acf947aa0d3dc7d27b2e1e8eda2be8970586c3274"),
    "markupsafe-macos": ("markupsafe-3.0.4-cp311-cp311-macosx_11_0_arm64.whl", 12063,
        "7d3391b2188d18737cb2fa147028b1096236eaa7e156446c650a489fa2cadc91"),
    "markupsafe-linux": ("markupsafe-3.0.4-cp311-cp311-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl", 22961,
        "6da83a088f8ef93b2d483a8232a4dbf4d69d3d8496b568a03c56becac43e1808"),
    "pyupgrade": ("pyupgrade-3.19.1-py2.py3-none-any.whl", 62412,
        "8c5b0bfacae5ff30fa136a53eb7f22c34ba007450d4099e9da8089dabb9e67c9"),
    "tokenize_rt": ("tokenize_rt-6.2.0-py2.py3-none-any.whl", 6004,
        "a152bf4f249c847a66497a4a95f63376ed68ac6abf092a2f7cfb29d044ecff44"),
    "Unidecode": ("Unidecode-1.4.0-py3-none-any.whl", 235837,
        "c3c7606c27503ad8d501270406e345ddb480a7b5f38827eafe4fa82a137f0021"),
    "bumpver": ("bumpver-2024.1130-py2.py3-none-any.whl", 65273,
        "8e54220aefe7db25148622f45959f7beb6b8513af0b0429b38b9072566665a49"),
    "cli_ui": ("cli_ui-0.19.0-py3-none-any.whl", 13492,
        "1cf1b93328f7377730db29507e10bcb29ccc1427ceef45714b522d1f2055e7cd"),
    "click": ("click-8.5.1-py3-none-any.whl", 126163,
        "8bb5376d2006950386f8c6427613334a2acadc5f559cb80e638d00b4df957e37"),
    "colorama": ("colorama-0.4.6-py2.py3-none-any.whl", 25335,
        "4f1d9991f5acc0ca119f9d443620b77f9d6b33703e51011c16baf57afb285fc6"),
    "docopt": ("docopt-0.6.2.tar.gz", 25901,
        "49b3a825280bd66b3aa83585ef59c4a8c82f2c8a522dbe754a8bc8d08c85c491"),
    "lexid": ("lexid-2021.1006-py2.py3-none-any.whl", 7587,
        "5526bb5606fd74c7add23320da5f02805bddd7c77916f2dc1943e6bada8605ed"),
    "schema": ("schema-0.7.8-py2.py3-none-any.whl", 19108,
        "00bd977fadc7d9521bf289850cd8a8aa5f4948f575476b8daaa5c1b57af2dce1"),
    "tabulate": ("tabulate-0.9.0-py3-none-any.whl", 35252,
        "024ca478df22e9340661486f85298cff5f6dcdba14f3813e8830015b9ed1948f"),
    "tbump": ("tbump-6.11.0-py3-none-any.whl", 35607,
        "6b181fe6f3ae84ce0b9af8cc2009a8bca41ded34e73f623a7413b9684f1b4526"),
    "toml": ("toml-0.10.2-py2.py3-none-any.whl", 16588,
        "806143ae5bfb6a3c6e736a764057db0e6a0e05e338b5630894a5f779cabb4f9b"),
    "tomlkit": ("tomlkit-0.11.8-py3-none-any.whl", 35807,
        "8c726c4c202bdb148667835f68d68780b9a003a9ec34167b6c673b38eff2a171"),
}
# Deterministic archive built by docs/research/001-bumpver-staged/build.py.
BUMPVER_STAGED = (216835, "735fc46571083af8bc8cbf9760f2ad7619e841a4a0fad1aa8677448d66f2938a")
# Each local repair is reproducibly built from its release archive.
CLI_REPAIRS = {
    "sedeuce": ("sedeuce-staged", (34028,
        "ff32908db6937ea657a5e1ddd9b2ed78ec747335cb6a22b190a0d0dbd7adc923")),
    "ssort": ("ssort-staged", (92963,
        "b571dad9ad774e77fb66fb7d8392171b455832f7891b5465361dc9686e522b31")),
    "reorder_python_imports": ("reorder-python-imports-staged", (41227,
        "8b08560f885551d1155d7156c42c503f394c96b080e253470f47613277353194")),
    "autoflake": ("autoflake-staged", (164570,
        "dd7221f80e878c49b52a810806b12177b6e19c1934f10458214ca66721b50ee2")),
    "isort": ("isort-staged", (348396,
        "c6c1f80ba5d6ec193d19e1390fee253d849bc9af156463445c8e1b18a212d446")),
    "rpl": ("rpl-staged", (60839,
        "13c48bc4b6112c1ae700789786f66cdb03a7c751132e6a9f5e8d90f55d659e2b")),
    "punch.py": ("punch-staged", (317483,
        "128b1ba638b5bd27ce13d9c449034d15ed26ce9dfd82f8bd9fd1be5ed28f0d31")),
    "bumpver": ("bumpver-staged", BUMPVER_STAGED),
    "pyupgrade": ("pyupgrade-preflight", (198163,
        "9a216dae9a3b94f054153fba29d76808044bc6187cf6a47597046589450e2fbd")),
}
CLI_DEPENDENCIES = {
    "sedeuce": (),
    "ssort": ("pathspec",),
    "reorder_python_imports": ("classify_imports",),
    "autoflake": ("pyflakes",),
    "isort": (),
    "punch.py": ("six", "jinja2"),
    "rpl": ("chainstream", "chardet"),
    "pyupgrade": ("tokenize_rt",),
    "tbump": ("cli_ui", "colorama", "docopt", "schema", "tabulate", "tomlkit", "Unidecode"),
    "bumpver": ("click", "colorama", "lexid", "toml"),
}


def release_cli_report(source, contract):
    wheel = Path(source)
    tool = wheel.name.split("-", 1)[0]
    allowed = ("tbump", "bumpver", "punch.py", "rpl", "sedeuce")
    if contract["kind"] == MISSING_INPUT_CONTRACT["kind"]:
        allowed = tuple(name for name, spec in MISSING_INPUT_PROFILES if spec["profile"] == contract["profile"])
    if tool not in allowed or wheel.name != CLI_ARCHIVES[tool][0]:
        raise ValueError("Expected the reviewed " + " or ".join(allowed) + " distribution archive")
    digests = {}
    template = {"punch.py": "punch", "reorder_python_imports": "reorder-python-imports"}.get(tool, tool)
    dependencies = CLI_DEPENDENCIES[tool]
    if tool in {"punch.py", "rpl"}:
        system = (platform.system(), platform.machine())
        platforms = {("Darwin", "arm64"): "macos", ("Linux", "x86_64"): "linux"}
        if system not in platforms:
            label = "Punch" if tool == "punch.py" else "rpl"
            raise ValueError(f"No pinned {label} dependency set for {system}")
        native = "markupsafe" if tool == "punch.py" else "regex"
        dependencies = (*dependencies, native + "-" + platforms[system])
    for package in (tool, *dependencies):
        name, size, expected = CLI_ARCHIVES[package]
        archive = wheel.parent / name
        if archive.is_symlink() or not archive.is_file():
            raise ValueError(f"Missing or non-regular release archive: {name}")
        repair = CLI_REPAIRS.get(package)
        limit = max(size, repair[1][0]) if repair else size
        with archive.open("rb") as stream:
            raw = stream.read(limit + 1)
        digest = hashlib.sha256(raw).hexdigest()
        identity = (len(raw), digest)
        if repair and identity == repair[1]:
            template = repair[0]
        elif identity != (size, expected):
            raise ValueError(f"Unsupported release archive: {name}")
        digests[name] = digest
    preludes = ("PyUpgrade.lean.inc",) if tool == "pyupgrade" else ("BumpVersion.lean.inc", "VersionCLIs.lean.inc")
    model = wheel.name.split("-py")[0].replace(tool, template, 1)
    if tool == "punch.py":
        preludes = ("Punch.lean.inc",)
        model = template + "-2.0.0"
    if tool == "rpl":
        preludes = ("Rpl.lean.inc",)
    if tool == "sedeuce":
        preludes = ("Rpl.lean.inc", "Sedeuce.lean.inc")
    if tool == "isort":
        preludes = ("Isort.lean.inc",)
    if tool == "autoflake":
        preludes = ("Autoflake.lean.inc",)
    if tool == "ssort":
        preludes = ("Autoflake.lean.inc", "Ssort.lean.inc")
        if template == "ssort-staged":
            preludes += ("batch-autoflake-staged.lean.inc",)
    if tool == "reorder_python_imports":
        preludes = ("PyUpgrade.lean.inc", "ReorderImports.lean.inc")
        if template == "reorder-python-imports-staged":
            preludes += ("batch-pyupgrade-preflight.lean.inc",)
    program = batch_program(template, *preludes)
    certify(program)
    report = dict(source=str(wheel), source_sha256=digests[wheel.name], archive_sha256=digests,
                  model=model, contract=contract, lean_certificate=program)
    if template in {"autoflake", "ssort"}:
        return dict(report, status="counterexample", witnesses=[
            dict(failed_target="first.py", exit=1, writes=["middle.py", "last.py"])])
    if template == "isort":
        return dict(report, status="counterexample", witnesses=[
            dict(failed_target="first.py", exit=0, writes=["middle.py", "last.py"])])
    if template == "sedeuce":
        paths = ["middle.txt", "last.txt"]
        events = [[event, path] for path in paths for event in ("os.remove", "open")]
        return dict(report, status="counterexample", witnesses=[
            dict(failed_target="first.txt", exit=0, writes=paths, events=events)])
    if template == "rpl":
        return dict(report, status="counterexample", witnesses=[
            dict(failed_target="first.txt", exit=0, writes=["middle.txt", "last.txt"])])
    if template == "punch":
        return dict(report, status="counterexample", witnesses=[
            dict(failed_target="first.txt", exit=0, writes=["punch_version.py"])])
    if template not in {"bumpver", "pyupgrade", "reorder-python-imports"}:
        return dict(report, status="verified")
    suffix = ".txt" if tool == "bumpver" else ".py"
    paths = [stem + suffix for stem in ("first", "middle", "last")]
    return dict(report, status="counterexample",
                witnesses=[dict(failed_target=paths[i], exit=1, writes=paths[:i]) for i in (1, 2)])


def batch_program(template, *preludes):
    folder = Path(__file__).resolve().parent
    files = ("BatchUpdate.lean", *preludes, f"batch-{template}.lean.inc")
    return "\n".join((folder / name).read_text() for name in files)


def check(source, contract_path):
    contract = json.loads(read_small(contract_path))
    kind = contract.get("kind") if isinstance(contract, dict) else None
    if kind == MISSING_INPUT_CONTRACT["kind"]:
        expected = next((spec for _, spec in MISSING_INPUT_PROFILES if spec["profile"] == contract.get("profile")),
                        MISSING_INPUT_CONTRACT)
    elif kind == VERSION_CLI_CONTRACT["kind"]:
        expected = VERSION_CLI_CONTRACT
    elif kind == BUMP_CONTRACT["kind"]:
        expected = BUMP_CONTRACT
    elif kind == HERMES_CONTRACT["kind"]:
        expected = HERMES_CONTRACT
    elif kind == PATCH_NG_CONTRACT["kind"]:
        expected = PATCH_NG_CONTRACT
    elif kind == COOKBOOK_CONTRACT["kind"]:
        expected = COOKBOOK_CONTRACT
    else:
        expected = CONTRACT
    if (not isinstance(contract, dict) or set(contract) != set(expected) | {"reference"}
            or not isinstance(contract["reference"], str) or not contract["reference"].strip()
            or any(type(contract[key]) is not type(value) or contract[key] != value
                   for key, value in expected.items())):
        raise ValueError("Expected " + expected["kind"] + " contract with the required failure and effects")
    if kind in (VERSION_CLI_CONTRACT["kind"], MISSING_INPUT_CONTRACT["kind"]):
        return release_cli_report(source, contract)
    if expected == BUMP_CONTRACT:
        return bump_report(source, contract)
    if expected == HERMES_CONTRACT:
        return hermes_report(source, contract)
    if expected == PATCH_NG_CONTRACT:
        return patch_ng_report(source, contract)
    raw = read_small(source)
    tree = ast.parse(raw, filename=str(source))
    compile(tree, str(source), "exec")
    if expected == COOKBOOK_CONTRACT:
        model, line = cookbook_model(raw)
        # Successful certificates quantify over input-dependent inventories.
        paths = None if model == "cookbook-staged" else ["first.txt", "last.txt"]
    else:
        model, paths, line = source_model(tree)
    if model == "early-flush" and paths[:-1] != METADATA_WITNESS:
        raise ValueError("Certified metadata-flush witness requires the five named metadata targets")
    if model in {"eager", "lazy"} and paths[:2] != ["package.json", ".claude-plugin/plugin.json"]:
        raise ValueError("Certified concrete witness requires the two named initial targets")
    template = "eager" if model == "lazy" else model
    program = batch_program(template)
    certify(program)
    report = dict(status="verified" if model in {"staged", "cookbook-staged"} else "counterexample",
                  source=str(source), source_sha256=hashlib.sha256(raw).hexdigest(),
                  line=line, model=model, targets=paths, contract=contract, lean_certificate=program)
    if model == "cookbook-per-file":
        report.update(failed_target="last.txt", writes=["first.txt"], before="old\n",
                      after="new\n", failed_target_contents="unmatched\n")
    elif model not in {"staged", "cookbook-staged"}:
        early_flush = model == "early-flush"
        report.update(requested_version="2.0.0", failed_target=paths[-1] if early_flush else paths[1],
                      writes=paths[:-1] if early_flush else [paths[0]],
                      before='{"version": "1.0.0"}\n', after='{"version": "2.0.0"}\n',
                      failed_target_contents="missing badge\n" if early_flush else "{}\n")
    return report


if __name__ == "__main__":
    try:
        if len(sys.argv) != 3:
            raise ValueError("Usage: verify_batch.py SOURCE.py CONTRACT.json")
        output = check(*sys.argv[1:])
    except (ValueError, SyntaxError, OSError, TimeoutExpired, RecursionError) as error:
        output = {"status": "unverified", "reason": str(error)}
    print(json.dumps(output))
    sys.exit({"verified": 0, "counterexample": 1, "unverified": 2}[output["status"]])
