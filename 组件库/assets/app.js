// 江月 UI 文档站。数据来自 data/components.js（npm run build:ui 生成）；$、esc、store、toast、copy、明暗切换在 assets/common.js。
// 路由：#home 首页（感觉翻译器）· #all 词典全部 · #cat-<主题> 单个主题 · #<组件 id> 词条详情
//       #sites 「个人网站」栏目 · #sites-<风格 id> 只看一种风格 · #resumes 「简历模板」栏目
//       （栏目里的主题在 categories.json 写了 "section"，栏目本身登记在下面的 SECTIONS）
// 搜索不占路由：按 / 或 Ctrl/⌘+K 打开搜索面板，手机上点底部「搜索」。
const { categories, components, vague, siteStyles = [] } = window.UI_KIT;
const featuredById = new Map(window.JY_FEATURED.map(item => [item.id, item]));
const byId = Object.fromEntries(components.map((c) => [c.id, c]));
const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
const inCat = (id) => components.filter((x) => x.cat === id);
// 词典和「个人网站」栏目分开展示：词典只列没写 section 的主题，栏目只列自己的主题；搜索两边都能搜到
// 加一个栏目：categories.json 的主题写上 "section": "<key>"，再在这里登记它的路由名（hash）、名字和量词
const SECTIONS = { site: { hash: 'sites', name: '个人网站', all: '全部页面' }, resume: { hash: 'resumes', name: '简历模板', all: '全部模板' } };
const dictCats = categories.filter((c) => !c.section);
const countOf = (cats) => cats.reduce((n, c) => n + c.count, 0);
for (const [k, s] of Object.entries(SECTIONS)) { s.key = k; s.cats = categories.filter((c) => c.section === k); s.n = countOf(s.cats); }
const siteCats = SECTIONS.site.cats, SITE_N = SECTIONS.site.n, resumeCats = SECTIONS.resume.cats;
const DICT_N = countOf(dictCats);
const secOf = (catId) => SECTIONS[catById[catId]?.section];
// 首页「个人网站」区块挑 6 个风格差异大的做展示
const RESUME_PICKS = ['resume-sidebar', 'resume-terminal', 'resume-jiangyue', 'resume-bento'];
const SITE_PICKS = ['site-home-jiangyue', 'site-portfolio-brutal', 'site-links-glass', 'site-blog-neon', 'site-photo-film', 'site-weekly-memphis'];
const shortName = (c) => (c.section ? c.name.split(' · ').pop() : c.name);
// 组件代码和「发给 AI 的一句话」按主题分文件（data/code/<主题>.js、data/text/<主题>.js），
// 用到哪个主题才加载哪个，组件再多首页也不变慢。用 <script> 而不是 fetch：双击 index.html（file://）时也能用。
const loads = {};
// 生成的「管理后台」案例：en 是英文提示词；chunks 是共用代码，数据里用 \u0001编号\u0001 代替，这里还原成完整代码
window.JY_CODE = (cat, map, en, chunks) => {
  for (const id in map) if (byId[id]) {
    byId[id].code = chunks ? map[id].replace(/\u0001(\d+)\u0001/g, (_, i) => chunks[i]) : map[id];
    if (en && en[id]) byId[id].promptEn = en[id];
  }
};
window.JY_TEXT = (cat, map) => { for (const id in map) if (byId[id]) byId[id].prompt = map[id]; };
function loadData(dir, cat) {
  const key = `${dir}/${cat}`;
  return loads[key] ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = `data/${key}.js${V}`;
    s.onload = ok;
    s.onerror = () => { delete loads[key]; s.remove(); no(new Error(key)); }; // 网络抖一下的话，下次用到再试
    document.head.append(s);
  });
}
// 预览只读取组件代码，详情页另外加载提示词。
const withCode = (c) => c.code != null ? Promise.resolve(c) : loadData('code', c.cat).then(() => c);
// 只要那句话（篮子、卡片上的「复制提示词」）：只加载很小的 text 文件
const withText = (ids) => Promise.all([...new Set(ids.map((id) => byId[id]).filter((c) => c.prompt == null).map((c) => c.cat))].map((cat) => loadData('text', cat)));
const feels = vague.map((v) => v.vague.split(/\s*\/\s*/)[0]);

// 组件预览底座：浅色画布、内容居中（组件代码都按浅色背景写）
// 预览 iframe 和外层页面是同源的：组件里的 focus() / scrollIntoView() 会顺带把外层页面也滚过去，
// 很多卡片同时在播时页面就会被拽来拽去（看着像「自己跳回上面」）。这里让它们只在预览框里生效。
function guard() {
  // 点 href="#..." 的链接会跳到锚点，同样会滚动外层页面；预览里不需要真的跳
  addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) e.preventDefault(); }, true);
  // 聚焦预览里的元素时，浏览器会连带把外层页面滚到这个 iframe；这里先记住外层位置，做完立刻还原（同一帧内，看不出来）
  const keep = (fn) => {
    let x, y; try { x = parent.scrollX; y = parent.scrollY; } catch { return fn(); }
    const r = fn(); if (parent.scrollX !== x || parent.scrollY !== y) parent.scrollTo(x, y); return r;
  };
  const busy = () => { try { const a = parent.document.activeElement; return a && a !== parent.document.body && a.tagName !== 'IFRAME'; } catch { return false; } };
  const focus = HTMLElement.prototype.focus, click = HTMLElement.prototype.click;
  HTMLElement.prototype.focus = function (o) {
    // 用户正在外层页面打字（比如搜索框）时，演示不能把焦点抢走
    if (!document.hasFocus() && busy()) return;
    keep(() => focus.call(this, Object.assign({}, o, { preventScroll: true })));
  };
  HTMLElement.prototype.click = function () { return keep(() => click.call(this)); }; // 点 label 也会顺带聚焦
  Element.prototype.scrollIntoView = function (o) {
    o = typeof o === 'object' && o ? o : { block: o === false ? 'end' : 'start' };
    let p = this.parentElement;
    while (p && p !== document.body && p !== document.documentElement && !(p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) p = p.parentElement;
    if (!p || p === document.body || p === document.documentElement) return;
    const a = this.getBoundingClientRect(), b = p.getBoundingClientRect();
    const at = (pos, s, d, len, box) => pos === 'center' ? s + d - (box - len) / 2 : pos === 'end' ? s + d - box + len
      : pos === 'nearest' ? (d < 0 ? s + d : d + len > box ? s + d + len - box : s) : s + d;
    p.scrollTo({ behavior: o.behavior === 'smooth' ? 'smooth' : 'auto',
      left: at(o.inline || 'nearest', p.scrollLeft, a.left - b.left, a.width, p.clientWidth),
      top: at(o.block || 'start', p.scrollTop, a.top - b.top, a.height, p.clientHeight) });
  };
}
const BASE = '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<style>html,body{height:100%}body{margin:0;min-height:100%;display:grid;place-items:safe center;background:#FAFAFA;color:#18181B;' +
  `font-family:-apple-system,BlinkMacSystemFont,"Inter","PingFang SC","Microsoft YaHei",sans-serif}</style><script>(${guard})()<\/script>\n`;

