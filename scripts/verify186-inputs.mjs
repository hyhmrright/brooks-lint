import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';

export const projects=load('verify186-projects','8ab6942c92cdc9c7b0faa6a1e1b0b33df0369fdf4b4e79cf202506737c01c692');
export const baseline=original('short173',projects);
export const lines=(i,mutations)=>[null,...mutations(baseline[i]),baseline[i].config.source.replace(i?'>=':'>',i?'<':'<=')];
