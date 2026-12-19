import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';

export const projects=load('verify187-projects','c779bbe7d3b517a52143a12c296cc5668dffcbae0fa10d74553b38cf69a5b211');
export const baseline=original('short173',projects);
export const lines=(i,mutations)=>[null,...mutations(baseline[i]),baseline[i].config.source.replace(i?'>=':'>',i?'<':'<=')];