// 浮层（搜索面板、篮子）：打开时锁住页面滚动，点遮罩或按 Esc 关闭
let layerTrigger;
function openLayer(el) {
  layerTrigger = document.activeElement;
  el.hidden = false;
  document.body.style.overflow = 'hidden';
  $('#site-rail').inert = $('.shell').inert = true;
  el.querySelector('input,button')?.focus();
}
function closeLayers() {
  if (!$('.overlay:not([hidden])')) return;
  $$('.overlay').forEach(o => { o.hidden = true; });
  $('#site-rail').inert = $('.shell').inert = false;
  document.body.style.overflow = '';
  layerTrigger?.focus({ preventScroll:true });
}
document.addEventListener('keydown', event => {
  const layer = $('.overlay:not([hidden])');
  if (!layer || event.key !== 'Tab' || document.querySelector('dialog[open]')) return;
  const targets = [...layer.querySelectorAll('input,button,a[href],textarea')].filter(el => !el.disabled && el.getClientRects().length);
  const first = targets[0], last = targets.at(-1);
  if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
});
$$('.overlay').forEach((o) => o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('[data-close]')) closeLayers(); }));

/* ---------------- 提示词篮子 ---------------- */
let basket = store.get('jy-basket', []).filter((id) => byId[id]);
let basketDirty = true;
const inBasket = (id) => basket.includes(id);
function setBasket(next, bump) {
  basket = next; store.set('jy-basket', basket);
  $$('[data-basket-count]').forEach((b) => {
    b.textContent = basket.length; b.dataset.n = basket.length;
    if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  });
  $$('[data-add]').forEach(syncAddBtn);
  basketDirty = true;
  if (!$('#basket').hidden) renderBasket();
}
function toggleBasket(id) {
  const on = !inBasket(id);
  setBasket(on ? [...basket, id] : basket.filter((x) => x !== id), true);
  toast(on ? `已放进篮子：${byId[id].zh}` : `已从篮子拿出：${byId[id].zh}`);
}
function syncAddBtn(b) {
  const on = inBasket(b.dataset.add);
  b.setAttribute('aria-pressed', on);
  if (b.classList.contains('preview-action')) {
    b.title = on ? '从篮子移除' : '加入篮子';
    b.setAttribute('aria-label', `${b.title}：${byId[b.dataset.add].zh}`);
  } else b.textContent = on ? '✓ 已在篮子' : '+ 篮子';
}
const basketPrompt = () => basket.length
  ? '请按下面的要求修改界面：\n\n' + basket.map((id, i) => `${i + 1}. 【${byId[id].en} · ${byId[id].zh}】${byId[id].prompt}`).join('\n\n') : '';
function renderBasket() {
  // 篮子里有词的那句话还没下载（比如上次放进去的）：先显示「载入中」，下载完再画一遍
  const ready = basket.every((id) => byId[id].prompt != null);
  basketDirty = !ready;
  if (!ready) withText(basket).then(renderBasket, () => toast('网络不太好，提示词没加载出来，刷新试试'));
  $('#basket-list').innerHTML = basket.length
    ? basket.map((id) => `<li><span>${esc(byId[id].zh)}<small>${esc(byId[id].en)}</small></span><button class="icon-btn" data-remove="${id}" aria-label="移出 ${esc(byId[id].zh)}"><svg viewBox="0 0 20 20"><path d="m6 6 8 8M14 6l-8 8"/></svg></button></li>`).join('')
    : '<li class="basket-empty">篮子还是空的。在任意词条上点「+ 篮子」，挑好几个后回到这里一次复制。</li>';
  $('#basket-text').value = ready ? basketPrompt() : '正在载入提示词…';
  $('#basket-copy').disabled = !basket.length || !ready;
}
function openBasket() {
  openLayer($('#basket'));
  if (basketDirty) renderBasket();
}
$('#basket-btn').onclick = openBasket;
$('#basket-list').onclick = (e) => { const b = e.target.closest('[data-remove]'); if (b) toggleBasket(b.dataset.remove); };
$('#basket-clear').onclick = () => { setBasket([]); toast('篮子已清空'); };
$('#basket-copy').onclick = () => copy($('#basket-text').value, '整段提示词已复制');

/* ---------------- 词卡与自动演示预览 ---------------- */
// 每张卡片的预览分两层：
// 1. 底层「静态首帧」：把组件的 HTML + CSS（去掉脚本、暂停动画）直接画进卡片的 Shadow DOM，离屏幕还远就画好，
//    又轻又快，所以滚到哪都不会看到空白。
// 2. 上层「自动演示」iframe（assets/autoplay.js）：卡片进入屏幕才临时建一个 iframe，加载好后淡入盖住首帧；
//    滚出去就把 iframe 整个删掉（连同里面的网页），所以几百张卡片的页面也只有屏幕里那几个 iframe，省内存、省 CPU。
// 所有预览和网页共用一条主线程，所以 iframe 一次只启动一张、错开 60ms，离屏幕中心近的先开。
// 鼠标移进卡片：从头重播一遍；访客自己点一下就接管。系统开了「减少动态效果」就不自动演示。
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const canHover = matchMedia('(hover: hover)').matches;
const AUTO = window.JY_AUTOPLAY;
const tidy = (c) => c.code.replace(/\sautofocus\b/g, ''); // autofocus 同样会把外层页面滚过去
// 组件大小只需要量一次（measured），之后每轮重播不再重复测量，省下不少 CPU
const measured = new Set();
const doc = (c) => {
  if (!AUTO) return BASE + tidy(c);
  const fit = measured.has(c.id) || c.canvas ? '' : `(${AUTO.fit})();`;
  return calm.matches ? `${BASE}${tidy(c)}\n<script>${fit}<\/script>`
    : `${BASE}<script>(${AUTO.pre})()<\/script>\n${tidy(c)}\n<script>${fit}(${AUTO.post})()<\/script>`;
};

