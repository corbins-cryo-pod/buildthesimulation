import { readFileSync } from 'node:fs';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { chapters, tools, reportFor } from './story.js';

// Keep the original first instrument under every chapter, including repeat
// experiments. Place each additional workstation once, near its first use.
const supplements = {
  commands: ['ARRAY'], axon: ['REACH'], sheet: ['CULTURE', 'STEERING'],
  implant: ['ARCHITECTURE'], sheath: ['SCALING'], network: ['NETWORK', 'FILM'],
  timing: ['IDEAL_ACCESS'], human: ['VALIDATION']
};
const instruments = chapter => [chapter.tools[0], ...(supplements[chapter.id] ?? [])];
const slug = key => key.toLowerCase();
const first = new Map();
export const sections = chapters.map(chapter => instruments(chapter).map(key => {
  const id = slug(key);
  const suffix = first.has(key) ? '-' + chapter.id : '';
  first.set(key, '#lab-' + id);
  return {key, lab: 'lab-' + id + suffix, report: 'report-' + id + suffix,
    hasReport: reportFor(key) === key, url: tools[key][1], name: tools[key][0]};
}));
export const destination = key => first.get(key) || tools[key][1];

const repo = 'https://github.com/corbins-cryo-pod/buildthesimulation/blob/main/docs/cortex/';
export async function studyNotes() {
  const md = await createMarkdownProcessor({ syntaxHighlight: false, smartypants: false });
  const reports = new Map();
  for (const {key, hasReport} of sections.flat()) {
    if (!hasReport || reports.has(key)) continue;
    const file = 'PALACE_' + key + '.md';
    const source = readFileSync('docs/cortex/' + file, 'utf8');
    const {code} = await md.render(source);
    const html = code.replace(/href="([^"]+)"/g, (_, href) => {
      const match = href.match(/^PALACE_(\w+)\.md(#.*)?$/);
      if (match && first.has(match[1])) {
        const section = match[2] ? '-' + match[2].slice(1) : '';
        return 'href="#report-' + slug(match[1]) + section + '"';
      }
      return 'href="' + new URL(href, repo).href + '"';
    }).replace(/<(\/?h)([1-6])\b/g, (_, tag, level) => '<' + tag + Math.min(6, Number(level) + 2))
      .replaceAll('<table>', '<div class="table-wrap" tabindex="0"><table>').replaceAll('</table>', '</table></div>');
    reports.set(key, html);
  }
  return (key, id) => reports.get(key).replaceAll(' id="', ' id="' + id + '-');
}
