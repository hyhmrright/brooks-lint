/** Static discovery on pinned upstream files. No installation or test execution. */
import { inventoryPanel } from './go-inventory.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { analyzeTrace, digest } from './codex-eval.mjs';
import { summarizeStability } from './compare-test-diagnoses.mjs';
import { parseReport } from './report-parse.mjs';
import { guardedProjects, transfer } from './go-transfer.mjs';
import { distanceTests, fidelity } from './go-fidelity.mjs';
import { session } from './run-codex-evals.mjs';

const root = fileURLToPath(new URL('../evals/codex/', import.meta.url));
export function panel(go) {
  const raw = readFileSync(join(root, go ? 'test-upstream-go.json' : 'test-upstream-blind.json'), 'utf8');
  const pin = digest(raw);
  assert.equal(pin, go ? '206d9b78ea49af68e92b226e01c4468a698dc1bb478786868b21a25e28401f9f'
    : '82e47d850ce0d062a3b51a57b787639cc62c883e7cce7f0fbac93b5ad386697b');
  const { prompt, projects } = JSON.parse(raw);

  const interactionPrompt = prompt
    + ' Enumerate registered tests before counting them. '
    + 'For every public switch, make a small table crossing each branch with each independent non-default option in turn. '
    + 'Keep both effects observable on a valid input. Try mistakenly using the default for the second option on just that branch. '
    + 'Check every assertion against the proposed change, including indirect checks. '
    + 'Report only concrete surviving regressions and group by the lost obligation.';
  if (go === 'fidelity' || go === 'inventory') {
    const selected = go === 'inventory' ? inventoryPanel : fidelity;
    const format = ' In each scored Consequence include one single-line JSON object prefixed Witness: '
      + 'with keys call (a string containing one exact Go call with literal arguments), before and after '
      + '(the exact original and regressed outputs as JSON strings or integers). Describe the change in prose. '
      + 'Use a separate Witness line for each additional change. Do not put the JSON in a code fence.';
    return { pin: digest(JSON.stringify([pin, selected])), projects: selected,
      prompt: prompt + format, interactionPrompt: interactionPrompt + format };
  }
  if (go === 'guarded') {
    const guarded = guardedProjects().map((project, i) => ({
      ...project, target: project.control, control: transfer[i].control,
    }));
    return { pin: digest(JSON.stringify([pin, guarded])), prompt, projects: guarded, interactionPrompt };
  }
  if (go === 'transfer') {
    const targets = transfer.map(project => ({ ...project, target: project.probes[0][0] }));
    return { pin: digest(JSON.stringify([pin, targets])), prompt, projects: targets, interactionPrompt };
  }
  return { pin, prompt, projects, interactionPrompt };
}

export function indentProject() {
  return panel(false).projects[1];
}

export function snapshot(directory, project) {
  const cwd = join(directory, basename(project.repo));
  const files = Object.entries(project.files).map(([path, hash]) => {
    const content = execFileSync('git', ['show', project.commit + ':' + path], { cwd, encoding: 'utf8' });
    assert.equal(digest(content), hash, path);
    return { path, content: path === 'levenshtein_test.go' ? distanceTests(content) : content };
  });
  if (project.extraTest) files.push(project.extraTest);
  return files;
}

async function collect(directory, model, interactions, go) {
  const { pin, prompt, projects, interactionPrompt } = panel(go);
  const options = { codex: 'codex', model, reasoning: 'low', timeout: 240000,
    auth: join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'auth.json') };
  const out = join(root, 'runs', 'upstream-' + Date.now());
  console.error(out);
  const inputs = projects.map(project => snapshot(directory, project));
  const batches = await Promise.all(inputs.map(async (files, index) => {
    const runs = [];
    for (const round of [1, 2, 3]) {
      const destination = join(out, index + '-' + round);
      mkdirSync(destination, { recursive: true, mode: 0o700 });
      const { answer, prompt_sha256, trace_sha256, trace } = await session({
        c: { files }, arm: 'with', prompt: interactions ? interactionPrompt : prompt, options, destination,
      });
      const reads = trace.skill_reads.map(r => r.skill);
      runs.push({ index, round, commit: projects[index].commit, prompt_sha256, trace_sha256, reads, answer });
      console.error(index, round, reads);
    }
    return runs;
  }));
  writeFileSync(join(out, 'reports.json'), JSON.stringify({
    pin, model, interactions, reasoning: options.reasoning, rounds: 3, runs: batches.flat(),
  }, null, 2) + '\n');
}