// 预览占满：组件按 560×350 的画布写，但很多只占中间一小块。量出实际大小后，把预览「视口」缩到刚好包住它，
// 再整体放大到卡片宽度，组件就占满预览框。每个组件只量一次，记在 fitCache 里。
const fitCache = {};
// 整页案例（元信息里写了 canvas，比如管理后台）按固定画布宽度缩放，不用量
const vwOf = (c) => c.canvas || fitCache[c.id];
function setFit(id, w, h) {
  if (!(w > 0) || byId[id].canvas) return;
  const need = Math.round(Math.min(560, Math.max(240, w * 1.1, h * 1.36 * 1.6)));
  if (fitCache[id] && need <= fitCache[id] + 2) return; // 只放宽、不收窄，避免来回跳
  fitCache[id] = Math.max(need, fitCache[id] || 0);
  $$(`.thumb[data-id="${id}"]`).forEach((t) => t.style.setProperty('--vw', fitCache[id]));
}
// 量 Shadow DOM 首帧里组件的实际大小（换算回预览视口里的像素）
function measurePoster(id, host, root) {
  if (byId[id].canvas) return;
  const o = host.getBoundingClientRect(), vw = fitCache[id] || 560, k = o.width / vw, W = vw, H = vw / 1.6;
  if (!(k > 0)) return;
  let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
  root.querySelectorAll('*').forEach((el) => {
    if (el.tagName === 'STYLE') return;
    const q = el.getBoundingClientRect(), x = (q.left - o.left) / k, y = (q.top - o.top) / k, w = q.width / k, h = q.height / k;
    if (w < 2 || h < 2 || x + w <= -W || y + h <= -H || x >= 2 * W || y >= 2 * H || (w >= W - 1 && h >= H - 1)) return;
    const cs = getComputedStyle(el); if (cs.opacity === '0' || cs.visibility === 'hidden') return;
    l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + w); b = Math.max(b, y + h);
  });
  if (r > l) setFit(id, Math.max(r - W / 2, W / 2 - l) * 2, Math.max(b - H / 2, H / 2 - t) * 2);
}

// 静态首帧：:root / html / body 上的样式改挂到 Shadow DOM 的宿主上
const POSTER_CSS = ':host{all:initial;display:grid;place-items:safe center;width:100%;height:100%;background:#FAFAFA;color:#18181B;' +
  'font-family:-apple-system,BlinkMacSystemFont,"Inter","PingFang SC","Microsoft YaHei",sans-serif;overflow:hidden}' +
  '*,*::before,*::after{animation-play-state:paused!important;transition:none!important}';
function paintPoster(t) {
  const c = byId[t.dataset.id], host = t.querySelector('.poster');
  if (!host || host.shadowRoot) return;
  if (c.code == null) { withCode(c).then(() => t.isConnected && paintPoster(t), () => {}); return; }
  const html = c.code.replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/(^|[\s,}>])(:root|html|body)(?=\s*[{,.:#\[\s])/g, '$1:host');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${POSTER_CSS}</style>${html}`;
  // 入场动画（只播一次的）直接跳到最后一帧，否则暂停在第 0 帧时元素还是透明的，卡片看着像空白或半透明
  if (root.getAnimations) root.getAnimations().forEach((a) => {
    const end = a.effect && a.effect.getComputedTiming().endTime;
    if (isFinite(end)) a.currentTime = end;
  });
  t.classList.add('ready');
  // 首帧画好就顺手量一下组件大小，预览立刻按实际大小放大；放大后可能换行变高，下一帧再量一次确认装得下
  measurePoster(c.id, host, root);
}
// 首帧：屏幕里的立刻画，屏幕外（提前 600px）的在浏览器空闲时分批画，不和滚动抢主线程
const posterQueue = new Set();
const idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 32));
let painting = false;
function paintSome(deadline) {
  // 每批至少画 2 张：页面一直有动画时浏览器几乎没有「空闲」，只等空闲会让首帧永远排不上
  let n = 0;
  for (const t of posterQueue) {
    if (n >= 2 && (n >= 6 || deadline.timeRemaining() < 4)) break;
    posterQueue.delete(t); n++; if (t.isConnected) paintPoster(t);
  }
  posterQueue.size ? idle(paintSome, { timeout: 200 }) : (painting = false);
}
const posters = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  posters.unobserve(e.target);
  // 已经在屏幕里的立刻画；还在屏幕外的（提前 600px）排队，空闲时分批画
  const r = e.boundingClientRect;
  if (r.bottom > 0 && r.top < innerHeight) { posterQueue.delete(e.target); paintPoster(e.target); return; }
  posterQueue.add(e.target);
  if (!painting) { painting = true; idle(paintSome, { timeout: 200 }); }
}), { rootMargin: '600px 0px' });

