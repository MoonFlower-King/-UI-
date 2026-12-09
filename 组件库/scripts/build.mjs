#!/usr/bin/env node
// 把 components/*.html 收录成 data/components.js，文档站（index.html）直接读取它。
// 用法：在仓库根目录 npm run build:ui
//
// 每个组件一个文件，开头是一段 HTML 注释包着的 JSON 元信息，后面是组件代码本身：
//   <!--
//   { "en": "Toast", "zh": "轻提示", "lead": "一句大白话解释", "prompt": "可以直接复制给 AI 的提示词",
//     "vague": ["可选：用户常说的模糊说法"], "terms": ["可选：相关专业词"], "episode": "可选：对应视频 EPxx" }
//   -->
//   <div>…</div>  <style>…</style>  <script>…</script>
//
// 组件属于哪个主题、在主题里的顺序，由 data/categories.json 决定。新组件要在那里登记。
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as admin from '../admin/pages.mjs';
import * as sites from '../sites/pages.mjs';
import * as resume from '../resume/cases.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const fail = (msg) => { console.error('✗ ' + msg); process.exit(1); };

const categories = read('data/categories.json');
const vague = read('data/vague-words.json');

const byId = new Map();
for (const file of readdirSync(join(ROOT, 'components')).filter((f) => f.endsWith('.html'))) {
  const raw = readFileSync(join(ROOT, 'components', file), 'utf8');
  const m = raw.match(/^\s*<!--([\s\S]*?)-->\s*/);
  if (!m) fail(`${file}：开头缺少 <!-- {元信息 JSON} --> 注释`);
  let meta;
  try { meta = JSON.parse(m[1]); } catch (e) { fail(`${file}：元信息不是合法 JSON（${e.message}）`); }
  const missing = ['en', 'zh', 'lead', 'prompt'].filter((k) => !meta[k]);
  if (missing.length) fail(`${file}：元信息缺少 ${missing.join('、')}`);
  delete meta.group;
  byId.set(basename(file, '.html'), { ...meta, code: raw.slice(m[0].length).trimEnd() + '\n' });
}

// 整页案例由「页面模板 × 风格」生成（不落成文件）：categories.json 里写 "generated": "admin" / "site" 的主题自动收进来
// - admin：管理后台（admin/）；site：个人网站（sites/），在网站上是单独的「个人网站」栏目（主题上写 "section": "site"）
// - resume：简历模板（resume/cases.mjs，风格在 assets/resume-styles.js），单独的「简历模板」栏目（"section": "resume"）
const GEN = {
  admin: { cases: admin.adminCases(), chunks: admin.sharedChunks, dir: 'admin/pages.mjs' },
  site: { cases: sites.siteCases(), chunks: sites.sharedChunks, dir: 'sites/pages.mjs' },
  resume: { cases: resume.resumeCases(), chunks: resume.sharedChunks, dir: 'resume/cases.mjs' },
};
for (const g of Object.values(GEN)) for (const c of g.cases) {
  if (byId.has(c.id)) fail(`生成的案例 ${c.id} 和其他组件重名`);
  const { id, cat, ...rest } = c;
  byId.set(id, rest);
}
for (const cat of categories) {
  if (!cat.generated) continue;
  const g = GEN[cat.generated];
  if (!g) fail(`categories.json：${cat.name} 的 generated 只能是 ${Object.keys(GEN).join(' / ')}`);
  cat.items = g.cases.filter((c) => c.cat === cat.id).map((c) => c.id);
  if (!cat.items.length) fail(`categories.json：${cat.name} 没有生成任何案例（检查 ${g.dir} 里页面的 cat）`);
}

const components = [];
for (const cat of categories) {
  for (const id of cat.items) {
    const c = byId.get(id);
    if (!c) fail(`categories.json：${cat.name} 里的 ${id} 找不到 components/${id}.html`);
    if (c.cat) fail(`categories.json：${id} 同时出现在 ${c.cat} 和 ${cat.id}`);
    c.cat = cat.id;
    components.push({ id, ...c });
  }
}
const orphan = [...byId].filter(([, c]) => !c.cat).map(([id]) => id);
if (orphan.length) fail(`这些组件没有在 categories.json 里登记：${orphan.join('、')}`);
for (const v of vague) for (const [, , id] of v.terms) if (id && !byId.has(id)) fail(`vague-words.json：找不到组件 ${id}`);

