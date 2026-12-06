(() => {
  const { episodes, terms, aliases } = window.GLOSSARY;
  const $ = selector => document.querySelector(selector);
  const escape = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const byId = new Map(terms.map(t => [t.id, t]));
  const byEpisode = new Map(episodes.map(e => [e.id, e]));
  let current = 'all';
  const fieldHit = (fields, q) => fields.some(s => s?.toLowerCase().includes(q));
  const highlight = (value, q) => {
    const i = q ? value.toLowerCase().indexOf(q) : -1;
    return i < 0 ? escape(value) : escape(value.slice(0, i)) + '<mark>' + escape(value.slice(i, i + q.length)) + '</mark>' + escape(value.slice(i + q.length));
  };
  $('#summary').textContent = episodes.length + ' 个主题，' + terms.length + ' 个实时演示。';
  const chip = (id, label, n) => `<button class="chip" data-ep="${id}" aria-pressed="false">${escape(label)} <small>${n}</small></button>`;
  $('#chips').innerHTML = chip('all', '全部', terms.length) + episodes.map(e =>
    chip(e.id, e.type, terms.filter(t => t.episode === e.id).length)).join('');

  const pickByKit = new Map(window.JY_FEATURED.map(item => [item.id, item]));
  function row(t) {
    return `<article class="card work" id="${t.id}" data-term="${t.id}">
      <div class="stage"></div>
      <div class="body"><h3><button class="zh" data-view="preview">${escape(t.zh)}</button></h3>
        <p class="say">${escape(t.say)}</p><span class="en" lang="en">${escape(t.en)}</span>
      <work-prompt data-summary="${escape(pickByKit.get(t.kit)?.summary || t.example)}" data-value="${escape(t.prompt)}"></work-prompt><div class="actions"><button class="copy">复制提示词</button><button data-view="code">看代码</button><a href="${pickByKit.has(t.kit) ? 'works/' + t.kit + '/' : 'ui/index.html#' + t.kit}">打开作品</a></div></div>
    </article>`;
  }
  $('#list').innerHTML = episodes.map(ep => {
    // 首组从前后景运动最直观的视差示例开始。
    const items = terms.filter(t => t.episode === ep.id)
      .sort((a, b) => Number(b.id === 'EP01-3') - Number(a.id === 'EP01-3'));
    return `<section class="group"><header class="group-head"><h2>${escape(ep.theme)}</h2>
      <small>第 ${ep.series_no} 期</small><a href="episodes/${ep.id}/index.html" target="_blank" rel="noopener">整期动画 ↗</a>
      </header><div class="rows">${items.map(row).join('')}</div></section>`;
  }).join('');
  const picks = window.JY_FEATURED;
  const lead = terms.find(term => term.kit === picks[0].id);
  const hero = document.getElementById(lead.id);
  const homeRow = hero.parentElement;
  $('#feature-links').innerHTML = picks.slice(1).map(item =>
    `<a href="works/${item.id}/"><img loading="lazy" width="320" height="200" src="assets/featured/${item.id}.png" alt=""><b>${escape(item.title)}</b></a>`).join('');
  // 只在距视口一小段距离时创建演示页，筛选后出现的卡片也由同一个观察器处理。
  const previews = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || target.closest('[hidden]')) { target.replaceChildren(); continue; }
      if (target.firstElementChild) continue;
      const term = byId.get(target.closest('[data-term]').dataset.term);
      const frame = document.createElement('iframe');
      frame.title = term.zh + '动画演示';
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.src = term.demo;
      target.append(frame);

    }
  }, { rootMargin: '120px 0px' });
  document.querySelectorAll('.stage').forEach(stage => previews.observe(stage));
  const cards = [...document.querySelectorAll('#list .card')];
  function render() {
    const q = $('#q').value.trim().toLowerCase();
    const ep = byEpisode.get(current);
    const showFeatured = !ep && !q;
    $('#featured').hidden = !showFeatured;
    if (showFeatured) $('#feature-lead').append(hero);
    else homeRow.prepend(hero);
    const matches = terms.filter(t => (!ep || t.episode === ep.id) &&
      fieldHit([t.zh, t.en, t.say, t.example, t.prompt, ...(aliases[t.kit] || [])], q));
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
      for (const [selector, text] of [['.zh', t.zh], ['.en', t.en], ['.say', t.say]]) {
        const field = el.querySelector(selector);
        if (field) field.innerHTML = highlight(text, q);
      }
    }
    for (const group of $('#list').children) group.hidden = !group.querySelector('.card:not([hidden])');
    $('#empty').hidden = count > 0;
    $('#translate-query').href = 'ui/index.html#home?feel=' + encodeURIComponent($('#q').value.trim());
    $('#count').hidden = !q;
    $('#count').textContent = '找到 ' + count + ' 个动效';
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
  function openModal(t, view) {
    open = t; lastFocus = document.activeElement;
    $('#m-en').textContent = t.en; $('#m-title').textContent = t.zh;
    $('#m-code').textContent = t.code; $('#m-prompt').textContent = t.prompt; $('#m-example').textContent = t.example;
    $('#m-frame').srcdoc = BASE + t.code;
    $('#m-kit').href = `ui/#${t.kit}`;
    tab(view);
    $('#modal').hidden = false; $('#modal').showModal(); document.body.style.overflow = 'hidden';
    $('#m-close').focus();
  }
  function closeModal() {
    $('#modal').close(); $('#modal').hidden = true; document.body.style.overflow = ''; $('#m-frame').srcdoc = '';
    lastFocus?.focus();
  }
  $('.tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); });
  $('#m-close').onclick = closeModal;
  $('#modal').addEventListener('cancel', event => { event.preventDefault(); closeModal(); });
  $('#modal').addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...$('#modal').querySelectorAll('button,a[href],iframe')].filter(el => el.getClientRects().length);
    const edge = event.shiftKey ? controls[0] : controls.at(-1);
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? controls.at(-1) : controls[0]).focus();
    }
  });
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  $('#m-copy-code').onclick = async () => toast((await copy(open.code)) ? `已复制「${open.zh}」的代码` : '复制失败，请手动选择');
  $('#m-copy-prompt').onclick = async () => toast((await copy(open.prompt)) ? `已复制「${open.zh}」的提示词` : '复制失败，请手动选择');


  document.querySelector('main').onclick = async ev => {
    const b = ev.target.closest('button');
    const owner = b?.closest('[data-term]');
    if (!owner) return;
    const term = byId.get(owner.dataset.term);
    if (b.dataset.view) return openModal(term, b.dataset.view);
    const ok = await copy(term.prompt);
    if (!ok) openModal(term, 'prompt');
    toast(ok ? '已复制「' + term.zh + '」的提示词' : '请选中提示词，手动复制');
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
