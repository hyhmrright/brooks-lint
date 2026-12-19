import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';

export const projects=load('verify190-projects','915f33f046d7580a1fcfc748d278f1e13d33c366780f6ddcf9d7974278e0022b');
export const baseline=original('short173',projects);
export const lines=(i,mutations)=>[null,...mutations(baseline[i]),baseline[i].config.source.replace(i?'>=':'==',i?'<':'!=')];