// 屏幕里看得到的卡片全部一起播放、一直循环（作者明确要求，不要设上限），滑出屏幕的立刻停掉、换回静态首帧。
// 新进屏幕的卡片按离屏幕中心由近到远、每隔一小会儿开一张，避免一下子全挤在同一帧里卡住。
// 下面的 t 都是卡片里的 .thumb，播放时 t.frame 是临时建的 iframe。
const inView = new Set(), playing = new Set(), queue = new Set();
let pumping = false, hovered = null, pickTimer;
function frameOf(t) {
  if (t.frame) return t.frame;
  const f = t.frame = document.createElement('iframe');
  f.className = 'swap'; f.tabIndex = -1; f.title = `${byId[t.dataset.id].zh} 预览`;
  f.addEventListener('load', () => { if (f.srcdoc) { f.classList.remove('swap'); f.dataset.live = 1; } });
  t.append(f);
  return f;
}
const swap = (t, fade) => withCode(byId[t.dataset.id]).then((c) => {
  if (!playing.has(t)) return;
  const f = frameOf(t);
  if (t.closest('.paper-mount')) {
    f.srcdoc = BASE + c.code + '<style>.cv-desk .cv-bar{display:none}.cv-desk{padding:0;min-height:0;background:transparent}</style>';
    return;
  }
  if (!fade) { f.srcdoc = doc(c); return; }
  f.classList.add('swap');
  setTimeout(() => { if (playing.has(t) && t.frame === f) f.srcdoc = doc(c); }, 180);
}, () => {});
function pump() {
  const t = queue.values().next().value;
  if (!t) { pumping = false; return; }
  queue.delete(t); pumping = true; if (playing.has(t)) swap(t, t.frame?.dataset.live);
  setTimeout(pump, 60);
}
const load = (t, now) => { queue.delete(t); if (now) swap(t, true); else { queue.add(t); if (!pumping) pump(); } };
const stop = (t) => { playing.delete(t); queue.delete(t); if (t.frame) { t.frame.remove(); t.frame = null; } };
function pick() {
  const mid = innerHeight / 2;
  const dist = (t) => { const r = t.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - mid) + Math.abs(r.left + r.width / 2 - innerWidth / 2) / 4; };
  const want = new Set([...inView].filter((t) => t.isConnected).sort((x, y) => dist(x) - dist(y)));
  if (hovered?.isConnected) want.add(hovered);
  playing.forEach((t) => { if (!want.has(t)) stop(t); });
  want.forEach((t) => { if (!playing.has(t)) { playing.add(t); load(t); } });
}
const repick = () => { clearTimeout(pickTimer); pickTimer = setTimeout(pick, 100); };
addEventListener('scroll', repick, { passive: true });
const watch = new IntersectionObserver((entries) => {
  // 露出一半以上才播放：被屏幕边缘切掉大半的卡片先显示静态首帧，一露出来就开始动
  entries.forEach((e) => { if (e.intersectionRatio >= .5) inView.add(e.target); else { inView.delete(e.target); if (playing.has(e.target)) stop(e.target); } });
  repick();
}, { threshold: [0, .5] });
addEventListener('message', (e) => {
  const t = [...playing].find((x) => x.frame?.contentWindow === e.source);
  if (!t) return;
  if (e.data === 'jy-replay') load(t);
  else if (e.data?.jyFit) { measured.add(t.dataset.id); setFit(t.dataset.id, ...e.data.jyFit); }
});
const fit = new ResizeObserver((entries) => entries.forEach((e) => e.target.style.setProperty('--tw', e.contentRect.width)));
const actionIcon = (path) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${path}"/></svg>`;
const copyIcon = actionIcon('M7 7h10v10H7zM13 7V3H3v10h4');
const basketIcon = actionIcon('M3 8h14l-2 8H5z M6 8l4-5 4 5');
function card(c, { showType = false } = {}) {
  const paper = Boolean(c.editor);
  const section = secOf(c.cat);
  const label = showType ? 0 : -1;
  const cardTitle = (text) => paper ? text.split(' · ').slice(1).join(' · ') : section ? text.split(' · ').at(label) : text;
  const title = cardTitle(c.zh), english = cardTitle(c.en);
  return `<article class="card catalog-item preview-card"><div class="mount${paper ? ' paper-mount' : ''}">
    <div class="thumb" data-id="${c.id}"${vwOf(c) ? ` style="--vw:${vwOf(c)}"` : ''}><div class="poster" aria-hidden="true"></div>
    <span class="live">点一下，换你来玩</span></div>${paper ? `<a class="paper-link" href="#${c.id}" aria-label="放大查看${esc(c.zh)}" tabindex="-1"></a>` : ''}</div>
    <div class="card-body"><h3 class="card-title"><a href="#${c.id}" title="${esc(c.lead)}">${esc(title)}</a><small title="${esc(c.en)}">${esc(english)}</small></h3>
      <div class="card-actions"><button class="preview-action" type="button" data-copy="${c.id}" title="复制提示词" aria-label="复制提示词：${esc(c.zh)}">${copyIcon}</button><button class="preview-action" type="button" data-add="${c.id}">${basketIcon}</button></div></div>
    ${paper ? `<a class="glass-btn use-template" href="${esc(c.editor)}">用这套填写</a>` : ''}
  </article>`;
}
// 换页时上一页的卡片都被删掉了，把它们从播放名单里清出去
function forget() { [...inView].forEach((t) => { if (!t.isConnected) inView.delete(t); }); [...playing].forEach((t) => { if (!t.isConnected) stop(t); }); }
function hydrate(root) {
  forget();
  $$('.thumb', root).forEach((t) => {
    const cardEl = t.closest('.card');
    fit.observe(t); posters.observe(t); watch.observe(t);
    if (canHover && !t.closest('.paper-mount')) {
      cardEl.addEventListener('mouseenter', () => { hovered = t; if (!playing.has(t)) { playing.add(t); pick(); } load(t, true); });
      cardEl.addEventListener('mouseleave', () => { if (hovered === t) hovered = null; let stopped = false; try { stopped = t.frame.contentWindow.__jyStop; } catch {} if (stopped && playing.has(t)) load(t); repick(); });
    }
  });
  $$('[data-add]', root).forEach(syncAddBtn);
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('.browse .card-title a, .browse .paper-link');
  if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey)
    history.replaceState({ ...history.state, fromCard: link.hash.slice(1) }, '');
  const c = e.target.closest('[data-copy]');
  if (c) { const it = byId[c.dataset.copy]; it.prompt != null ? copy(it.prompt) : withText([it.id]).then(() => copy(it.prompt), () => toast('网络不太好，提示词没加载出来，刷新试试')); }
  const a = e.target.closest('[data-add]'); if (a) toggleBasket(a.dataset.add);
  if (e.target.closest('[data-translate]')) closeLayers();
  if (e.target.closest('[data-open-basket]')) openBasket();
});

/* ---------------- 搜索 ---------------- */
function score(c, f) {
  const zh = c.zh.toLowerCase(), en = c.en.toLowerCase();
  if (window.JY_SEARCH_ALIASES[c.id]?.some(alias => alias.includes(f))) return 90;
  if (zh === f || en === f) return 100;
  if (zh.startsWith(f) || en.startsWith(f)) return 80;
  if (zh.includes(f) || en.includes(f)) return 60;
  if ((c.episode || '').toLowerCase() === f) return 50;
  if ([...(c.keywords || []), ...(c.vague || []), ...(c.terms || [])].join(' ').toLowerCase().includes(f)) return 40;
  if (catById[c.cat].name.includes(f)) return 30;
  return c.lead.toLowerCase().includes(f) ? 20 : 0;
}
function search(q) {
  const f = q.trim().toLowerCase(); if (!f) return [];
  return components.map((c) => [score(c, f), c]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).map(([, c]) => c);
}
function findFeel(q) {
  q = q.trim(); if (!q) return [];
  return vague.filter((v) => v.vague.includes(q) || v.vague.split(/\s*\/\s*/).some((p) => q.includes(p)));
}

