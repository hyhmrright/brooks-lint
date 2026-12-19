import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';

export const projects=load('verify184-projects','05f35c311a6e9bf242f964aae1197594f13a47a3ebe0e710bff0904303fcb7ca');
export const baseline=original('short173',projects);
export const lines=(i,mutations)=>[null,...mutations(baseline[i]),baseline[i].config.source.replace(i?'==':'<',i?'!=':'>=')];
