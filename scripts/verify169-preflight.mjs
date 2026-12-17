// Experimental host path. Only source, domain and inventoried direct controls
// enter discovery. Never infer an all-clear from an empty mutation search.
import assert from 'node:assert/strict';
import { discover } from './verify166-probes.mjs';
import { freezeReplay } from '../skills/brooks-test/scripts/joint-gate.mjs';

export function preflight(panel,{legacyJSON=false}={}) {
  const {config,additional=[],scope}=panel;
  assert.ok(scope?.trim());
  const wide={...config,controls:[...config.controls,...additional]};
  const {baseline,vectors,groups}=discover(wide,{checksum:true});
  if (!vectors.size) throw Error('No surviving evidence. Hold for manual review.');
  // The bundled calculator regenerates ordinary paths. Only send extra
  // tuples, retaining their actual classification for strict joint replay.
  const extra=new Set([...vectors.values()].slice(baseline).map(t=>JSON.stringify(t)));
  const history={};
  for (const [id,tuples] of Object.entries(groups)) {
    const additions=tuples.filter(t=>extra.has(JSON.stringify(t)));
    if (additions.length) history[id]=additions;
  }
  assert.equal(Object.values(history).flat().length,extra.size);
  const replay=extra.size?{...wide,history}:wide;
  freezeReplay(replay);
  const {source,...header}=replay;
  const input=legacyJSON?JSON.stringify(replay):JSON.stringify(header)+'\n'+source;
  const format=panel.format+' Verify this host input against all supplied tests before drafting. Use it in both calculator calls, retaining history. Report all surviving tuples. Input='+input;
  const {additional:unused,...base}=panel;
  return {...base,format,config:replay};
}
