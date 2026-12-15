// Reconcile one completed test review without modifying its evidence or input file.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseReport } from './report-parse.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';

export function scoreTestReport(text,strictness='balanced') {
  const parsed=parseReport(text,{mode:'test'});
  if(!parsed.valid) throw new Error(parsed.errors.join('; '));
  if(!/^\s*(?:\*\*)?Mode(?:\*\*)?\s*:(?:\*\*)?\s*Test Quality Review\b/im.test(text) ||
      parsed.findings.some(f=>!/^T[1-6]$/.test(f.riskCode))) throw new Error('Expected a test review');
  const {score,deduction}=scoreFindings(parsed.findings,strictness);
  const lines=[...text.matchAll(/^[ \t]*(?:\*\*)?Health Score(?:\*\*)?[ \t]*[:：](?:\*\*)?[ \t]*(\d{1,3})(?:[ \t]*\/[ \t]*100)?(?:\*\*)?[ \t]*\r?$/gim)];
  if(lines.length!==1 || Number(lines[0][1])!==parsed.score) throw new Error('Expected one unambiguous score line');
  const [line]=lines;
  const at=line.index+line[0].search(/\d/);
  const report=text.slice(0,at)+score+text.slice(at+line[1].length);
  const checked=parseReport(report,{mode:'test'});
  if(!checked.valid || checked.score!==score || JSON.stringify(checked.findings)!==JSON.stringify(parsed.findings))
    throw new Error('Could not reconcile score safely');
  return {reported:parsed.score,score,deduction,corrected:score!==parsed.score,report};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [, ,file='-',preset]=process.argv;
  process.stdout.write(scoreTestReport(readFileSync(file==='-'?0:file,'utf8'),preset).report);
}
