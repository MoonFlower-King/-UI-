// 在已构建的本地预览上运行：node scripts/release-smoke.cjs <URL> [chromium|firefox|webkit]
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { chromium, firefox, webkit } = require('playwright-core');
const base = new URL(process.argv[2]);
const engine = process.argv[3] || 'chromium';
const examples = [
  ['卡片跟着鼠标动','3d-tilt'],['鼠标移过去卡片会歪','3d-tilt'],['3D Tilt','3d-tilt'],
  ['导航栏不动','sticky-header'],['往下滑标题一直在','sticky-header'],['背景跟着滚动','parallax'],
  ['按钮按下去有水波','ripple-effect'],['按钮吸住鼠标','magnetic-button'],['图片悬停放大','image-zoom'],
  ['灰条占位','skeleton-screen'],['松手弹一下','spring'],['从右边滑出菜单','drawer'],
  ['手机底部面板','bottom-sheet'],['复制成功小提示','toast'],['便当格','bento-grid'],
  ['图片高低错落','masonry'],['整屏吸附','scroll-snap'],['按住才确认','hold-to-confirm'],
  ['开关滑动','toggle-switch'],['快捷键搜索命令','command-palette'],['半透明磨砂','glassmorphism'],
  ['点赞撒花','particle-burst'],['卡片依次出现','stagger'],['Motion Path','motion-path'],
  ['视差滚动','parallax'],['Stepper Progress','stepper-progress'],['渐进式模糊加载','progressive-blur'],
  ['Bottom Sheet','bottom-sheet'],['ZX-不存在-999',null],['明天哪里下雨',null]
];
async function run() {
  const browser = await ({ chromium, firefox, webkit })[engine].launch(
    process.env.JY_TEST_BROWSER ? {executablePath:process.env.JY_TEST_BROWSER} : {}
  );
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(6500);
    const visit = path => page.goto(new URL(path, base).href);
    await visit('./');
    await page.locator('[data-category=resumes]').waitFor();
    for (const [query, target] of examples) {
      await page.locator('#q').fill(query);
      const ids = await page.locator('.card:visible').evaluateAll(cards => cards.slice(0,3).map(card => window.GLOSSARY.terms.find(term => term.id === card.dataset.term)?.kit || card.dataset.term));
      assert(target ? ids.includes(target) : ids.length === 0, query + ' → ' + ids);
    }
    await page.locator('#translate-query').click();
    assert.equal(await page.locator('#feel').inputValue(),examples.at(-1)[0]);
    await visit('./');
    await page.locator('[data-category=resumes]').waitFor();
    assert.equal(await page.locator('#list .card').count(),48);
    const total = await page.evaluate(() => window.JY_ATLAS.entries.length);
    assert(total > 48);
    assert.equal(await page.locator('#count').innerText(), total + ' 个演示');
    await page.locator('#more').click();
    assert.equal(await page.locator('#list .card').count(),96);
    const counts = await page.locator('#chips [data-category]:not([data-category=all]) small').allTextContents();
    assert.equal(counts.reduce((sum, count) => sum + Number(count), 0), total);
    await page.locator('.rail-menu').click();
    await page.locator('#rail-links a[href="#websites"]').click();
    assert.equal(await page.locator('#rail-links a[aria-current=page]').getAttribute('href'),'#websites');
    const overview = page.locator('.website-overview');
    assert.equal(await overview.count(),9);
    assert.equal(await page.locator('#count').innerText(),'9 种类型 · 117 个演示');
    const portfolioCard = overview.filter({ has: page.locator('a[href="#cat-site-portfolio"]') });
    assert((await portfolioCard.locator('h3').innerText()).startsWith('作品集'));
    await portfolioCard.click({ position: { x:35, y:35 } });
    await page.waitForURL('**/#cat-site-portfolio');
    assert.equal(await page.locator('#collection-title').innerText(),'作品集');
    assert.deepEqual([...new Set(await page.locator('.website-card .card-type').allTextContents())], ['作品集']);
    await page.goBack();
    await overview.first().waitFor();
    await page.locator('#q').fill('摄影集');
    await page.locator('#site-photo-film .zh').click();
    await page.frameLocator('#m-preview iframe').locator('.pg-photo').waitFor();
    await page.waitForFunction(() => document.querySelector('#m-prompt').textContent.includes('风格'));
    await page.locator('[data-tab=code]').click();
    await page.waitForFunction(() => document.querySelector('#m-code').textContent.includes('pg-photo'));
    await page.locator('#m-same-type').click();
    await page.waitForURL('**/#cat-site-photo');
    assert.equal(await page.locator('#q').inputValue(),'');
    assert.equal(await page.locator('#collection-title').innerText(),'摄影集');
    await page.locator('#website-types [data-topic=websites]').click();
    await overview.first().waitFor();
    await page.locator('#website-types [data-topic=cat-site-portfolio]').click();
    await page.locator('#site-portfolio-brutal .zh').click();
    await page.locator('#m-same-style summary').click();
    const related = page.locator('#m-style-pages button').first();
    const relatedTitle = await related.innerText();
    await related.click();
    assert((await page.locator('#m-title').innerText()).startsWith(relatedTitle));
    await page.keyboard.press('Escape');
    await visit('#site-photo-film');
    await page.locator('#site-photo-film .zh').waitFor();
    await page.locator('[data-category=resumes]').click();
    const resumeTotal = await page.evaluate(() => window.JY_ATLAS.entries.filter(term => term.cat.startsWith('resume-')).length);
    assert(resumeTotal > 100);
    assert.equal(await page.locator('#count').innerText(), resumeTotal + ' 个演示');
    assert.equal(await page.locator('#list .card').count(),48);
    await page.locator('#more').click();
    assert.equal(await page.locator('#list .card').count(),96);
    await page.locator('#more').click();
    assert.equal(await page.locator('#list .card').count(), resumeTotal);
    assert.equal(await page.locator('#component-topic option[value="cat-hover"]').count(),0);
    await page.locator('#component-topic').selectOption('cat-resume-research');
    assert.equal(await page.locator('#list .card').count(),9);
    await page.locator('#list .zh').first().click();
    await page.frameLocator('#m-preview iframe').locator('article.cv').first().waitFor();
    await page.waitForFunction(() => document.querySelector('#m-prompt').textContent.includes('研究方向'));
    await page.keyboard.press('Escape');
    await page.locator('[data-category=all]').click();
    await page.locator('#component-topic').selectOption('EP02');
    assert.equal(await page.locator('#list .card').count(),6);
    await page.locator('#list .zh').first().click();
    await page.locator('#m-prompt:visible').waitFor();
    await page.locator('[data-tab=code]').click();
    for (let i=0;i<12;i++) {
      await page.keyboard.press('Tab');
      assert(await page.evaluate(()=>document.querySelector('#modal').contains(document.activeElement)));
    }
    await page.keyboard.press('Escape');
    const picks = await page.evaluate(()=>window.JY_FEATURED);
    assert.equal(picks.length,12);
    for (const item of picks) {
      const res = await page.request.get(new URL('works/'+item.id+'/',base).href);
      assert(res.ok()); assert((await res.text()).includes('og:image'));
      const image = await page.request.get(new URL('assets/featured/'+item.id+'.png',base).href);
      assert(image.ok()); assert.equal((await image.body()).subarray(1,4).toString(),'PNG');
      await visit('works/'+item.id+'/');
      await page.waitForFunction(id=>document.querySelector('.ask [data-copy]')?.dataset.copy === id,item.id);
      await page.waitForFunction(()=>document.querySelector('#preview')?.contentDocument?.body?.childElementCount>0);
      assert((await page.locator('.ask p').first().innerText()).trim());
      await page.locator('#v-code').click(); assert((await page.locator('#code').innerText()).trim());
    }
    await visit('ui/index.html#cat-layout');
    const dictionaryCards = page.locator('.preview-card');
    const firstDictionaryCard = dictionaryCards.first();
    await firstDictionaryCard.locator('.thumb.ready').waitFor();
    assert.equal(await dictionaryCards.count(),28);
    assert.equal(await page.locator('#main .grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length),2);
    const basketButton = firstDictionaryCard.locator('[data-add]');
    await basketButton.click();
    assert.equal(await basketButton.getAttribute('aria-pressed'),'true');
    await basketButton.click();
    assert.equal(await basketButton.getAttribute('aria-pressed'),'false');
    await firstDictionaryCard.locator('.card-title a').click();
    await page.locator('.ask').waitFor();
    await page.goBack();
    await firstDictionaryCard.waitFor();
    await visit('ui/index.html#sites');
    await page.locator('.preview-card .thumb.ready').first().waitFor();
    await visit('ui/index.html#home');
    await page.locator('#answer .preview-card .thumb.ready').first().waitFor();
    assert(await page.locator('#answer .preview-grid').evaluate(grid => grid.compareDocumentPosition(document.querySelector('.say-this')) & Node.DOCUMENT_POSITION_FOLLOWING));
    await visit('ui/prompts.html');
    assert((await page.locator('.mix-mount').first().boundingBox()).y < 240);
    await page.locator('.mix-detail-link').first().click();
    await page.locator('#mix-detail .thumb.ready').waitFor();
    await page.locator('#mix-detail [data-copy-one]').waitFor();
    await page.locator('#mix-detail [data-copy-en]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#mix-detail').waitFor({state:'hidden'});
    await page.locator('.pick-btn').first().click();
    await page.locator('#mix-bar').click();
    await page.locator('.comp-picks li').first().waitFor();
    await page.locator('[data-lang=en]').click(); await page.locator('#out:not([disabled])').waitFor();
    await page.reload(); await page.locator('#mix-bar').click();
    assert.equal(await page.locator('.comp-picks li').count(),1);
    await visit('ui/#resumes');
    await page.locator('#resume-q').fill('前端工程师');
    assert.equal(await page.locator('#resume-results').innerText(), '找到 6 套');
    const newTemplate = page.locator('.card-title a[href="#resume-frontend-rail"]');
    assert.equal(await newTemplate.textContent(), '前端工程师 · 左栏速览');
    await newTemplate.click();
    await page.locator('.detail-head h1').filter({hasText:'前端工程师'}).waitFor();
    await page.goBack();
    assert.equal(await page.locator('#resume-q').inputValue(), '前端工程师');
    await page.locator('.card:has(a[href="#resume-frontend-rail"]) .use-template').click();
    await page.waitForFunction(() => document.querySelector('#styles')?.value === 'frontend-rail');
    assert.equal(await page.locator('#styles option').count(), resumeTotal);
    await page.frameLocator('#frame').locator('.cv.tpl-frontend-rail .cv-side').waitFor();
    assert((await page.locator('#src').inputValue()).includes('组件库'));
    await page.locator('#langs [data-lang=en]').click();
    assert((await page.locator('#src').inputValue()).includes('Design System Migration'));
    await page.locator('#langs [data-lang=zh]').click();
    await visit('ui/#cat-resume-research');
    await page.locator('.use-template').first().click();
    await page.waitForFunction(() => document.querySelector('#styles')?.value === 'research-abstract');
    assert((await page.locator('#src').inputValue()).includes('研究方向'));
    await page.locator('#src').fill('# Release QA');
    await page.locator('#styles').selectOption('decision-log');
    assert.equal(await page.locator('#src').inputValue(), '# Release QA');
    await page.reload();
    assert.equal(await page.locator('#src').inputValue(),'# Release QA');
    const download = page.waitForEvent('download');
    await page.locator('#dl-md').click();
    assert.equal(await readFile(await (await download).path(),'utf8'),'# Release QA');
    await page.locator('#src').fill('# QA\n\n## Projects\n'+Array.from({length:100},(_,i)=>'- Project item '+i).join('\n'));
    await page.waitForFunction(()=>Number(document.querySelector('#pages').textContent.match(/\d+/)?.[0]) > 1);
    await page.route('**/data/prompt-code/**', route => route.abort());
    await visit('ui/prompts.html');
    const retry = page.locator('.mix-mount > button').first();
    await retry.waitFor();
    await page.unroute('**/data/prompt-code/**');
    await retry.click();
    await page.locator('.mix-mount .ready').first().waitFor();
    assert.deepEqual(errors,[]);
    console.log(engine+' passed: 30 searches, 12 share pages and works, keyboard, mixer, draft persistence and export');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode=1; });
