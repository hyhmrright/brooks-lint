import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const DIMENSIONS = [
  ['pr', 'Code Quality', 25],
  ['architecture', 'Architecture', 30],
  ['debt', 'Tech Debt', 25],
  ['test', 'Test Quality', 20],
];
const DEDUCTIONS = {
  strict: { critical: 20, warning: 8, suggestion: 2 },
  balanced: { critical: 15, warning: 5, suggestion: 1 },
  'legacy-friendly': { critical: 8, warning: 3, suggestion: 1 },
};
const own = (object, key) => Object.hasOwn(object, key);

export function isStrictness(value) {
  return typeof value === 'string' && own(DEDUCTIONS, value);
}

// Standalone reviews use the same deductions without dashboard dimension caps.
export function scoreFindings(findings, strictness = 'balanced') {
  if (!isStrictness(strictness)) throw new Error('strictness must be a resolved supported preset');
  const deduction = findings.reduce((total, { severity }, index) => {
    if (typeof severity !== 'string' || !own(DEDUCTIONS[strictness], severity)) {
      throw new Error(`findings[${index}]: invalid severity`);
    }
    return total + DEDUCTIONS[strictness][severity];
  }, 0);
  return { deduction, score: Math.max(0, 100 - deduction) };
}

function object(value, allowed, required, at) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${at} must be an object`);
  }
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) throw new Error(`${at}: unknown field ${key}`);
  }
  for (const key of required) {
    if (!own(value, key)) throw new Error(`${at}: missing ${key}`);
  }
}

/** Calculate from an already adjudicated, configured and capped finding ledger. */
export function calculateDashboard(ledger) {
  object(ledger, ['strictness', 'hasDiff', 'dimensions', 'suppliedCappedLedger', 'openProductionDefect'], ['hasDiff', 'dimensions'], 'ledger');
  const strictness = own(ledger, 'strictness') ? ledger.strictness : 'balanced';
  if (!isStrictness(strictness)) {
    throw new Error('strictness must be a resolved supported preset');
  }
  if (typeof ledger.hasDiff !== 'boolean') throw new Error('hasDiff must be a boolean');
  if (own(ledger, 'suppliedCappedLedger') && typeof ledger.suppliedCappedLedger !== 'boolean') {
    throw new Error('suppliedCappedLedger must be a boolean assertion');
  }
  if (own(ledger, 'openProductionDefect') && ledger.openProductionDefect !== true) {
    throw new Error('openProductionDefect requires a confirmed current defect');
  }
  const keys = DIMENSIONS.map(([key]) => key);
  object(ledger.dimensions, keys, keys, 'dimensions');
  const ids = new Set();
  const dimensions = DIMENSIONS.map(([key, label, weight]) => {
    const input = ledger.dimensions[key];
    object(input, ['status', 'findings', 'reason'], ['status'], key);
    if (!['assessed', 'unassessed', 'skipped'].includes(input.status)) {
      throw new Error(`${key}: invalid status`);
    }
    if ((key === 'pr' && !ledger.hasDiff) !== (input.status === 'skipped')) {
      throw new Error(`${key}: only PR with no diff must be skipped`);
    }
    if (input.status !== 'assessed') {
      if (own(input, 'findings')) throw new Error(`${key}: unassessed/skipped cannot carry findings`);
      if (typeof input.reason !== 'string' || !input.reason.trim()) {
        throw new Error(`${key}: unassessed/skipped requires a reason`);
      }
      return { key, label, weight: input.status === 'skipped' ? 0 : weight,
        status: input.status, reason: input.reason, findings: [], deduction: null, score: null };
    }
    if (own(input, 'reason')) throw new Error(`${key}: assessed ledger does not use reason`);
    if (!Array.isArray(input.findings) || input.findings.length > 3) {
      throw new Error(`${key}: findings must be an array capped at three`);
    }
    const byRisk = new Map();
    const findings = input.findings.map((finding, index) => {
      const at = `${key}.findings[${index}]`;
      const fields = ['id', 'risk', 'severity'];
      if (finding?.risk === 'T5' && !ledger.suppliedCappedLedger) {
        for (const field of ['passingTest', 'survivingEdit']) {
          if (typeof finding[field] !== 'string' || !finding[field].trim()) {
            throw new Error(`${at}: T5 requires ${field}. Leave absent tests unscored.`);
          }
          fields.push(field);
        }
      }
      object(finding, fields, ['id', 'severity'], at);
      if (typeof finding.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(finding.id)) {
        throw new Error(`${at}: id must contain only letters, digits, dots, underscores or hyphens`);
      }
      if (ids.has(finding.id)) throw new Error(`${key}: duplicate finding id ${finding.id}`);
      ids.add(finding.id);
      if (!own(finding, 'risk')) {
        if (ledger.suppliedCappedLedger !== true) {
          throw new Error(`${at}: missing risk requires suppliedCappedLedger assertion`);
        }
      } else {
        if (typeof finding.risk !== 'string' || !/^(?:[RT][1-6]|C\d+)$/.test(finding.risk)) {
          throw new Error(`${at}: invalid risk code`);
        }
        const count = (byRisk.get(finding.risk) ?? 0) + 1;
        if (key === 'debt' && count > 2) throw new Error('debt: at most two findings per risk code');
        byRisk.set(finding.risk, count);
      }
      return { ...finding };
    });
    return { key, label, weight, status: 'assessed', findings, ...scoreFindings(findings, strictness) };
  });
  const incomplete = dimensions.filter(dimension => dimension.status === 'unassessed');
  const denominator = dimensions.reduce((sum, dimension) => sum + dimension.weight, 0);
  const numerator = incomplete.length ? null : dimensions.reduce((sum, dimension) =>
    sum + (dimension.status === 'skipped' ? 0 : dimension.weight * dimension.score), 0);
  const composite = numerator === null ? null : Math.floor((2 * numerator + denominator) / (2 * denominator));
  const debtDimension = dimensions.find(dimension => dimension.key === 'debt');
  const debtRiskCapVerified = debtDimension.status === 'assessed'
    ? debtDimension.findings.every(finding => own(finding, 'risk')) : null;
  return { strictness, hasDiff: ledger.hasDiff, suppliedCappedLedger: ledger.suppliedCappedLedger === true,
    debtRiskCapVerified, dimensions, numerator, denominator, composite };
}

/** Render the sole score-bearing block; never accepts model-proposed totals. */
export function renderScoreBlock(ledger) {
  const result = calculateDashboard(ledger);
  const warning = own(ledger, 'openProductionDefect')
    ? ['**Open production defect.** The weighted score does not establish correctness.', ''] : [];
  const lines = [...warning, result.composite === null
    ? '**Composite unavailable:** required dimensions are unassessed.'
    : `**Composite Score:** ${result.composite}/100`, '',
  '| Dimension | Score | Deduction | Retained findings |',
  '|-----------|-------|-----------|-------------------|'];
  for (const dimension of result.dimensions) {
    const score = dimension.status === 'assessed' ? `${dimension.score}/100`
      : dimension.status === 'skipped' ? 'Skipped (no diff)' : 'Unassessed';
    const findings = dimension.findings.map(finding =>
      `${finding.id} (${finding.risk ?? 'risk unspecified'}, ${finding.severity})`).join('; ') ||
      (dimension.status === 'assessed' ? 'None' : '—');
    lines.push(`| ${dimension.label} | ${score} | ${dimension.deduction ?? '—'} | ${findings} |`);
  }
  lines.push('', `Preset: \`${result.strictness}\`.`);
  if (result.suppliedCappedLedger) {
    lines.push('Ledger provenance: supplied, adjudicated and capped (asserted by input).');
  }
  if (result.debtRiskCapVerified === false) {
    lines.push('Debt per-risk cap: not verified because the supplied ledger omitted risk codes.');
  }
  if (result.composite !== null) {
    const terms = result.dimensions.filter(dimension => dimension.status === 'assessed')
      .map(dimension => `${dimension.weight} × ${dimension.score}`).join(' + ');
    lines.push(`Weighted sum: \`${terms} = ${result.numerator}\`; retained weight: \`${result.denominator}\`.`,
      `Half-up rounding is applied once to \`${result.numerator}/${result.denominator}\`.`);
  } else {
    const names = result.dimensions.filter(dimension => dimension.status === 'unassessed').map(dimension => dimension.label);
    lines.push(`Missing assessments: ${names.join(', ')}. No weights were redistributed for these dimensions.`);
  }
  return `${lines.join('\n')}\n`;
}

