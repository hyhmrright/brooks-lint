import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';

export const projects=load('verify188-projects','f323bc92ff8f1173e957f906ccbfa3e29ff2a89fc67229c7daade2fb8c94b158');
export const baseline=original('short173',projects);
export const lines=(i,mutations)=>[null,...mutations(baseline[i]),baseline[i].config.source.replace(i?'>=':'>',i?'<':'<=')];
