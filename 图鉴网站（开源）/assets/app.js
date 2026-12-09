(() => {
  const { episodes, terms, aliases } = window.GLOSSARY;
  const $ = selector => document.querySelector(selector);
  const escape = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const version = new URL(document.currentScript.src).search;
  const byId = new Map(terms.map(t => [t.id, t]));
  const topics = new Map();
  const batchSize = 48;
  let limit = batchSize;
  const byEpisode = new Map(episodes.map(e => [e.id, e]));
  let current = 'all';
  const fieldHit = (fields, q) => fields.some(s => s?.toLowerCase().includes(q));
  const highlight = (value, q) => {
    const i = q ? value.toLowerCase().indexOf(q) : -1;
    return i < 0 ? escape(value) : escape(value.slice(0, i)) + '<mark>' + escape(value.slice(i, i + q.length)) + '</mark>' + escape(value.slice(i + q.length));
  };
  $('#summary').textContent = terms.length + ' 个视频演示';
  const groups = {
    interaction: { type: '交互与动效', topics: ['overlay', 'hover', 'gesture', 'feedback', 'motion'] },
    components: { type: '组件与布局', topics: ['layout', 'components', 'form', 'data', 'responsive', 'ux'] },
    visual: { type: '视觉样式', topics: ['type', 'text', 'color', 'style', 'texture'] },
    pages: { type: '页面与后台', topics: ['cases'], prefix: 'admin-' },
    websites: { type: '个人网站', topics: [], prefix: 'site-' },
    resumes: { type: '简历模板', topics: [], prefix: 'resume-' },
  };
  const groupOf = id => Object.keys(groups).find(key => {
    const { topics, prefix } = groups[key];
    return topics.includes(id) || (prefix && id.startsWith(prefix));
  }) || 'components';
  let filterScope;
  const featured = new Set(window.JY_FEATURED.map(item => item.id));
  const first = ['parallax', '3d-tilt', 'ripple-effect', 'bento-grid', 'drawer', 'skeleton-screen', 'glassmorphism', 'spring'];
  const byKit = new Map(terms.map(term => [term.kit, term]));
  const entries = [...first.map(id => byKit.get(id)).filter(Boolean), ...terms.filter(term => !first.includes(term.kit))];
  const chapter = id => byEpisode.get(id) || topics.get(id) || (Object.hasOwn(groups, id) && groups[id]);
  const inScope = (term, id) => id === 'all' || term.episode === id || term.catalogTopic === id || term.group === id;
  function renderMainFilters() {
    const all = [['all', '全部']];
    for (const [key, group] of Object.entries(groups)) {
      if (entries.some(term => term.group === key)) all.push([key, group.type]);
    }
    $('#chips').innerHTML = all.map(([id, label]) => {
      const count = entries.filter(term => inScope(term, id)).length;
      return `<button type="button" class="chip" data-category="${id}" aria-pressed="false">${label} <small>${count}</small></button>`;
    }).join('');
  }
  const mainCategory = () => topics.get(current)?.group || (Object.hasOwn(groups, current) ? current : 'all');
  function renderTopicOptions(active) {
    const select = $('#component-topic');
    if (filterScope !== active) {
      filterScope = active;
      const label = select.options[0];
      label.textContent = active === 'all' ? '细分主题' : '全部细分主题';
      select.replaceChildren(label);
      for (const [id, group] of Object.entries(groups)) {
        if (active !== 'all' && active !== id) continue;
        const options = document.createElement('optgroup');
        options.label = group.type;
        for (const [value, topic] of topics) {
          if (topic.group !== id) continue;
          options.append(new Option(topic.name.split(' · ').at(-1) + ' ' + topic.count, value));
        }
        if (options.children.length) select.append(options);
      }
      if (active === 'all') {
        const video = document.createElement('optgroup');
        video.label = '视频系列';
        for (const ep of episodes) video.append(new Option(ep.theme, ep.id));
        select.append(video);
      }
    }
    select.value = topics.has(current) || byEpisode.has(current) ? current : '';
  }
  const loadCache = new Map();
  function loadScript(path) {
    if (loadCache.has(path)) return loadCache.get(path);
    const request = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'ui/data/' + path + '.js' + version;
      script.onload = () => { script.remove(); resolve(); };
      script.onerror = () => {
        script.remove();
        loadCache.delete(path);
        reject(new Error(path));
      };
      document.head.append(script);
    });
    loadCache.set(path, request);
    return request;
  }
  window.JY_CODE = (category, map, _, chunks) => {
    for (const [id, source] of Object.entries(map)) {
      const term = byId.get(id);
      if (term) term.code = chunks ? source.replace(/\u0001(\d+)\u0001/g, (_, i) => chunks[i]) : source;
    }
  };
  window.JY_TEXT = (category, map) => {
    for (const [id, prompt] of Object.entries(map)) {
      const term = byId.get(id);
      if (term) term.prompt = prompt;
    }
  };
  function content(term, field, folder) {
    return term[field] === undefined ? loadScript(folder + '/' + term.episode).then(() => term[field]) : Promise.resolve(term[field]);
  }
  const resize = new ResizeObserver(records => {
    for (const { target, contentRect } of records) {
      const frame = target.querySelector('iframe[data-canvas]');
      if (frame && contentRect.width) {
        const scale = contentRect.width / Number(frame.dataset.canvas);
        frame.style.height = contentRect.height / scale + 'px';
        frame.style.transform = `scale(${scale})`;
      }
    }
  });
  const base = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>html,body{min-height:100%;margin:0}body{display:grid;min-height:100vh;place-items:safe center;background:#fafafa;color:#18181b;font-family:system-ui,sans-serif}</style>';
  function unmount(target) {
    resize.unobserve(target);
    target.replaceChildren();
  }
  function mount(target, term) {
    const frame = document.createElement('iframe');
    frame.title = term.zh + '演示';
    frame.setAttribute('sandbox', 'allow-scripts');
    if (term.demo) {
      frame.src = term.demo;
      target.replaceChildren(frame);
      return;
    }
    const canvas = term.canvas || 560;
    frame.dataset.canvas = canvas;
    frame.style.width = canvas + 'px';
    frame.style.height = canvas * 250 / 456 + 'px';
    frame.style.transformOrigin = '0 0';
    frame.style.transform = `scale(${target.clientWidth / canvas})`;
    target.replaceChildren(frame);
    resize.observe(target);
    content(term, 'code', 'code').then(code => {
      if (frame.isConnected) frame.srcdoc = base + code;
    }, () => {
      if (!frame.isConnected) return;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = '重新加载预览';
      retry.onclick = () => mount(target, term);
      unmount(target);
      target.append(retry);
    });
  }
  const previews = new IntersectionObserver(records => {
    for (const { target, isIntersecting } of records) {
      if (!target.isConnected || !isIntersecting) { unmount(target); continue; }
      if (!target.firstElementChild) mount(target, byId.get(target.closest('[data-term]').dataset.term));
    }
  }, { rootMargin: '120px 0px' });
  const siteTypes = $('#website-types');
  const websitesNav = $('#rail-links a[href="#websites"]');
  const atlasNav = $('#rail-links a[href="./"]');
  const websiteFirst = [
    'site-home-jiangyue', 'site-portfolio-brutal', 'site-blog-paper', 'site-photo-film',
    'site-links-glass', 'site-garden-terminal', 'site-resume-mono', 'site-post-editorial', 'site-weekly-newspaper',
  ];
  const websiteRepresentatives = new Map(websiteFirst.map((id, index) => [id, index]));
  function websiteOverview(terms) {
    const representatives = new Map();
    for (const term of terms) {
      if (websiteRepresentatives.has(term.id) || !representatives.has(term.catalogTopic)) {
        representatives.set(term.catalogTopic, term);
      }
    }
    const rank = term => websiteRepresentatives.get(term.id) ?? websiteRepresentatives.size;
    return [...representatives.values()].sort((a, b) => rank(a) - rank(b));
  }
  function compareLayouts(terms) {
    const representative = terms.find(term => websiteRepresentatives.has(term.id));
    const ordered = representative ? [representative, ...terms.filter(term => term !== representative)] : terms;
    const seen = new Set();
    const distinct = [], rest = [];
    for (const term of ordered) {
      const layout = term.layout || '';
      (seen.has(layout) ? rest : distinct).push(term);
      seen.add(layout);
    }
    return distinct.concat(rest);
  }
  function websiteType(term) {
    return term.zh.split(' · ')[0];
  }
  function cardLabel(term, query, overview) {
    const [type, style] = term.group === 'websites' ? term.zh.split(' · ') : [];
    if (!style) return highlight(term.zh, query);
    const [title, subtitle] = overview ? [type, style] : [style, type];
    return highlight(title, query) + `<span class="card-type">${highlight(subtitle, query)}</span>`;
  }
  const copyIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M9 9h11v11H9zM16 9V4H4v12h5"/></svg>';
  function updateCards(matches, query, append, overview) {
    const list = $('#list');
    const start = append ? list.children.length : 0;
    if (!append && list.children.length === Math.min(limit, matches.length) &&
      [...list.children].every((card, index) => card.dataset.term === matches[index].id && card.classList.contains('website-overview') === overview)) {
      [...list.children].forEach((card, index) => { card.querySelector('.zh').innerHTML = cardLabel(matches[index], query, overview); });
      return;
    }
    if (!append) {
      previews.disconnect();
      list.querySelectorAll('.stage').forEach(stage => resize.unobserve(stage));
      list.replaceChildren();
    }
    list.insertAdjacentHTML('beforeend', matches.slice(start, limit).map(term => {
      const label = cardLabel(term, query, overview);
      const caption = overview
        ? `<h3><a class="zh" href="#${term.catalogTopic}" data-website-topic="${term.catalogTopic}">${label}</a></h3>`
        : `<h3><button class="zh" type="button" data-view="preview">${label}</button></h3>
          <button class="copy" type="button" title="复制提示词" aria-label="复制${escape(term.zh)}的提示词">${copyIcon}</button>`;
      const cardClass = overview ? ' website-card website-overview' : term.group === 'websites' ? ' website-card' : '';
      return `<article class="card${cardClass}" id="${term.id}" data-term="${term.id}">
        <div class="stage"${overview ? ' inert' : ''}></div><div class="caption">${caption}</div></article>`;
    }).join(''));
    for (let index = start; index < list.children.length; index++) previews.observe(list.children[index].firstElementChild);
  }
  function restoreCatalog() {
    return loadScript('atlas').then(() => {
      const { categories, entries: previous } = window.JY_ATLAS;
      for (const topic of categories) {
        const id = 'cat-' + topic.id;
        topics.set(id, { ...topic, type: topic.name, group: groupOf(topic.id), count: 0 });
      }
      for (const component of previous) {
        const topic = topics.get('cat-' + component.cat);
        topic.count++;
        const video = byKit.get(component.id);
        if (video) {
          video.catalogTopic = 'cat-' + component.cat;
          video.keywords = component.keywords;
          video.group = topic.group;
          continue;
        }
        const entry = { ...component, episode: component.cat, catalogTopic: 'cat-' + component.cat, group: topic.group, kit: component.id, say: component.lead, example: component.lead };
        byId.set(entry.id, entry);
        entries.push(entry);
      }
      $('#summary').textContent = entries.length + ' 个实时演示，含 ' + terms.length + ' 个视频演示';
      for (const [id, topic] of topics) {
        if (topic.group !== 'websites') continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chip';
        button.dataset.topic = id;
        button.textContent = topic.name.split(' · ').at(-1);
        siteTypes.append(button);
      }
      filterScope = null;
      renderMainFilters();
      readHash();
    });
  }
  function render(append = false) {
    const q = $('#q').value.trim().toLowerCase();
    const ep = byEpisode.get(current);
    const scope = entries.filter(term => inScope(term, current));
    const direct = scope.filter(term => fieldHit([term.zh, term.en, term.say, term.example, term.demo ? term.prompt : '', ...(term.keywords || []), ...(aliases[term.kit] || [])], q));
    const directIds = new Set(direct.map(term => term.id));
    const directEpisodes = new Set(direct.map(term => term.episode));
    const context = scope.filter(term => {
      if (directIds.has(term.id)) return false;
      const group = chapter(term.catalogTopic) || ep;
      const video = byEpisode.get(term.episode);
      return fieldHit([group?.name, video?.theme, video?.type], q) ||
        (!directEpisodes.has(term.episode) && fieldHit(video?.keywords || [], q));
    });
    const results = direct.concat(context);
    const active = mainCategory();
    const browsingWebsites = active === 'websites';
    const activeNav = browsingWebsites ? websitesNav : atlasNav;
    const inactiveNav = browsingWebsites ? atlasNav : websitesNav;
    inactiveNav?.removeAttribute('aria-current');
    activeNav?.setAttribute('aria-current', 'page');
    const overview = current === 'websites' && !q;
    let matches = results;
    if (overview) matches = websiteOverview(results);
    else if (browsingWebsites && !q) matches = compareLayouts(results);
    updateCards(matches, q, append, overview);
    const collection = chapter(current);
    const title = collection?.type || '全部演示';
    $('#collection-title').textContent = browsingWebsites ? title.split(' · ').at(-1) : title;
    const episodeLink = $('#episode-link');
    episodeLink.hidden = !ep;
    if (ep) episodeLink.href = 'episodes/' + ep.id + '/index.html';
    $('#empty').hidden = matches.length > 0;
    $('#translate-query').href = 'ui/index.html#home?feel=' + encodeURIComponent($('#q').value.trim());
    $('#count').textContent = overview ? `${matches.length} 种类型 · ${scope.length} 个演示` : matches.length + ' 个演示';
    for (const button of $('#chips').children) button.setAttribute('aria-pressed', String(button.dataset.category === active));
    renderTopicOptions(active);
    $('#component-topic').hidden = browsingWebsites;
    siteTypes.hidden = !browsingWebsites;
    $('#q').placeholder = browsingWebsites ? '搜索网站类型或风格…'
      : active === 'resumes' ? '搜索岗位或简历版式…' : '搜索吸顶、hover、加载…';
    for (const button of siteTypes.children) {
      button.setAttribute('aria-pressed', String(button.dataset.topic === current));
    }
    $('#more').hidden = limit >= matches.length;
    $('#more').textContent = `加载更多（还有 ${Math.max(0, matches.length - limit)} 个）`;
  }
  function readHash() {
    const hash = location.hash.slice(1);
    current = chapter(hash) ? hash : 'all';
    const index = entries.findIndex(term => term.id === hash || term.kit === hash);
    limit = Math.max(batchSize, index + 1);
    render();
    if (index >= 0) document.getElementById(entries[index].id)?.scrollIntoView({ block: 'start' });
  }
  function select(id, resetScroll = true, push = false) {
    current = id || 'all';
    const url = new URL(location.href);
    url.hash = current === 'all' ? '' : current;
    if (url.href !== location.href) {
      if (push) history.pushState(null, '', url.href);
      else history.replaceState(null, '', url.href);
    }
    limit = batchSize;
    render();
    if (resetScroll) window.scrollTo(0, 0);
  }
  $('#chips').onclick = event => {
    const button = event.target.closest('[data-category]');
    if (button) select(button.dataset.category);
  };
  siteTypes.onclick = event => {
    const button = event.target.closest('[data-topic]');
    if (button) select(button.dataset.topic, false, true);
  };
  $('#component-topic').onchange = event => select(event.target.value || mainCategory());
  $('#more').onclick = () => {
    const firstNew = $('#list').children.length;
    limit += batchSize;
    render(true);
    $('#list').children[firstNew]?.querySelector('.zh').focus();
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
    const modal = $('#modal');
    if (!modal.open) lastFocus = document.activeElement;
    open = t;
    $('#m-en').textContent = t.en; $('#m-title').textContent = t.zh;
    $('#m-example').textContent = t.example;
    $('#m-status').textContent = '';
    $('#m-code').textContent = t.code ?? '正在加载…';
    $('#m-prompt').textContent = t.prompt ?? '正在加载…';
    for (const [field, folder, target] of [['code','code','#m-code'], ['prompt','text','#m-prompt']]) {
      content(t, field, folder).then(value => {
        if (open === t) $(target).textContent = value;
      }, () => {
        if (open === t) $(target).textContent = '加载失败，请重新打开这个演示。';
      });
    }
    $('#m-kit').href = featured.has(t.kit) ? `works/${t.kit}/` : `ui/#${t.kit}`;
    const website = t.group === 'websites';
    modal.classList.toggle('website-detail', website);
    $('#m-related').hidden = !website;
    if (website) {
      const sameType = $('#m-same-type');
      sameType.href = '#' + t.catalogTopic;
      sameType.dataset.websiteTopic = t.catalogTopic;
      const related = entries.filter(term => term.group === 'websites' && term.style && term.style === t.style && term.catalogTopic !== t.catalogTopic);
      const sameStyle = $('#m-same-style');
      sameStyle.hidden = !related.length;
      sameStyle.open = false;
      $('#m-style-pages').innerHTML = related.map(term => `<button type="button" data-related-term="${term.id}">${escape(websiteType(term))}</button>`).join('');
    }
    tab(view);
    if (!modal.open) {
      modal.hidden = false;
      modal.showModal();
      document.body.style.overflow = 'hidden';
    }
    modal.querySelector('.sheet').scrollTop = 0;
    mount($('#m-preview'), t);
    if (view === 'prompt') $('#m-prompt').focus();
    else $('#m-close').focus();
  }
  function closeModal() {
    $('#modal').close(); $('#modal').hidden = true; document.body.style.overflow = ''; unmount($('#m-preview')); open = null;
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
  function enterWebsiteType(event, topic) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if ($('#modal').open) closeModal();
    $('#q').value = '';
    select(topic, true, true);
    $('#collection-title').focus({ preventScroll: true });
  }
  websitesNav?.addEventListener('click', event => enterWebsiteType(event, 'websites'));
  $('#modal').addEventListener('click', event => {
    if (event.target.id === 'modal') closeModal();
    const link = event.target.closest('[data-website-topic]');
    if (link) enterWebsiteType(event, link.dataset.websiteTopic);
    const related = event.target.closest('[data-related-term]');
    if (related) openModal(byId.get(related.dataset.relatedTerm), 'preview');
  });
  async function copyTerm(term, field, folder, label) {
    try {
      const value = await content(term, field, folder);
      if (await copy(value)) { toast(`已复制「${term.zh}」的${label}`); return true; }
    } catch { toast(label + '加载失败，请重试'); return false; }
    toast('复制失败，请手动选择');
    return false;
  }
  $('#m-copy-code').onclick = () => copyTerm(open, 'code', 'code', '代码');
  $('#m-copy-prompt').onclick = () => copyTerm(open, 'prompt', 'text', '提示词');
  document.querySelector('main').onclick = async event => {
    const link = event.target.closest('[data-website-topic]');
    if (link) { enterWebsiteType(event, link.dataset.websiteTopic); return; }
    const button = event.target.closest('.caption button');
    const owner = button?.closest('[data-term]');
    if (!owner) return;
    const term = byId.get(owner.dataset.term);
    if (button.dataset.view) { openModal(term, button.dataset.view); return; }
    const ok = await copyTerm(term, 'prompt', 'text', '提示词');
    if (!ok && term.prompt !== undefined) openModal(term, 'prompt');
  };
  $('#q').oninput = () => { limit = batchSize; render(); };
  addEventListener('keydown', ev => {
    if (!$('#modal').hidden) { if (ev.key === 'Escape') closeModal(); return; }
    if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && document.activeElement !== $('#q')) {
      ev.preventDefault();
      $('#q').focus();
    }
  });
  addEventListener('hashchange', readHash);
  renderMainFilters();
  readHash();
  restoreCatalog().catch(() => { $('#summary').textContent = terms.length + ' 个视频演示 · 组件库暂未加载'; });
})();