/* ---------------- 搜索面板 ---------------- */
let hits = [], sel = 0;
function openSearch() { openLayer($('#palette')); $('#q').value = ''; renderResults(); $('#q').focus(); }
function renderResults() {
  const q = $('#q').value.trim();
  const feelHits = q ? findFeel(q) : vague.slice(0, 5);
  const termHits = q ? search(q).slice(0, 30) : [];
  hits = [...feelHits.map((v) => ({ feel: v.vague.split(/\s*\/\s*/)[0], v })), ...(q ? termHits.map((c) => ({ c })) : categories.map((cat) => ({ cat })))];
  sel = 0;
  let i = 0;
  const row = (h) => {
    const n = i++;
    if (h.v) return `<div class="result feel" role="option" data-i="${n}"><span class="ico">感</span><div><b>“${esc(h.feel)}”</b><span>翻译成：${h.v.terms.map((t) => esc(t[1])).join('、')}</span></div></div>`;
    if (h.cat) return `<div class="result" role="option" data-i="${n}"><span class="ico">${esc(h.cat.name[0])}</span><div><b>${esc(h.cat.name)}<small>${h.cat.count} 个词</small></b><span>${esc(h.cat.intro)}</span></div></div>`;
    return `<div class="result" role="option" data-i="${n}"><span class="ico">${esc(h.c.zh[0])}</span><div><b>${esc(h.c.zh)}<small>${esc(h.c.en)}</small></b><span>${esc(h.c.lead)}</span></div></div>`;
  };
  const feelRows = hits.filter((h) => h.v), rest = hits.filter((h) => !h.v);
  $('#results').innerHTML = !hits.length
    ? `<div class="none">没找到“${esc(q)}”。<a href="#home?feel=${encodeURIComponent(q)}" data-translate>带这句话去感觉翻译</a></div>`
    : (feelRows.length ? `<h4>${q ? '像是在说这种感觉' : '常见的说不清'}</h4>${feelRows.map(row).join('')}` : '') +
      (rest.length ? `<h4>${q ? `术语 · ${termHits.length} 个` : '按主题翻'}</h4>${rest.map(row).join('')}` : '');
  markSel();
}
function markSel() {
  $$('#results .result').forEach((r) => r.setAttribute('aria-selected', +r.dataset.i === sel));
  $(`#results [data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' });
}
function choose(i) {
  const h = hits[i]; if (!h) return;
  closeLayers();
  if (h.v) { pendingFeel = h.feel; if (location.hash === '#home') route(); else location.hash = 'home'; }
  else location.hash = h.cat ? 'cat-' + h.cat.id : h.c.id;
}
$('#q').addEventListener('input', renderResults);
$('#q').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(hits.length, 1); markSel(); }
  if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
});
$('#results').addEventListener('click', (e) => { const r = e.target.closest('.result'); if (r) choose(+r.dataset.i); });
$('#results').addEventListener('mousemove', (e) => { const r = e.target.closest('.result'); if (r && +r.dataset.i !== sel) { sel = +r.dataset.i; markSel(); } });
$('#search-btn').onclick = openSearch;

/* ---------------- 侧边目录（桌面） ---------------- */
function renderSide(here, curCat) {
  const cur = (h) => (h === here ? ' aria-current="page"' : '');
  const sec = secOf(curCat) || Object.values(SECTIONS).find((s) => here === s.hash || here.startsWith(s.hash + '-')), cats = sec ? sec.cats : dictCats;
  $('#side').innerHTML = (sec
    ? `<div class="side-label">${sec.name} · ${sec.n} 版</div><a href="#${sec.hash}"${cur(sec.hash)}>${sec.all}<span class="n">${sec.n}</span></a>`
    : `<div class="side-label">词典 · ${DICT_N} 个词</div><a href="#all"${cur('all')}>全部主题<span class="n">${DICT_N}</span></a>`) +
    cats.map((c) => `<a href="#cat-${c.id}"${cur('cat-' + c.id)}>${esc(shortName(c))}<span class="n">${c.count}</span></a>` +
      (c.id === curCat ? `<div class="sub">${inCat(c.id).map((x) => `<a href="#${x.id}"${cur(x.id)}>${esc(x.zh)}</a>`).join('')}</div>` : '')).join('');
}

/* ---------------- 页面：首页（感觉翻译器） ---------------- */
let pendingFeel = null;
function renderAnswer(q) {
  $$('.chips .chip').forEach((b) => b.setAttribute('aria-pressed', b.textContent === q.trim()));
  const box = $('#answer'); q = q.trim();
  if (!q) { box.innerHTML = ''; return; }
  const v = findFeel(q)[0];
  if (!v) {
    const list = search(q).slice(0, 8);
    box.innerHTML = list.length
      ? `<div class="answer-card"><div class="answer-head"><h3>和“${esc(q)}”有关的词</h3></div><p class="answer-why">没找到完全对应的感觉，这些词可能是你要的。</p><div class="grid preview-grid">${list.map(card).join('')}</div></div>`
      : '<div class="empty">没找到对应的词。换个说法试试，比如“不高级”“太乱”“点了没反应”。</div>';
    hydrate(box); return;
  }
  const ids = v.terms.map((t) => t[2]).filter((id) => byId[id]);
  const textOnly = v.terms.filter(([, , id]) => !byId[id]);
  box.innerHTML = `<div class="answer-card">
    <div class="answer-head"><s>“${esc(q)}”</s><h3>换成这些词，AI 就懂了</h3></div>
    <p class="answer-why">${esc(v.why)}</p>
    ${textOnly.length ? `<div class="term-pills">${textOnly.map(([en, zh]) => `<span class="term-pill">${esc(zh)}<small>${esc(en)}</small></span>`).join('')}</div>` : ''}
    <div class="grid preview-grid">${ids.map((id) => card(byId[id])).join('')}</div>
    <div class="say-this"><span class="label">直接发给 AI 的一段话</span><p>${esc(v.prompt)}</p>
      <div class="row"><button class="btn primary" id="copy-answer">复制这段话</button>${ids.length ? `<button class="btn" id="add-all">这 ${ids.length} 个词都放进篮子</button>` : ''}</div></div>
    </div>`;
  hydrate(box);
  $('#copy-answer').onclick = () => copy(v.prompt);
  const all = $('#add-all');
  if (all) all.onclick = () => { setBasket([...new Set([...basket, ...ids])], true); toast(`已放进篮子，现在一共 ${basket.length} 个词`); };
}
function renderHome() {
  const epItems = components.filter((c) => c.episode);
  $('#main').innerHTML = `
  <section class="hero" id="translator">
    <h1 class="h1">感觉翻译器</h1>
    <p class="lead">输入你对界面的感觉，找到对应的设计术语和可以发给 AI 的提示词。</p>
    <div class="feel-box">
      <label class="feel-input"><span>我觉得界面</span><input id="feel" placeholder="不高级、太乱、点了没反应…" autocomplete="off" enterkeyhint="search"></label>
      <div class="chips">${feels.map((f) => `<button type="button" class="chip">${esc(f)}</button>`).join('')}</div>
    </div>
    <div class="answer" id="answer"></div>
  </section>

  ${epItems.length ? `<section class="section">
    <div class="section-head"><div><h2 class="h2">视频里讲过的词</h2><p>刷到「给AI描述UI」系列来的？视频同款都在这里。</p></div></div>
    <div class="grid preview-grid">${epItems.slice(0, 8).map(card).join('')}</div>
  </section>` : ''}

  <section class="section">
    <div class="section-head"><div><h2 class="h2">按主题翻</h2><p>${dictCats.length} 个主题、${DICT_N} 个词，从布局、配色到动效和体验。</p></div><a class="more" href="#all">看全部 →</a></div>
    <div class="cat-grid">${dictCats.map((c) => `<a class="cat-tile" href="#cat-${c.id}"><h3>${esc(c.name)}<span>${c.count}</span></h3><p>${esc(c.intro)}</p>
      <div class="names">${inCat(c.id).slice(0, 4).map((x) => esc(x.zh)).join(' · ')}</div></a>`).join('')}</div>
  </section>

  ${siteCats.length ? `<section class="section">
    <div class="section-head"><div><h2 class="h2">个人网站风格 · ${SITE_N} 版</h2><p>博客、作品集、简历、链接页……${siteCats.length} 种页面 × ${siteStyles.length} 种风格，每版都能直接玩，附中英文提示词。</p></div><a class="more" href="#sites">进入栏目 →</a></div>
    <div class="grid preview-grid">${SITE_PICKS.filter((id) => byId[id]).map((id) => card(byId[id])).join('')}</div>
  </section>` : ''}

  ${resumeCats.length ? `<section class="section">
    <div class="section-head"><div><h2 class="h2">简历模板 · ${SECTIONS.resume.n} 套</h2><p>极简、双栏、时间轴、暗色、终端……中英文两版，能直接打印成 PDF，也能在线填上自己的内容。</p></div><a class="more" href="#resumes">进入栏目 →</a></div>
    <div class="grid preview-grid">${RESUME_PICKS.filter((id) => byId[id]).map((id) => card(byId[id])).join('')}</div>
  </section>` : ''}

  <section class="section">
    <div class="section-head"><div><h2 class="h2">三步用法</h2></div></div>
    <div class="steps"><div><b>找到那个词</b><span>在上面说出感觉，或者按主题翻、按 / 搜索</span></div>
      <div><b>看真实效果</b><span>每个词都有能点、能动的预览，确认就是你想要的</span></div>
      <div><b>复制给 AI</b><span>复制一句提示词；要改好几处就放进篮子，拼成一整段再发</span></div></div>
  </section>
  ${foot()}`;
  const feel = $('#feel');
  let timer;
  feel.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => renderAnswer(feel.value), 180); });
  feel.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(timer); renderAnswer(feel.value); } });
  $('.chips').onclick = (e) => { const b = e.target.closest('.chip'); if (b) { feel.value = b.textContent; renderAnswer(feel.value); } };
  hydrate($('#main'));
  feel.value = pendingFeel || feels[0]; renderAnswer(feel.value);
  pendingFeel = null;
  document.title = '江月 UI · 给 AI 描述界面的词典';
}
const foot = () => `<footer class="site-foot"><span>江月 UI 设计 · MIT 开源</span><a href="../">UI 提示词图鉴</a><a href="https://github.com/MoonFlower-King/-UI-">GitHub</a><span>内容来自短视频系列「给AI描述UI的6个词」</span></footer>`;

/* ---------------- 页面：词典（全部 / 单个主题） ---------------- */
function filterBar(curId, sec) {
  const cats = sec ? sec.cats : dictCats, all = sec ? sec.hash : 'all';
  return `<nav class="filter" aria-label="按主题筛选"><a href="#${all}"${curId ? '' : ' aria-current="page"'}>全部<small>${sec ? sec.n : DICT_N}</small></a>` +
    cats.map((c) => `<a href="#cat-${c.id}"${c.id === curId ? ' aria-current="page"' : ''}>${esc(shortName(c))}<small>${c.count}</small></a>`).join('') + '</nav>';
}
const lazyGrids = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && lazyGrids.fill(e.target)), { rootMargin: '1600px 0px' });
// 按主题分组的长列表（词典全部、个人网站全部）：每组先放等高的空格子，快滚到时（提前约两屏）才真正生成卡片
function groupedList(cats) {
  return cats.map((c) => `<section class="group"><div class="group-head"><h2>${esc(shortName(c))}</h2><p>${esc(c.intro)}</p><a href="#cat-${c.id}">只看这个主题</a></div>
      <div class="grid preview-grid" data-lazy="${c.id}"></div></section>`).join('');
}
function fillLazy(listFor = inCat) {
  const grids = $$('[data-lazy]');
  grids.forEach((g) => {
    const category = catById[g.dataset.lazy];
    const style = getComputedStyle(g);
    const columns = Number(style.getPropertyValue('--preview-columns'));
    const gap = parseFloat(style.rowGap);
    const cardWidth = (g.clientWidth - gap * (columns - 1)) / columns;
    const rows = Math.ceil(listFor(category.id).length / columns);
    const captionHeight = category.section === 'resume' ? 106 : 68;
    g.style.minHeight = rows * ((cardWidth - 16) / 1.6 + captionHeight + gap) - gap + 'px';
  });
  const fill = (g) => { lazyGrids.unobserve(g); g.innerHTML = listFor(g.dataset.lazy).map(card).join(''); g.style.minHeight = ''; hydrate(g); };
  lazyGrids.disconnect();
  if (grids.length) fill(grids.shift());
  grids.forEach((g) => lazyGrids.observe(g));
  lazyGrids.fill = fill;
}
function renderAll() {
  $('#main').innerHTML = `<header class="page-head"><h1 class="h1">界面组件词典</h1>
    <p class="lead">${dictCats.length} 个主题，${DICT_N} 个界面术语与案例。看实时预览，打开词条取代码，或复制提示词给 AI。</p></header>
    ${filterBar()}
    ${groupedList(dictCats)}${foot()}`;
  fillLazy();
  document.title = '词典 · 江月 UI';
}
// 「个人网站」栏目：按页面分组看全部，或者用风格条只看一种风格（同一风格的几种页面拼起来就是一整套个人站）
function renderSites(styleId) {
  const st = siteStyles.find((x) => x.id === styleId);
  const list = st ? components.filter((c) => c.style === st.id) : [];
  $('#main').innerHTML = `<header class="page-head"><div class="crumb"><a href="#sites">个人网站</a>${st ? ` / ${esc(st.zh)}` : ''}</div>
      <h1 class="h1">${st ? esc(st.zh) : '个人网站风格'}</h1>
      <p class="lead">${st ? `「${esc(st.zh)}」风格的 ${list.length} 种页面，拼起来就是一整套个人网站。每个都能直接玩，复制中文或英文提示词给 AI 就能做出同款。`
        : `${siteCats.length} 种页面，${siteStyles.length} 种风格，共 ${SITE_N} 个可交互的网站案例。`}</p></header>
    ${filterBar('', SECTIONS.site)}
    <nav class="style-bar" aria-label="按风格看"><span>按风格看</span>${siteStyles.map((x) => `<a href="#sites-${x.id}"${x.id === styleId ? ' aria-current="page"' : ''}>${esc(x.zh)}</a>`).join('')}</nav>
    ${st ? `<div class="grid preview-grid">${list.map(c => card(c, { showType: true })).join('')}</div>` : groupedList(siteCats)}${foot()}`;
  if (st) hydrate($('#main')); else fillLazy();
  document.title = `${st ? st.zh + ' · ' : ''}个人网站风格 · 江月 UI`;
}
const crumbRoot = (sec) => (sec ? `<a href="#${sec.hash}">${sec.name}</a>` : '<a href="#all">词典</a>');
// 简历目录和编辑器共用模板编号，筛选沿用分类路由。
function renderResumes(query) {
  const sec = SECTIONS.resume;
  $('#main').innerHTML = `<header class="page-head"><div class="crumb"><a href="#resumes">简历模板</a></div>
      <h1 class="h1">简历模板</h1>
      <p class="lead">${sec.n} 套中英文 A4 版式，按投递场景挑选，可在线填写并导出 PDF。</p>
      <a class="resume-draft" href="resume.html">打开简历编辑器 ↗</a></header>
    ${filterBar('', sec)}
    <div class="resume-search">
      <input id="resume-q" type="search" placeholder="搜索岗位或版式，如前端、作品集、双栏" aria-label="搜索简历模板">
      <span id="resume-results" role="status"></span>
    </div>
    <div id="resume-list"></div>${foot()}`;
  const input = $('#resume-q');
  const setResults = () => {
    const q = input.value.trim().toLowerCase();
    const matching = new Map(sec.cats.map(cat => [cat.id, inCat(cat.id).filter(c => !q || score(c, q))]));
    const cats = sec.cats.filter(cat => matching.get(cat.id).length);
    const total = cats.reduce((n, cat) => n + matching.get(cat.id).length, 0);
    $('#resume-results').textContent = q ? `找到 ${total} 套` : '';
    $('#resume-list').innerHTML = cats.length ? groupedList(cats) : '<p class="resume-empty">没有匹配的模板，试试岗位名称或版式。</p>';
    fillLazy(id => matching.get(id));
  };
  input.value = new URLSearchParams(query).get('q') || '';
  input.addEventListener('input', () => {
    const q = input.value.trim();
    history.replaceState(history.state, '', q ? `#resumes?${new URLSearchParams({ q })}` : '#resumes');
    setResults();
  });
  setResults();
  document.title = '简历模板 · 江月 UI';
}
function renderCategory(cat) {
  const list = inCat(cat.id);
  const sec = SECTIONS[cat.section];
  $('#main').innerHTML = `<header class="page-head"><div class="crumb">${crumbRoot(sec)} / ${esc(shortName(cat))}</div><h1 class="h1">${esc(cat.name)}</h1><p class="lead">${esc(cat.intro)}</p></header>
    ${filterBar(cat.id, sec)}<div class="grid preview-grid">${list.map(card).join('')}</div>${foot()}`;
  hydrate($('#main'));
  $('.filter [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  document.title = `${cat.name} · 江月 UI`;
}

/* ---------------- 页面：词条详情 ---------------- */
function renderDetail(c) {
  const cat = catById[c.cat], sibs = inCat(c.cat), i = sibs.indexOf(c);
  const sec = SECTIONS[cat.section], peers = sec ? sec.cats : dictCats, nextCat = peers[(peers.indexOf(cat) + 1) % peers.length];
  const prev = sibs[i - 1], next = sibs[i + 1];
  $('#main').innerHTML = `<div class="detail">
  <div>
    <header class="detail-head">
      <div class="crumb">${crumbRoot(sec)} / <a href="#cat-${cat.id}">${esc(shortName(cat))}</a>${c.style ? ` / <a href="#sites-${c.style}">同风格整套</a>` : ''}${c.episode ? `<span class="episode">视频 ${esc(c.episode)}</span>` : ''}</div>
      <h1>${esc(c.zh)}<span>${esc(c.en)}</span></h1>
      <p class="lead">${esc(c.lead)}</p>
      ${c.vague ? `<div class="swap">别再说 ${c.vague.map((v) => `<s>${esc(v)}</s>`).join('')}<i>→</i>换成 ${(c.terms || [c.en]).map((t) => `<b>${esc(t)}</b>`).join('')}</div>` : ''}
    </header>
    <div class="viewer">
      <div class="toolbar">
        <div class="seg" role="group" aria-label="视图"><button id="v-preview" aria-pressed="true">效果</button><button id="v-code" aria-pressed="false">代码</button></div>
        <div class="seg" role="group" aria-label="预览宽度" id="devices"><button data-d="desktop" aria-pressed="true">桌面</button><button data-d="tablet" aria-pressed="false">平板</button><button data-d="phone" aria-pressed="false">手机</button></div>
        <div class="end"><button class="btn sm ghost" id="replay">↻ 重播</button></div>
      </div>
      <div class="stage${c.canvas ? ' wide' : ''}" id="stage" data-device="desktop"><div class="frame"><iframe id="preview" title="${esc(c.zh)} 实时预览"></iframe></div></div>
      <pre class="code" id="code" hidden></pre>
    </div>
  </div>
  <aside class="panel">
    <section class="ask${c.promptEn ? ' long' : ''}"><h2>发给 AI 的一句话</h2><p>${esc(c.prompt)}</p>
      <button class="btn primary lg block" data-copy="${c.id}">复制这句话</button>
      <div class="row"><button class="btn add-btn" data-add="${c.id}"></button><button class="btn" id="copy-code">复制代码</button><button class="btn" id="copy-link">分享链接</button></div>
      ${c.editor ? `<a class="btn block" href="${esc(c.editor)}">用这套模板在线填写 →</a>` : ''}
      ${c.promptEn ? `<h2 class="en-h">English prompt</h2><p class="en">${esc(c.promptEn)}</p><button class="btn block" id="copy-en">复制英文提示词</button>` : ''}
      <p class="hint"><a href="LICENSE">代码与说明 · MIT 许可</a> · <a href="https://github.com/MoonFlower-King/-UI-/issues/new?title=${encodeURIComponent('作品反馈 · ' + c.id)}">反馈这个作品</a></p></section>
    <nav class="pager">${prev ? `<a href="#${prev.id}"><small>← 上一个</small><b>${esc(prev.zh)}</b></a>` : ''}${next ? `<a href="#${next.id}"><small>下一个 →</small><b>${esc(next.zh)}</b></a>` : `<a href="#cat-${nextCat.id}"><small>下一个主题 →</small><b>${esc(nextCat.name)}</b></a>`}</nav>
    <div class="sibs"><h3>「${esc(cat.name)}」里的其他词</h3><div>${sibs.filter((x) => x !== c).map((x) => `<a href="#${x.id}">${esc(x.zh)}</a>`).join('')}</div></div>
  </aside></div>
  <div class="mbar"><button class="btn primary" data-copy="${c.id}">复制发给 AI 的一句话</button><button class="btn add-btn" data-add="${c.id}"></button></div>`;
  $('#code').textContent = c.code;
  const replay = () => { $('#preview').srcdoc = BASE + c.code; };
  const setView = (code) => { $('#v-preview').setAttribute('aria-pressed', !code); $('#v-code').setAttribute('aria-pressed', code); $('#stage').hidden = code; $('#code').hidden = !code; $('#devices').hidden = code; };
  $('#v-preview').onclick = () => setView(false);
  $('#v-code').onclick = () => setView(true);
  $('#replay').onclick = () => { setView(false); replay(); };
  $('#copy-link').onclick = () => {
    const url = featuredById.has(c.id) ? new URL('../works/' + c.id + '/', location.href).href : location.href;
    copy(url, '作品链接已复制');
  };
  $('#copy-code').onclick = () => copy(c.code, '代码已复制');
  if (c.promptEn) $('#copy-en').onclick = () => copy(c.promptEn, '英文提示词已复制');
  // 整页案例（canvas）在「桌面」下按真实画布宽度渲染再整体缩小，看到的才是真正的桌面布局，而不是被挤成手机版
  const st = $('#stage'), fr = $('.frame', st);
  const fitWide = () => {
    if (!st.isConnected) return;
    const w = fr.clientWidth;
    const on = !!c.canvas && st.dataset.device === 'desktop' && w >= 560;
    st.classList.toggle('scaled', on);
    if (on) fr.style.setProperty('--k', w / c.canvas), fr.style.setProperty('--cw', c.canvas);
  };
  $('#devices').onclick = (e) => {
    const d = e.target.dataset.d; if (!d) return;
    $('#stage').dataset.device = d; $$('#devices button').forEach((b) => b.setAttribute('aria-pressed', b === e.target));
    fitWide();
  };
  if (c.canvas) new ResizeObserver(fitWide).observe(fr);
  $$('[data-add]', $('#main')).forEach(syncAddBtn);
  replay();
  document.title = `${c.zh} ${c.en} · 江月 UI`;
}

/* ---------------- 路由 ---------------- */
function route() {
  const [routeName, query] = location.hash.slice(1).split('?');
  const h = decodeURIComponent(routeName) || 'all';
  if (h === 'home' && query) pendingFeel = new URLSearchParams(query).get('feel');
  const keepScroll = h === 'translator' || pendingFeel;
  let tab = 'home', curCat = '';
  if (byId[h] && (byId[h].code == null || byId[h].prompt == null)) { // 词条页要用代码和那句话：先加载它所在主题的文件，再画页面
    Promise.all([withCode(byId[h]), withText([h])]).then(() => {
      if (decodeURIComponent(location.hash.slice(1)) === h) route();
    }, () => toast('网络不太好，词条没加载出来，刷新试试'));
    return;
  }
  document.body.classList.toggle('resume-gallery', h === 'resumes' || (h.startsWith('cat-') && catById[h.slice(4)]?.section === 'resume'));
  document.body.classList.toggle('dictionary-feed', h === 'all' || (h.startsWith('cat-') && catById[h.slice(4)] && !catById[h.slice(4)].section));
  $('.shell').classList.toggle('browse', !byId[h] && (h === 'all' || h === 'resumes' || h.startsWith('sites') || h.startsWith('cat-')));
  if (byId[h]) { renderDetail(byId[h]); curCat = byId[h].cat; tab = secOf(curCat)?.hash || 'all'; }
  else if (h.startsWith('cat-') && catById[h.slice(4)]) { renderCategory(catById[h.slice(4)]); curCat = h.slice(4); tab = secOf(curCat)?.hash || 'all'; }
  else if (h === 'sites' || h.startsWith('sites-')) { renderSites(h.slice(6)); tab = 'sites'; }
  else if (h === 'resumes') { renderResumes(query); tab = 'resumes'; }
  else if (h === 'all') { renderAll(); tab = 'all'; }
  else renderHome();
  $$('[data-tab]').forEach((a) => (a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  renderSide(h, curCat);
  const anchor = history.state?.fromCard;
  if (anchor && byId[anchor] && $('.shell').classList.contains('browse')) {
    const grid = document.querySelector('[data-lazy="' + CSS.escape(byId[anchor].cat) + '"]');
    if (grid && !grid.children.length) lazyGrids.fill(grid);
    const link = document.querySelector('.card-title a[href="#' + CSS.escape(anchor) + '"]');
    if (link) {
      link.closest('.card').scrollIntoView({ block:'start' });
      link.focus({ preventScroll:true });
      return;
    }
  }
  if (keepScroll) $('#translator')?.scrollIntoView(); else scrollTo({ top: 0 });
}
addEventListener('hashchange', route);
addEventListener('keydown', (e) => {
  const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if ((e.key === '/' && !typing) || (e.key === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); openSearch(); }
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) closeLayers();
});

setBasket(basket);
route();
