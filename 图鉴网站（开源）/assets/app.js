(() => {
  const { episodes, terms } = window.GLOSSARY;
  const $ = selector => document.querySelector(selector);
  const escape = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const byId = new Map(terms.map(t => [t.id, t]));
  const byEpisode = new Map(episodes.map(e => [e.id, e]));
  let current = 'all';
  const features = ['EP06-4', 'EP11-3'].map(id => byId.get(id)).filter(Boolean);
  const fieldHit = (fields, q) => fields.some(s => s?.toLowerCase().includes(q));
  const highlight = (value, q) => {
    const i = q ? value.toLowerCase().indexOf(q) : -1;
    return i < 0 ? escape(value) : escape(value.slice(0, i)) + '<mark>' + escape(value.slice(i, i + q.length)) + '</mark>' + escape(value.slice(i + q.length));
  };
  $('#summary').textContent = episodes.length + ' 个主题，' + terms.length + ' 个实时演示。';
  const chip = (id, label, n) => `<button class="chip" data-ep="${id}" aria-pressed="false">${escape(label)} <small>${n}</small></button>`;
  $('#chips').innerHTML = chip('all', '全部', terms.length) + episodes.map(e =>
    chip(e.id, e.type, terms.filter(t => t.episode === e.id).length)).join('');

  function card(t, featured) {
    const ep = byEpisode.get(t.episode);
    return `<article class="${featured ? 'feature' : 'card'}" ${featured ? '' : 'id="' + t.id + '"'} data-term="${t.id}" data-theme="${t.episode}">
      <div class="stage"></div>
      <div class="body"><div class="meta">${featured ? '精选 · ' : ''}${escape(ep.theme)}</div>
      <h3 class="zh">${escape(t.zh)}</h3><div class="en" lang="en">${escape(t.en)}</div>
      <p class="say">${escape(t.say)}</p>${!featured && t.example ? '<p class="eg">' + escape(t.example) + '</p>' : ''}
      <div class="actions"><button class="copy">复制提示词</button><button class="toggle" aria-expanded="false">查看提示词</button><button class="open-code">看代码</button></div>
      <div class="details" hidden><p>${escape(t.prompt)}</p><a href="episodes/${ep.id}/index.html" target="_blank" rel="noopener">看整期动画 ↗</a></div>
      </div></article>`;
  }
  $('#features').innerHTML = features.map(t => card(t, true)).join('');
  $('#list').innerHTML = terms.map(t => card(t, false)).join('');
  // 只在距视口一小段距离时创建演示页，筛选后出现的卡片也由同一个观察器处理。
  const previews = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || target.closest('[hidden]')) continue;
      const term = byId.get(target.closest('[data-term]').dataset.term);
      const frame = document.createElement('iframe');
      frame.title = term.zh + '动画演示';
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.src = term.demo;
      target.append(frame);
      previews.unobserve(target);
    }
  }, { rootMargin: '120px 0px' });
  document.querySelectorAll('.stage').forEach(stage => previews.observe(stage));
  const cards = [...$('#list').children];
  function render() {
    const q = $('#q').value.trim().toLowerCase();
    const ep = byEpisode.get(current);
    const matches = terms.filter(t => (!ep || t.episode === ep.id) &&
      fieldHit([t.zh, t.en, t.say, t.example, t.prompt], q));
    const direct = new Set(matches.map(t => t.id));
    const matchedEpisodes = new Set(matches.map(t => t.episode));
    let count = 0;
    for (const el of cards) {
      const t = byId.get(el.id);
      const group = byEpisode.get(t.episode);
      const topicHit = fieldHit([group.theme, group.type], q);
      const keywordHit = !matchedEpisodes.has(group.id) && fieldHit(group.keywords ?? [], q);
      el.hidden = !!((ep && ep.id !== t.episode) || (q && !direct.has(t.id) && !topicHit && !keywordHit));
      if (el.hidden) continue;
      count++;
      for (const [selector, text] of [['.zh', t.zh], ['.en', t.en], ['.say', t.say], ['.eg', t.example]]) {
        const field = el.querySelector(selector);
        if (field) field.innerHTML = highlight(text, q);
      }
    }
    $('#features').hidden = !!q || !!ep || !features.length;
    $('#empty').hidden = count > 0;
    $('#collection').textContent = q ? '搜索结果' : ep?.theme ?? '全部动效';
    $('#count').textContent = count + ' 个动效';
    $('#episode').hidden = !ep;
    if (ep) $('#episode').href = 'episodes/' + ep.id + '/index.html';
    for (const b of $('#chips').children) b.setAttribute('aria-pressed', String(b.dataset.ep === current));
  }
  function readHash() {
    const hash = location.hash.slice(1);
    current = byEpisode.has(hash) ? hash : 'all';
    render();
  }
  $('#chips').onclick = ev => {
    const b = ev.target.closest('[data-ep]');
    if (!b) return;
    current = b.dataset.ep;
    const url = new URL(location.href);
    url.hash = current === 'all' ? '' : current;
    history.replaceState(null, '', url.href);
    render();
  };
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      const active = document.activeElement;
      document.body.append(ta);
      try { ta.select(); return document.execCommand('copy'); }
      catch { return false; }
      finally { ta.remove(); active?.focus({ preventScroll: true }); }
    }
  }
  let timer;
  function toast(message) {
    $('#toast').textContent = message;
    $('#toast').classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => $('#toast').classList.remove('on'), 2000);
  }
  /* ---------- 看代码弹窗 ---------- */
  const BASE = '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>html,body{height:100%}body{margin:0;display:grid;place-items:center;background:#FAFAFA;color:#18181B;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}</style>\n';
  let open = null, lastFocus = null;
  function tab(name) {
    document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    document.querySelectorAll('.pane').forEach((p) => { p.hidden = p.dataset.pane !== name; });
  }
  function openModal(t) {
    open = t; lastFocus = document.activeElement;
    $('#m-en').textContent = t.en; $('#m-title').textContent = t.zh;
    $('#m-code').textContent = t.code; $('#m-prompt').textContent = t.prompt;
    $('#m-frame').srcdoc = BASE + t.code;
    $('#m-kit').href = `ui/#${t.kit}`;
    tab('preview');
    $('#modal').hidden = false; document.body.style.overflow = 'hidden';
    $('#m-close').focus();
  }
  function closeModal() {
    $('#modal').hidden = true; document.body.style.overflow = ''; $('#m-frame').srcdoc = '';
    lastFocus?.focus();
  }
  $('.tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); });
  $('#m-close').onclick = closeModal;
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  $('#m-copy-code').onclick = async () => toast((await copy(open.code)) ? `已复制「${open.zh}」的代码` : '复制失败，请手动选择');
  $('#m-copy-prompt').onclick = async () => toast((await copy(open.prompt)) ? `已复制「${open.zh}」的提示词` : '复制失败，请手动选择');


  document.querySelector('main').onclick = async ev => {
    const b = ev.target.closest('button');
    const owner = b?.closest('[data-term]');
    if (!owner) return;
    if (b.classList.contains('open-code')) { openModal(byId.get(owner.dataset.term)); tab('code'); return; }
    const details = owner.querySelector('.details');
    const toggle = owner.querySelector('.toggle');
    if (b.classList.contains('copy')) {
      const ok = await copy(byId.get(owner.dataset.term).prompt);
      toast(ok ? '已复制「' + byId.get(owner.dataset.term).zh + '」的提示词' : '请选中提示词，手动复制');
      if (ok) return;
      details.hidden = false;
    } else { details.hidden = !details.hidden; }
    toggle.setAttribute('aria-expanded', String(!details.hidden));
    toggle.textContent = details.hidden ? '查看提示词' : '收起';
  };
  $('#q').oninput = render;
  addEventListener('keydown', ev => {
    if (!$('#modal').hidden) { if (ev.key === 'Escape') closeModal(); return; }
    if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && document.activeElement !== $('#q')) {
      ev.preventDefault();
      $('#q').focus();
    }
  });
  addEventListener('hashchange', readHash);
  readHash();
})();