/** Check canonical-block integrity, not arbitrary prose or the truth of findings. */
export function verifyScoreBlock(ledger, report) {
  if (typeof report !== 'string') throw new Error('report must be text');
  const normalized = report.replaceAll('\r\n', '\n');
  const block = renderScoreBlock(ledger).trimEnd();
  const first = normalized.indexOf(block);
  if (first < 0 || normalized.indexOf(block, first + block.length) >= 0) {
    throw new Error('report must contain the unchanged canonical score block exactly once');
  }
  const compositeLabels = normalized.match(/Composite\s+Score\s*(?:\*\*)?\s*:/gi) ?? [];
  const expected = calculateDashboard(ledger).composite === null ? 0 : 1;
  if (compositeLabels.length !== expected) throw new Error('report repeats or invents a Composite Score label');
  return { valid: true, scope: 'canonical score block only' };
}

export const SCORE_PLACEHOLDER = '<!-- BROOKS_HEALTH_SCORE -->';
const sha256 = value => createHash('sha256').update(value).digest('hex');

// Deliberately conservative surface checks, not a semantic proof over arbitrary prose.
function assertScoreFree(text) {
  if (/Composite\s+(?:Score|unavailable)/i.test(text) ||
      /\b\d+(?:\.\d+)?\s*(?:\/\s*100|out\s+of\s+100)\b/i.test(text) ||
      /(?:\b(?:score|composite|overall(?:\s+score)?)\b|总分|综合评分)\s*(?:\*\*)?\s*(?::|=|is\b|of\b|为|：)?\s*\d/i.test(text)) {
    throw new Error('draft/prose must be score-free: remove numeric score restatements outside the canonical block');
  }
}

