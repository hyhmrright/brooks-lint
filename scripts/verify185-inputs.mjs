import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';

export const projects=load('verify185-projects','d83f1c4d01eea06f19ffb827ee2494724c5039e54f95bbaea9a4fb88e0e5586a');
export const baseline=original('short173',projects);
export const lines=(i,mutations)=>[null,...mutations(baseline[i]),baseline[i].config.source.replace(i?'>':'>=',i?'<=':'<')];
