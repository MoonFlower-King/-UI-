(() => {
  const rail = document.getElementById('site-rail');
  const page = rail.dataset.page;
  const atlas = page === 'atlas';
  const library = page === 'library';
  const ui = atlas ? 'ui/' : '';
  const dictionary = library ? '' : ui + 'index.html';
  const icons = {
    atlas: 'M3 5h14v12H3z M6 13l3-4 2 2 2-3 2 5',
    all: 'M3 4h6v5H3z M12 4h5v5h-5z M3 12h6v5H3z M12 12h5v5h-5z',
    home: 'M3 4h14v10H8l-4 3v-3H3z M6 8h8 M6 11h5',
    prompts: 'M3 6h6m4 0h4 M3 14h2m4 0h8 M9 4h4v4H9z M5 12h4v4H5z',
    sites: 'M2.5 4h15v12h-15z M3 8h14 M5 6h1',
    resumes: 'M5 2.5h7l3.5 3.5v11.5H5z M12 3v4h3 M8 10h5 M8 13h4',
    search: 'M14 14l4 4 M15 9a6 6 0 1 1-12 0 6 6 0 0 1 12 0',
    basket: 'M3 8h14l-2 8H5z M6 8l4-5 4 5',
    source: 'M7 6l-4 4 4 4 M13 6l4 4-4 4 M11 4l-2 12',
    menu: 'M3 5h14 M3 10h14 M3 15h14',
  };
  function icon(key) {
    return `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${icons[key]}"/></svg>`;
  }
  const links = [
    ['atlas', '动效图鉴', atlas ? './' : '../'],
    ['all', '组件词典', dictionary + '#all'],
    ['sites', '个人网站', atlas ? '#websites' : dictionary + '#sites'],
    ['resumes', '简历模板', dictionary + '#resumes'],
    ['home', '感觉翻译', dictionary + '#home'],
    ['prompts', '提示词调配台', ui + 'prompts.html'],
  ];
  const active = page === 'editor' ? 'resumes' : page;
  rail.innerHTML = `
    <a class="rail-brand" href="${atlas ? './' : 'index.html'}" aria-label="江月AI设计首页"><img src="${atlas ? 'data' : 'assets'}/logo.svg" width="28" height="28" alt=""><span>江月AI设计</span></a>
    <button type="button" class="rail-menu" aria-controls="rail-links" aria-expanded="false" aria-label="展开导航">${icon('menu')}</button>
    <nav id="rail-links" aria-label="主导航">${links.map(([key, label, href]) => {
      const tab = library && ['all','home','sites','resumes'].includes(key) ? ` data-tab="${key}"` : '';
      return `<a href="${href}"${tab}${active === key ? ' aria-current="page"' : ''} title="${label}" aria-label="${label}">${icon(key)}<span>${label}</span></a>`;
    }).join('')}</nav>
    ${library ? '<details class="rail-topics"><summary>主题目录</summary><div class="side" id="side"></div></details>' : ''}
    <div class="rail-tools">
      ${library ? `<button id="search-btn" aria-label="搜索" title="搜索">${icon('search')}<span>搜索</span><kbd>/</kbd></button>
      <button id="basket-btn" aria-label="提示词篮子" title="提示词篮子">${icon('basket')}<span>提示词篮子</span><small data-basket-count>0</small></button>` : ''}
      ${atlas ? '' : '<button id="theme-btn" aria-label="切换明暗"></button>'}
      <a href="https://github.com/MoonFlower-King/-UI-" title="GitHub" aria-label="GitHub">${icon('source')}<span>GitHub</span></a>
    </div>`;
  const toggle = rail.querySelector('.rail-menu');
  const compact = matchMedia('(max-width: 700px)');
  function expand(open) {
    rail.classList.toggle('expanded', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '收起导航' : '展开导航');
  }
  toggle.onclick = () => expand(!rail.classList.contains('expanded'));
  rail.addEventListener('click', event => {
    if (event.target.closest('a, .rail-tools button')) expand(false);
  }, true);
  document.addEventListener('pointerdown', event => {
    if (!rail.contains(event.target)) expand(false);
  });
  document.addEventListener('focusin', event => {
    if (!rail.contains(event.target)) expand(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && rail.classList.contains('expanded')) {
      expand(false);
      toggle.focus();
    }
  });
  compact.addEventListener('change', () => expand(false));
})();