// 拆成三部分，组件再多打开也快：
// - data/components.js：全站检索用的元信息，另带首页首组组件的预览代码
// - data/text/<主题>.js：这个主题所有组件「发给 AI 的一句话」，很小；打开词条、复制提示词或查看篮子时加载
// - data/code/<主题>.js：每个主题一个文件，装这个主题所有组件的代码；滚到这个主题、或打开它的词条时才加载
// 另外 data/stats.js 只有组件总数，给图鉴首页显示用（不用为了一个数字下载整份索引）
// 用 .js 而不是 .json：双击 index.html（file://）时浏览器不允许 fetch 本地文件
const HEAD = '// 由 scripts/build.mjs 生成，不要手改。改组件请改 components/ 下的文件后重新运行 npm run build:ui。\n';
const cats = categories.map(({ items, generated: _, ...c }) => ({ ...c, count: items.length }));
const siteStyles = sites.siteStyles();
// 英文提示词只有详情页用得到，跟代码一起放进主题文件，首页索引不变大
// 目录最前面的组件随索引携带自己的预览代码，避免为首屏再下载整个主题。
const firstPreviewIds = categories[0].items.slice(0, 6);
const meta = components.map(({ code, promptEn, prompt, ...c }) =>
  firstPreviewIds.includes(c.id) ? { ...c, code } : c);
writeFileSync(join(ROOT, 'data/components.js'), `${HEAD}window.UI_KIT = ${JSON.stringify({ categories: cats, components: meta, vague, siteStyles })};\n`);
writeFileSync(join(ROOT, 'data/stats.js'), `${HEAD}window.UI_KIT_STATS = ${JSON.stringify({ components: components.length })};\n`);
// 图鉴只读取搜索元信息，预览代码和提示词继续复用下方按主题分发的文件。
const atlas = components.map(({ id, cat, zh, en, lead, canvas, vague, keywords, terms, style, layout }) =>
  ({ id, cat, zh, en, lead, canvas, ...(cat.startsWith('site-') ? { style, layout } : {}), keywords: [...(keywords || []), ...(vague || []), ...(terms || [])] }));
writeFileSync(join(ROOT, 'data/atlas.js'), `${HEAD}window.JY_ATLAS = ${JSON.stringify({ categories: cats.map(({ id, name }) => ({ id, name })), entries: atlas })};\n`);
const TEXT = join(ROOT, 'data/text');
rmSync(TEXT, { recursive: true, force: true });
mkdirSync(TEXT);
for (const cat of categories) {
  const text = Object.fromEntries(components.filter((c) => c.cat === cat.id).map((c) => [c.id, c.prompt]));
  writeFileSync(join(TEXT, `${cat.id}.js`), `${HEAD}window.JY_TEXT(${JSON.stringify(cat.id)}, ${JSON.stringify(text)});\n`);
}
const CODE = join(ROOT, 'data/code');
rmSync(CODE, { recursive: true, force: true });
mkdirSync(CODE);
for (const cat of categories) {
  const list = components.filter((c) => c.cat === cat.id);
  const code = Object.fromEntries(list.map((c) => [c.id, c.code]));
  const args = [cat.id, code];
  if (cat.generated) {
    // 生成的案例有大段相同代码：每段只存一份，代码里换成 \u0001编号\u0001，app.js 加载时还原
    const chunks = GEN[cat.generated].chunks();
    const used = new Set();
    for (const id in code) chunks.forEach((c, i) => {
      const parts = code[id].split(c);
      if (parts.length > 1) { used.add(i); code[id] = parts.join(`\u0001${i}\u0001`); }
    });
    // 这个主题用不到的共用代码（别的页面、别的风格）写成 null，编号不变，文件更小
    args.push(Object.fromEntries(list.map((c) => [c.id, c.promptEn])), chunks.map((c, i) => (used.has(i) ? c : null)));
  }
  writeFileSync(join(CODE, `${cat.id}.js`), `${HEAD}window.JY_CODE(${args.map((a) => JSON.stringify(a)).join(', ')});\n`);
}
const kb = (n) => `${Math.round(n / 1024)}KB`;
const biggest = Math.max(...categories.map((c) => statSync(join(CODE, `${c.id}.js`)).size));
console.log(`✓ ${categories.length} 个主题、${components.length} 个组件、${vague.length} 条“说不清”速查（首屏索引 ${kb(statSync(join(ROOT, 'data/components.js')).size)}，最大的主题代码 ${kb(biggest)}）`);
if (biggest > 400 * 1024) console.warn('! 有主题的代码超过 400KB，考虑把它拆成两个主题');