// Labels are assigned per finding after collection. A mention in the suite
// map or in an unscored note does not count as a scored diagnosis.
export function replayUpstream(data, directory, go = false) {
  const { pin, prompt, projects, interactionPrompt } = panel(go);
  assert.equal(data.pin, pin);
  assert.ok(data.interactions === undefined || typeof data.interactions === 'boolean');
  assert.equal(data.rounds, 3);
  assert.equal(data.preset ?? 'balanced', 'balanced');
  const stability = summarizeStability(data);
  assert.deepEqual(stability.snapshots.map(s => s.index), projects.map((_, i) => i));
  const rows = projects.map(({ repo }) => ({ repo, target: [], control: [] }));
  for (const run of data.runs) {
    const project = projects[run.index];
    assert.equal(run.commit, project.commit);
    assert.equal(run.prompt_sha256, digest(data.interactions ? interactionPrompt : prompt));
    assert.ok(Array.isArray(run.reads) && run.reads.includes('brooks-test'));
    if (directory) {
      const events = readFileSync(join(directory, run.index + '-' + run.round, 'events.jsonl'), 'utf8');
      assert.equal(digest(events), run.trace_sha256);
      const trace = analyzeTrace(events);
      assert.ok(trace.turn_completed);
      assert.deepEqual(trace.skill_reads.map(r => r.skill), run.reads);
      const message = events.trim().split(/\r?\n/).map(line => JSON.parse(line))
        .findLast(e => e.type === 'item.completed' && e.item?.type === 'agent_message');
      assert.equal(message.item.text.trim(), run.answer);
    }
    const { findings } = parseReport(run.answer, { mode: 'test' });
    for (const finding of findings) assert.equal(finding.riskCode, 'T5');
    for (const kind of ['target', 'control']) {
      const i = run.labels.findIndex(group => group.includes(project[kind]));
      rows[run.index][kind][run.round - 1] = findings[i]?.severity ?? null;
    }
  }
  return { ...stability, rows };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const modes = new Map([
    ['--inventory', ['inventory', 'go-basex-reports.json']],
    ['--fidelity', ['fidelity', 'go-fidelity-reports.json']],
    ['--go', [true, 'test-upstream-go-reports.json']],
    ['--transfer', ['transfer', 'go-transfer-reports.json']],
    ['--guarded', ['guarded', 'go-guarded-reports.json']],
  ]);
  const [go, archive] = modes.get(args[0]) ?? [false, 'test-upstream-blind-reports.json'];
  if (go) args.shift();
  const [mode, value, model] = args;
  if (mode === '--live' && (args.length === 3 || (args.length === 4 && args[3] === '--interactions')) && model && !model.startsWith('-')) {
    await collect(value, model, args.length === 4, go);
  } else {
    const file = mode === '--archive' ? args.splice(0, 2)[1] : join(root, archive);
    if (!file || (args.length && (args[0] !== '--traces' || args.length !== 2))) {
      throw new Error('Expected [--go|--transfer|--guarded|--fidelity|--inventory] --live <checkout-parent> <model> [--interactions] or [--archive <file>] [--traces <directory>]');
    }
    console.log(JSON.stringify(replayUpstream(JSON.parse(readFileSync(file)), args[1], go), null, 2));
  }
}
