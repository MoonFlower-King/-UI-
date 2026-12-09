// 新模板的内容和版式分开维护。每个场景配六套，分别突出经历、项目、证书或技能。
(function (g) {
  const { SERIF, MONO } = g.JY_RESUME.FONTS;
  const styles = {
    chronology: ['履历顺序', 'Chronological', 'single', '姓名居中、联系方式横排，工作经历置顶，右侧对齐日期。', 'Center the name and contact line, put work history first, and right-align dates.', `
.cv-head { display: grid; justify-items: center; text-align: center; }
.cv-contact { display: flex; flex-wrap: wrap; justify-content: center; gap: 2mm 5mm; }
.sec-title { border-bottom: 1px solid var(--line); padding-bottom: 1mm; }
.cv svg { display: none; }`],
    narrative: ['简介优先', 'Profile First', 'single', '左对齐衬线姓名，简介位于正文首段，板块标题后接细线。', 'Use a left-aligned serif name, lead with the profile, and extend each section label with a thin rule.', `
:root { --font-head: ${SERIF}; --name-size: 36px; }
.cv-head { border: 0; margin-bottom: 0; }
.sec-title { display: flex; align-items: center; gap: 3mm; }
.sec-title::after { content: ""; flex: 1; height: 1px; background: var(--line); }
.cv-main > .sec:first-child { background: var(--chip); padding: 4mm 5mm; border-left: 2px solid var(--accent); }`],
    evidence: ['证据优先', 'Evidence First', 'single', '页首用一条粗横线，重点项目占正文首块，条目用浅边框区分。', 'Use a bold top rule, lead with the selected project, and outline each entry.', `
.cv-head { border-top: 4px solid var(--accent); padding-top: 5mm; }
.sec-title { letter-spacing: .02em; font-size: 14px; }
.en { border: 1px solid var(--line); padding: 3mm 4mm; }
.cv-main > .sec:first-child .en { border-left: 3px solid var(--accent); }`],
    compact: ['精简一页', 'Compact', 'single', '缩小段落间距，联系方式横排，保留清楚的职位和日期层级。', 'Tighten section spacing, place contacts inline, and keep role titles and dates easy to distinguish.', `
:root { --size: 12px; --name-size: 26px; }
.cv-head { margin-bottom: 4mm; padding-bottom: 3mm; }
.cv-contact { display: flex; flex-wrap: wrap; gap: 1mm 4mm; }
.cv svg { display: none; }
.sec { margin-top: 3.4mm; }
.sec-title { font-size: 11.5px; margin-bottom: 1mm; text-transform: none; }
.en { margin-top: 2mm; }
.pts li { margin: .25mm 0; }`],
    rail: ['左栏速览', 'Left Rail', 'side-left', '浅色左栏集中展示联系方式和技能清单，右栏完整展开工作经历。', 'Use a shaded left rail for contact details and skill lists, with work history in the main column.', `
:root { --side-w: 52mm; }
.cv-head { border-bottom: 2px solid var(--accent); }
.cv-side { padding: 4mm; background: var(--chip); border-top: 2px solid var(--accent); }
.cv-side .ct-k { display: inline; }
.cv-side .ct { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; }
.cv-side .ct svg { display: none; }`],
    reference: ['右栏索引', 'Right Reference', 'side-right', '右栏用细竖线区分简短清单，主栏按岗位重点展开。', 'Separate short lists with a fine rule in the right column and keep the main column for role-specific evidence.', `
:root { --side-w: 49mm; --font-head: ${SERIF}; }
.cv-head { border: 0; }
.cv-side { border-inline-start: 1px solid var(--line); padding-inline-start: 5mm; }
.cv-main .sec-title { border-top: 1px solid var(--line); padding-top: 2mm; }
.cv-side .kv dd span { display: block; background: transparent; padding: 0; }`],
    ledger: ['条目账簿', 'Ledger', 'single', '每条经历用细线分隔，日期使用等宽字，适合快速对照任职和项目。', 'Separate entries with rules and use monospaced dates for quick comparison across roles and projects.', `
.cv-head { align-items: start; border-bottom: 3px double var(--accent); }
.cv-contact { grid-template-columns: repeat(2, auto); }
.sec-title { font: 700 12px/1.35 var(--mono); }
.en { border-bottom: 1px solid var(--line); padding-bottom: 2.5mm; }
.en-date { color: var(--accent); }`],
    band: ['横幅简报', 'Banner Brief', 'single', '姓名和联系方式放在通栏色块，正文采用宽单栏和带短竖线的标题。', 'Put the name and contacts in a full-width band and use a wide body with short vertical rules at section headings.', `
.cv-head { background: var(--accent); color: #fff; padding: 5mm; border: 0; }
.cv-head :is(.cv-tag, .cv-contact, svg) { color: inherit; }
.sec-title { border-inline-start: 3px solid var(--accent); padding-inline-start: 2.5mm; }
.cv-name { font-size: 34px; }`],
    portfolio: ['作品版面', 'Portfolio Spread', 'single', '大号衬线姓名，作品和案例居首，左侧编号标出各板块。', 'Use a large serif name, lead with selected work, and number the sections on the left.', `
:root { --font-head: ${SERIF}; --name-size: 38px; }
.cv-head { border-bottom: 2px solid var(--ink); }
.cv-main { counter-reset: section; }
.sec-title { color: var(--ink); border-bottom: 1px solid var(--line); padding-bottom: 1.5mm; }
.sec-title::before { counter-increment: section; content: counter(section, decimal-leading-zero) " "; color: var(--accent); font: 600 11px var(--mono); margin-right: 2mm; }
.en-title { font-size: 16px; }`],
    dossier: ['项目档案', 'Project Dossier', 'side-right', '主栏以项目条目开篇，右栏用浅底陈列短清单，日期放到条目标题下方。', 'Lead with projects in the main column, group short lists on a shaded right rail, and place dates on their own line.', `
:root { --side-w: 46mm; }
.cv-head { border-top: 3px solid var(--accent); padding-top: 4mm; }
.cv-side { background: var(--chip); padding: 4mm; }
.en-date { flex-basis: 100%; margin-left: 0; }
.cv-main .en { padding-inline-start: 3mm; border-inline-start: 2px solid var(--line); }`],
    academic: ['学术正刊', 'Academic Journal', 'single', '衬线姓名居中，正文使用窄字距衬线体，学历、发表和研究按章节排列。', 'Center a serif masthead, use a serif body, and give education, publications, and research clear section headings.', `
:root { --font: ${SERIF}; --name-size: 34px; --size: 13px; }
.cv-head { display: grid; justify-items: center; border-bottom: 3px double var(--ink); }
.cv-contact { display: flex; flex-wrap: wrap; justify-content: center; gap: 2mm 5mm; }
.cv svg { display: none; }
.sec-title { color: var(--ink); font-size: 15px; text-transform: none; letter-spacing: 0; }
.en-title { font-weight: 700; }`],
    milestones: ['里程碑', 'Milestones', 'single', '条目左侧用圆点和纵线串联，任职和项目日期仍放在各自标题旁。', 'Connect entries with a left-side line and dots while keeping dates beside the relevant title.', `
.cv-head { border: 0; }
.sec-title { background: var(--chip); padding: 1.5mm 3mm; }
.en { position: relative; margin-inline-start: 2mm; padding: 0 0 2mm 4mm; border-inline-start: 1px solid var(--line); }
.en::before { content: ""; position: absolute; inset: 5px auto auto -3px; width: 5px; height: 5px; border-radius: 50%; background: var(--accent); }`],
    matrix: ['技能矩阵', 'Skills Matrix', 'single', '把首组技能清单排成两列，再写经历，窄屏和多页打印仍能展开正文。', 'Set the leading skills list in two columns before the experience sections and stack it on small screens.', `
.cv-head { border-bottom: 2px solid var(--ink); }
.cv-main > .sec-list:first-child { padding: 3.5mm; background: var(--chip); }
.cv-main > .sec-list:first-child .pts { columns: 2; column-gap: 6mm; margin: 0; }
.pts li { break-inside: avoid; }
@media screen and (max-width: 480px) { .cv-main > .sec-list:first-child .pts { columns: 1; } }`],
    split: ['侧栏名片', 'Contact Sidebar', 'side-left', '姓名用粗体，左栏深色底陈列联系方式和技能，主栏以项目或资历开篇。', 'Use a bold name and a dark left rail for contact details and skills, then open the main column with a project or credential.', `
:root { --side-w: 54mm; --name-size: 36px; }
.cv-head { border: 0; padding-bottom: 1mm; }
.cv-side { padding: 5mm; color: white; background: var(--accent); --chip: rgba(255,255,255,.2); }
.cv-side :is(.sec-title, .cv-contact, svg) { color: inherit; }
.cv-main .sec-title { border-bottom: 1px solid var(--line); padding-bottom: 1mm; }`],
    credentials: ['资历索引', 'Credentials Index', 'single', '把学历、证书或代表发表放在页首内容区，条目用浅色横条分隔。', 'Lead with education, certifications, or selected publications and separate entry headings with pale bars.', `
:root { --font-head: ${SERIF}; --name-size: 33px; }
.cv-head { align-items: center; border: 0; }
.en-head { padding: 1mm 2mm; background: var(--chip); }
.sec-title { color: var(--ink); font-size: 14px; text-decoration: underline; text-underline-offset: 4px; }`],
    brief: ['经历简报', 'Career Brief', 'side-right', '正文首段用横框标出岗位摘要，右栏展示技能清单。', 'Frame the opening profile, with skills at a glance in the right column.', `
:root { --side-w: 51mm; }
.cv-head { padding-top: 4mm; border-top: 1px solid var(--line); }
.cv-main > .sec:first-child { padding: 3mm 4mm; border: 1px solid var(--line); border-top: 3px solid var(--accent); }
.cv-side .sec-title { color: var(--ink); text-transform: none; letter-spacing: 0; }
.cv-side { padding: 3mm; background: var(--chip); }`],
  };
  const roleGroups = {
    engineering: '工程与数据', product: '产品与设计', growth: '增长与客户', business: '咨询与财务',
  };
  Object.assign(g.JY_RESUME_GROUPS, roleGroups);

  const leads = {
    chronology: 'experience', narrative: 'profile', evidence: 'project', compact: 'experience',
    rail: 'experience', reference: 'experience', ledger: 'experience', band: 'profile',
    portfolio: 'project', dossier: 'project', academic: 'credential', milestones: 'experience',
    matrix: 'skills', split: 'project', credentials: 'credential', brief: 'profile',
  };
  const contactSide = new Set(['rail', 'split']);
  const address = {
    zh: '- 邮箱：wen@work.example\n- 城市：杭州\n- 主页： https://wen.work.example',
    en: '- Email: wen@work.example\n- Location: Hangzhou\n- Website: https://wen.work.example',
  };
  const headings = {
    zh: { profile: '职业简介', experience: '工作经历', project: '代表项目', skills: '核心技能', credential: '教育与资历' },
    en: { profile: 'Profile', experience: 'Experience', project: 'Selected Project', skills: 'Skills', credential: 'Education & Credentials' },
  };

  function example(profile, first, lang) {
    const { role, summary, job, previous, project, skills, credential, labels = {} } = profile[lang];
    const [jobTitle, employer, ...achievements] = job;
    const [previousTitle, previousEmployer, previousDates, previousOutcome] = previous;
    const [projectTitle, ...outcomes] = project;
    const bullets = list => list.map(line => `- ${line}`).join('\n');
    const sections = {
      profile: summary,
      experience: `### ${jobTitle} | ${employer} | 2022–2026\n${bullets(achievements)}

### ${previousTitle} | ${previousEmployer} | ${previousDates}
- ${previousOutcome}`,
      project: `### ${projectTitle} | 2025\n${bullets(outcomes)}`,
      skills: bullets(skills),
      credential: `### ${credential[0]} | ${credential[1]}`,
    };
    const order = [first, ...Object.keys(sections).filter(key => key !== first)];
    return [`# ${lang === 'zh' ? '温宁' : 'Ning Wen'}\n> ${role}\n${address[lang]}`,
      ...order.map(key => `## ${labels[key] || headings[lang][key]}\n${sections[key]}`)].join('\n\n');
  }

  for (const profile of g.JY_RESUME_PROFILES) {
    for (const variant of profile.variants) {
      const [zh, en, layout, description, englishDescription, css] = styles[variant];
      const title = `${profile.zh.role} · ${zh}`;
      const titleEn = `${profile.en.role} · ${en}`;
      g.JY_RESUME_STYLES.push({
        id: `${profile.id}-${variant}`, zh: title, en: titleEn, group: profile.group, layout,
        term: `${en} ${zh}`, use: description,
        keywords: [...profile.search, layout === 'single' ? '单栏 single column' : '双栏 two columns'],
        contactSide: contactSide.has(variant),
        desc: `${title}。${description} 强调色 ${profile.accent}。`,
        descEn: `${titleEn}. ${englishDescription} Accent color: ${profile.accent}.`,
        example: { zh: example(profile, leads[variant], 'zh'), en: example(profile, leads[variant], 'en') },
        css: `:root { --accent: ${profile.accent}; }\n${css}`,
      });
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
