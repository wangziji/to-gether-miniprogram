// Bundle only local assets: the review must work from file://, including chapter links.
import { readFile, readdir, writeFile, copyFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const here = (file) => new URL(file, import.meta.url);
const read = (file) => readFile(here(file), 'utf8');
const names = ['账号与证件','团队与邀请','材料与审批','行程与准备','行前与入境','行中与安全','账单与回顾'];
const extractIds = (text) => [...text.matchAll(/\b([A-Z]+)-(\d\d)(?:(?: 至 |–|～)(?:\1-)?(\d\d))?/g)].flatMap(
  ([, family, start, end]) => Array.from({length: Number(end || start) - Number(start) + 1}, (_, n) => `${family}-${String(n + Number(start)).padStart(2,'0')}`)
);
export async function build() {
  const master = await read('../2026-12-07-trip-planning-requirements.md');
  const definitions = Object.fromEntries([...master.matchAll(/^- \*\*([A-Z]+-\d+)\*\*\s*(?:[一二三]期　)?(.+)$/gm)].map(([, id, body]) => [id, body]));
  const ownerLines = (await read('README.md')).split('## 总需求归属')[1].split('## 全局约定')[0];
  const docs = (await readdir(here('.'))).filter((file) => /^\d\d-.*\.md$/.test(file)).sort();
  const modules = [];
  const code = [];
  const found = new Set();
  for (const file of docs) {
    const id = file.slice(0, 2);
    const keys = extractIds(ownerLines.split('\n').find((line) => line.startsWith(`- **${id}**`)));
    const source = await read(`screens/${id}.js`);
    const chapter = await read(file);
    const paragraphs = chapter.split('\n').filter((l) => l.trim()).map(line => ({line, ids:extractIds(line)}));
    const entries = {};
    runInNewContext(source, {point(key, title, flow, states, edge, render) {
      assert(keys.includes(key) && !found.has(key), `${key}: unexpected/duplicate in ${file}`);
      assert(title && edge && typeof render === 'function', `${key}: invalid entry`);
      for (const labels of [flow,states]) assert.equal(labels.split('|').length, 4, `${key}: ${labels}`);
      found.add(key);
      entries[key] = definitions[key];
    }}, {filename: file, timeout: 2000});
    for (const key of keys) assert(entries[key], `${key}: missing in ${file}`);
    modules.push({id, title:names[Number(id)-1], entries, paragraphs});
    code.push(source);
  }
  assert.equal(found.size, Object.keys(definitions).length);
  const embed = (data) => JSON.stringify(data).replaceAll('<', '\\u003c');
  const js = `const modules = ${embed(modules)};\nconst baseline = ${embed(await read('acceptance-baseline.md'))};\n` +
    'const points = new Map();\nfunction point(id,title,flow,states,edge,render){points.set(id,{id,title,flow:flow.split("|"),states:states.split("|"),edge,render})}\n' +
    [...code, await read('review.js')].join('\n;\n');
  return (await read('review.template.html'))
    .replace('/* REVIEW_CSS */', () => readCss)
    .replace('/* REVIEW_JS */', () => js.replace(/<\/script/gi, '<\\/script'));
}
const readCss = await read('review.css');
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const output = await build();
  const old = await read('prototype.html').catch(()=>'');
  if (old.includes('id="module-nav"')) await copyFile(here('prototype.html'), here('chapter.html'));
  await writeFile(here('prototype.html'), output);
  console.log(`Built standalone PRD review: ${Buffer.byteLength(output)} bytes`);
}
