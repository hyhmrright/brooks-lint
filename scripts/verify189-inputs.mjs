import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';

export const projects=load('verify189-projects','a9f56b786f5034e8895e488c9c093fea752b4f0bb500e58c8c06a7f68cfd17bb');
export const baseline=original('short173',projects);
export const lines=(i,mutations)=>[null,...mutations(baseline[i]),baseline[i].config.source.replace(i?'==':'<',i?'!=':'>=')];
