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

  const featured = new Set(window.JY_FEATURED.map(item => item.id));
  const first = ['parallax', '3d-tilt', 'ripple-effect', 'bento-grid', 'drawer', 'skeleton-screen', 'glassmorphism', 'spring'];
  const byKit = new Map(terms.map(term => [term.kit, term]));
  const entries = [...first.map(id => byKit.get(id)).filter(Boolean), ...terms.filter(term => !first.includes(term.kit))];
  $('#list').innerHTML = entries.map(term => `<article class="card" id="${term.id}" data-term="${term.id}">
    <div class="stage"></div>
    <div class="caption">
      <h3><button class="zh" type="button" data-view="preview">${escape(term.zh)}</button></h3>
      <button class="copy" type="button" title="复制提示词" aria-label="复制${escape(term.zh)}的提示词">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M9 9h11v11H9zM16 9V4H4v12h5"/></svg>
      </button>
    </div>
  </article>`).join('');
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
      el.querySelector('.zh').innerHTML = highlight(t.zh, q);
    }
    $('#collection-title').textContent = ep?.type || '全部动效';
    const episodeLink = $('#episode-link');
    episodeLink.hidden = !ep;
    if (ep) episodeLink.href = 'episodes/' + ep.id + '/index.html';
    $('#empty').hidden = count > 0;
    $('#translate-query').href = 'ui/index.html#home?feel=' + encodeURIComponent($('#q').value.trim());
    $('#count').textContent = count + ' 个动效';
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
      (document.querySelector('#modal[open]') || document.body).append(ta);
      try { ta.select(); return document.execCommand('copy'); }
      catch { return false; }
      finally { ta.remove(); active?.focus({ preventScroll: true }); }
    }
  }
  let timer;
  function toast(message) {
    const notice = document.querySelector('#modal[open] #m-status') || $('#toast');
    $('#toast').classList.remove('on');
    $('#m-status').textContent = '';
    notice.textContent = message;
    notice.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => { notice.classList.remove('on'); notice.textContent = ''; }, 2000);
  }
  /* ---------- 看代码弹窗 ---------- */
  let open = null, lastFocus = null;
  function tab(name) {
    document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === (name === 'prompt' ? 'preview' : name))));
    document.querySelectorAll('.pane').forEach((p) => { p.hidden = p.dataset.pane !== (name === 'prompt' ? 'preview' : name); });
    $('#m-prompt-panel').hidden = name === 'code';

  }
  function openModal(t, view) {
    open = t; lastFocus = document.activeElement;
    $('#m-en').textContent = t.en; $('#m-title').textContent = t.zh;
    $('#m-code').textContent = t.code; $('#m-prompt').textContent = t.prompt; $('#m-example').textContent = t.example;
    $('#m-frame').src = t.demo;
    $('#m-kit').href = featured.has(t.kit) ? `works/${t.kit}/` : `ui/#${t.kit}`;
    tab(view);
    $('#modal').hidden = false; $('#modal').showModal(); document.body.style.overflow = 'hidden';
    if (view === 'prompt') $('#m-prompt').focus();
    else $('#m-close').focus();
  }
  function closeModal() {
    $('#modal').close(); $('#modal').hidden = true; document.body.style.overflow = ''; $('#m-frame').removeAttribute('src');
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
