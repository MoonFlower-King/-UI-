#!/usr/bin/env node
// 生成网站数据。用法：在仓库根目录 npm run build:site
//
// 输入（唯一来源，不在网站目录里另存副本）：
//   episodes.json                     每期元信息 [{ id, series_no, theme, title, type, keywords }]
//   ../EPxx 主题/主题 动画网页.html     该期 6 宫格动画页（纯 HTML + CSS），即视频素材本身
//   ../EPxx 主题/主题 发布文案.md       该期文案：正文（6 行大白话）与 Prompt 模板
// 输出（都是生成物，已在 .gitignore 里，不要提交）：
//   data/terms.js                     词条数据，首页直接读取
//   demos/<期>-<序号>.html             单个词条的演示页（首页用 iframe 嵌入）
//   episodes/<期>/index.html           整期动画页（首页「看整期动画」链接）
import { copyFileSync, existsSync, mkdtempSync, renameSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = join(ROOT, '..');
const episodes = JSON.parse(readFileSync(join(ROOT, 'episodes.json'), 'utf8'));

// 按编号找到仓库根目录的「EPxx 主题/」文件夹，再找其中以 suffix 结尾的文件
const epDirs = readdirSync(REPO, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
function epFile(id, suffix) {
  const matches = epDirs.filter((n) => n.startsWith(id + ' '));
  if (matches.length > 1) throw new Error(id + ' 对应多个素材目录');
  const [dir] = matches;
  if (!dir) throw new Error(`${id}：仓库根目录找不到「${id} 主题」文件夹`);
  const file = readdirSync(join(REPO, dir)).find((f) => f.endsWith(suffix));
  if (!file) throw new Error(`${id}：「${dir}」里找不到「… ${suffix}」`);
  return join(REPO, dir, file);
}

function extractCells(html, episode) {
  const cells = [];
  const open = /<div class="cell">/g;
  let start;
  while ((start = open.exec(html))) {
    const tags = /<\/?div\b[^>]*>/g;
    tags.lastIndex = open.lastIndex;
    let depth = 1;
    let tag;
    while (depth && (tag = tags.exec(html))) depth += tag[0].startsWith('</') ? -1 : 1;
    if (depth) throw new Error(episode + ' 的宫格标签没有闭合');
    cells.push(html.slice(start.index, tags.lastIndex));
    open.lastIndex = tags.lastIndex;
  }
  return cells;
}

function parsePost(md, episode) {
  const lines = new Map();
  const prompts = new Map();
  function add(map, name, value, field) {
    if (map.has(name)) throw new Error(episode + ' ' + name + ' 重复的' + field);
    map.set(name, value);
  }
  for (const m of md.matchAll(/^\d️?⃣[^\S\r\n]*([^，\r\n]+)，([^\r\n]+)$/gmu)) {
    const [say, example = ''] = m[2].split(/，(?=比如)/);
    add(lines, m[1].trim(), { say: say.trim(), example: example.trim() }, '解释');
  }
  for (const m of md.matchAll(/^\*\*\d+\.\s*([^（\r\n]+)（([^）\r\n]+)）\*\*[^\S\n]*\n>[^\S\r\n]*([^\r\n]+)/gm)) {
    add(prompts, m[1].trim(), { zh: m[2].trim(), text: m[3].trim() }, '提示词');
  }
  return { lines, prompts };
}

function demoShell(style, cell, title) {
  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style>
${style}
html,body { background:transparent }
body { display:block; margin:0; min-height:0; overflow:hidden }
#demo { width:456px; transform-origin:0 0 }
#demo .cell { display:block }
#demo .label-group { display:none }
#demo .sandbox { box-shadow:none; border:0; border-radius:0 }
html.rest #demo *, html.rest #demo *::before, html.rest #demo *::after { animation-play-state:paused !important }
@media(prefers-reduced-motion:reduce) {
  #demo *, #demo *::before, #demo *::after { animation-delay:-1.8s !important }
  html:not(.play) #demo *, html:not(.play) #demo *::before, html:not(.play) #demo *::after { animation-play-state:paused !important }
}
.playback { position:fixed; right:6px; bottom:6px; z-index:100; background:#fff; color:#222; border:1px solid #aaa; border-radius:12px; padding:4px 10px; font:12px system-ui }
html:not(.play) #demo *, html:not(.play) #demo *::before, html:not(.play) #demo *::after { animation-play-state:paused !important }
</style></head><body><div id="demo">${cell}</div><button class="playback" aria-pressed="false">播放动画</button>
<script>
const root = document.documentElement;
const demo = document.getElementById('demo');
new ResizeObserver(([entry]) => {
  const width = entry.contentRect.width;
  if (width > 0) demo.style.transform = 'scale(' + width / 456 + ')';
}).observe(root);
const playback = document.querySelector('.playback');
const setPlaying = play => {
  root.classList.toggle('play', play);
  playback.setAttribute('aria-pressed', String(play));
  playback.textContent = play ? '暂停动画' : '播放动画';
};
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
setPlaying(!reduced.matches);
reduced.addEventListener('change', () => setPlaying(!reduced.matches));
playback.onclick = () => setPlaying(!root.classList.contains('play'));
new IntersectionObserver(([entry]) => root.classList.toggle('rest', !entry.isIntersecting)).observe(document.querySelector('.sandbox'));
</script></body></html>\n`;
}

const KIT = join(ROOT, '..', '组件库', 'components');
const ALIAS = { 'Sticky': 'sticky-header', 'Hamburger Toggle': 'hamburger-menu' };
const kitId = (en) => ALIAS[en] ?? en.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function kitCode(en) {
  const id = kitId(en);
  let raw;
  try { raw = readFileSync(join(KIT, `${id}.html`), 'utf8'); } catch { throw new Error(`「${en}」在 组件库/components/ 里没有对应的 ${id}.html，请先在江月 UI 里补上这个组件`); }
  return { kit: id, code: raw.replace(/^\s*<!--[\s\S]*?-->\s*/, '').trimEnd() + '\n' };
}

function generate(stage) {
  const ids = new Set();
  const terms = [];
  mkdirSync(join(stage, 'demos'));
  mkdirSync(join(stage, 'data'));
  mkdirSync(join(stage, 'episodes'));
  for (const asset of ['logo.svg', 'catalog.css', 'rail.css', 'rail.js', 'showcase.js', 'showcase.css', 'featured.js', 'search-aliases.js']) copyFileSync(join(REPO, '组件库/assets', asset), join(stage, 'data', asset));
  for (const ep of episodes) {
    if (!/^EP\d+$/.test(ep.id) || ids.has(ep.id)) throw new Error('无效或重复的期号 ' + ep.id);
    ids.add(ep.id);
    const page = epFile(ep.id, '动画网页.html');
    mkdirSync(join(stage, 'episodes', ep.id));
    copyFileSync(page, join(stage, 'episodes', ep.id, 'index.html'));
    const html = readFileSync(page, 'utf8');
    const { lines, prompts } = parsePost(readFileSync(epFile(ep.id, '发布文案.md'), 'utf8').replace(/\r\n/g, '\n'), ep.id);
    const style = html.match(/<style>([\s\S]*?)<\/style>/)?.[1];
    if (!style) throw new Error(ep.id + ' 缺少演示样式');
    const cells = extractCells(html, ep.id);
    if (cells.length !== 6) throw new Error(ep.id + ' 应有 6 个宫格，实际 ' + cells.length);
    const names = new Set();
    cells.forEach((cell, i) => {
      const id = ep.id + '-' + (i + 1);
      const en = cell.match(/class="term-en">([^<]+)</)?.[1].trim();
      const zh = cell.match(/class="term-zh">([^<]+)</)?.[1].trim();
      if (!en || !zh || names.has(en)) throw new Error(id + ' 缺少中英文名或术语重复 ' + (en ?? ''));
      names.add(en);
      const line = lines.get(en);
      const prompt = prompts.get(en);
      if (!line?.say) throw new Error(ep.id + ' ' + en + ' 缺少解释');
      if (!prompt?.text) throw new Error(ep.id + ' ' + en + ' 缺少提示词');
      if (prompt.zh.replace(/\s/g, '') !== zh.replace(/\s/g, '')) throw new Error(id + ' ' + en + ' 中文名不一致');
      const demo = 'demos/' + id + '.html';
      writeFileSync(join(stage, demo), demoShell(style, cell, en + ' · ' + zh));
      terms.push({ id, episode: ep.id, en, zh, ...line, prompt: prompt.text, demo, ...kitCode(en) });
    });
    if (lines.size !== 6 || prompts.size !== 6) throw new Error(ep.id + ' 文案包含多余词条');
  }
  const aliases = JSON.parse(readFileSync(join(stage, 'data/search-aliases.js'), 'utf8').replace(/^window\.JY_SEARCH_ALIASES = /, '').trim().replace(/;$/, ''));
  for (const kit of Object.keys(aliases)) {
    if (!terms.some(term => term.kit === kit)) throw new Error('未知搜索别名目标 ' + kit);
  }
  const pickSource = readFileSync(join(stage, 'data/featured.js'), 'utf8');
  const picks = JSON.parse(pickSource.replace(/^window\.JY_FEATURED = /, '').trim().replace(/;$/, ''));
  const site = 'https://moonflower-king.github.io/-UI-/';
  const workIds = new Set();
  for (const { id, title, summary } of picks) {
    if (!/^[a-z0-9-]+$/.test(id) || workIds.has(id)) throw new Error('无效精选编号 ' + id);
    workIds.add(id);
    if (!existsSync(join(ROOT, 'assets/featured', id + '.png'))) throw new Error('缺少精选预览图 ' + id);
    const dir = join(stage, 'works', id);
    mkdirSync(dir, { recursive: true });
    const html = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
    writeFileSync(join(dir, 'index.html'), `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${html(title)} · 江月 UI</title>
<meta name="description" content="${html(summary)}"><meta property="og:title" content="${html(title)} · 江月 UI">
<meta property="og:description" content="${html(summary)}"><meta property="og:type" content="website">
<meta property="og:url" content="${site}works/${id}/"><meta property="og:image" content="${site}assets/featured/${id}.png">
<meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${site}works/${id}/">
<body><h1>${html(title)}</h1><p>${html(summary)}</p><a href="../../ui/index.html#${id}">打开实时效果与提示词</a>
<script>location.replace('../../ui/index.html#${id}')</script></body></html>`);
  }
  const data = { episodes, terms, aliases };
  writeFileSync(join(stage, 'data/terms.js'), 'window.GLOSSARY = ' + JSON.stringify(data) + ';\n');
  return { episodes: episodes.length, terms: terms.length };
}

function publish() {
  const lock = join(ROOT, '.catalog-build.lock');
  mkdirSync(lock);
  let stage;
  let preserveBackup = false;
  try {
    stage = mkdtempSync(join(ROOT, '.catalog-stage-'));
    const result = generate(stage);
    const targets = ['episodes', 'demos', 'data', 'works'];
    const changes = [];
    try {
      for (const name of targets) {
        const dest = join(ROOT, name);
        const backup = join(stage, 'backup-' + changes.length);
        const previous = existsSync(dest);
        if (previous) renameSync(dest, backup);
        const item = { dest, backup, previous, installed: false };
        changes.push(item);
        renameSync(join(stage, name), dest);
        item.installed = true;
      }
    } catch (error) {
      preserveBackup = true;
      for (const item of changes.reverse()) {
        if (item.installed) rmSync(item.dest, { recursive: true, force: true });
        if (item.previous) renameSync(item.backup, item.dest);
      }
      preserveBackup = false;
      throw error;
    }
    console.log('✓ ' + result.episodes + ' 期 / ' + result.terms + ' 个词条');
  } finally {
    if (stage && !preserveBackup) rmSync(stage, { recursive: true, force: true });
    rmSync(lock, { recursive: true, force: true });
  }
}

publish();