/** Deterministically insert the only score block into a score-free draft. */
export function finalizeDashboard(ledger, draft) {
  if (typeof draft !== 'string') throw new Error('draft must be text');
  const parts = draft.replaceAll('\r\n', '\n').split(SCORE_PLACEHOLDER);
  if (parts.length !== 2) throw new Error('draft must contain the score placeholder exactly once');
  assertScoreFree(parts.join(''));
  const report = parts.join(renderScoreBlock(ledger).trimEnd());
  verifyDashboard(ledger, report);
  return report;
}

/** Bind final bytes to the ledger and reject conventional extra score surfaces. */
export function verifyDashboard(ledger, report) {
  verifyScoreBlock(ledger, report);
  if (report.includes(SCORE_PLACEHOLDER)) throw new Error('final report still contains a score placeholder');
  const block = renderScoreBlock(ledger).trimEnd();
  const outside = report.replaceAll('\r\n', '\n').replace(block, '');
  assertScoreFree(outside);
  return { valid: true, scope: 'canonical block and score-free prose surface checks',
    ledgerSha256: sha256(JSON.stringify(ledger)), reportSha256: sha256(report),
    limitation: 'Does not validate diagnoses or detect every natural-language score paraphrase.' };
}

function isMainModule() {
  if (!process.argv[1]) return false;
  try {
    // Skills may be discovered through a symlink such as .agents/skills/.
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  try {
    const [command, ...args] = process.argv.slice(2);
    if (command === 'score') {
      const [preset, ...severities] = args;
      if (!preset) throw new Error('Usage: node score-dashboard.mjs score PRESET [SEVERITY ...]');
      const { score } = scoreFindings(severities.map(severity => ({ severity })), preset);
      console.log(`**Health Score:** ${score}/100`);
    } else {
      const [ledgerPath, reportPath, outputPath, ...extra] = args;
      if (!['render', 'check', 'finalize', 'check-report'].includes(command) || !ledgerPath || extra.length ||
          (command === 'render' && (reportPath || outputPath)) ||
          (['check', 'check-report'].includes(command) && (!reportPath || outputPath)) ||
          (command === 'finalize' && (!reportPath || !outputPath))) {
        throw new Error('Usage: node score-dashboard.mjs render LEDGER.json | check LEDGER.json REPORT.md | finalize LEDGER.json DRAFT.md REPORT.md | check-report LEDGER.json REPORT.md');
      }
      const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8'));
      if (command === 'render') process.stdout.write(renderScoreBlock(ledger));
      else if (command === 'finalize') {
        const report = finalizeDashboard(ledger, readFileSync(reportPath, 'utf8'));
        // Refuse overwriting evidence or an earlier final artifact. Choose a fresh path.
        writeFileSync(outputPath, report, { flag: 'wx' });
        process.stdout.write(`${JSON.stringify(verifyDashboard(ledger, report))}\n`);
      } else {
        const verify = command === 'check-report' ? verifyDashboard : verifyScoreBlock;
        process.stdout.write(`${JSON.stringify(verify(ledger, readFileSync(reportPath, 'utf8')))}\n`);
      }
    }
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
