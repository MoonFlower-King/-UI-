// 示例简历（中文 / 英文各一份），写法见 resume-core.js 开头的说明。
// 人物、公司、学校、项目、网址全部是虚构的（域名用保留的 .example，电话是占位号），只为演示程序员简历该写什么：
// 技术栈分类写、经历用数字说成果、项目带链接和星标、单列一栏开源贡献。
(function (g) {
  const zh = `# 林舟
> 后端 / 基础设施工程师 · 7 年经验 · 专注高并发与可观测性

- 邮箱: linzhou@mail.example
- 电话: 138-0000-0000
- 城市: 杭州
- GitHub: github.example/linzhou
- 博客: linzhou.example

## 个人简介
7 年后端经验，做过支付、消息队列和监控平台。习惯先写设计文档再写代码，喜欢把“偶尔出问题”的系统改成“出了问题马上知道”。

## 技术栈
- 语言: Go, Rust, TypeScript, Python, SQL
- 后端: gRPC, Kafka, Redis, PostgreSQL, ClickHouse
- 基础设施: Kubernetes, Terraform, Prometheus, OpenTelemetry
- 工具: Linux, Git, GitHub Actions, Grafana

## 工作经历
### 远帆科技 | 高级后端工程师 · 技术负责人 | 2022.03 - 至今
- 主导支付核心从单体拆分为 14 个服务，发布频率从每周 1 次提高到每天 6 次
- 设计基于 Kafka 的对账流水线，日处理 **3.2 亿**条记录，延迟从小时级降到 90 秒
- 搭建全链路追踪，线上故障平均定位时间从 47 分钟缩短到 8 分钟
- 带 5 人小组，建立代码评审和值班制度，新人上手时间缩短一半
技术栈: Go, Kafka, PostgreSQL, Kubernetes, OpenTelemetry

### 青石数据 | 后端工程师 | 2019.07 - 2022.02
- 负责实时指标平台的写入链路，单集群峰值写入 120 万点/秒
- 把查询层从 MySQL 迁到 ClickHouse，常用报表查询从 12 秒降到 0.4 秒
技术栈: Go, ClickHouse, Redis, gRPC

## 项目经历
### tidewatch | github.example/linzhou/tidewatch | ★ 2.4k
开源的轻量服务监控工具：一个二进制文件，配置 3 行就能给 HTTP / gRPC 服务加上健康检查和告警。
- 支持 Prometheus 指标导出和飞书、Slack、邮件告警
- 被多家中小团队用于生产环境，收到 60+ 位外部贡献者的 PR
技术栈: Go, Prometheus, SQLite

## 开源贡献
- 为一个主流 Go 消息队列客户端修复消费组重平衡时的消息重复问题（PR 已合并）
- 在本地技术大会分享《把对账做成流水线》，讲稿和代码已开源

## 教育经历
### 东湖理工大学 | 计算机科学与技术 · 本科 | 2015 - 2019
- 校 ACM 集训队成员，省赛二等奖；英语 CET-6，能用英文读写技术文档、开会
`;

  const en = `# Lin Zhou
> Backend / Infrastructure Engineer · 7 years · High-throughput systems & observability

- Email: linzhou@mail.example
- Phone: +86 138-0000-0000
- Location: Hangzhou, China
- GitHub: github.example/linzhou
- Blog: linzhou.example

## Summary
Backend engineer with 7 years across payments, message queues and monitoring. I write the design doc before the code, and I like turning systems that "sometimes break" into systems that tell you the moment they do.

## Skills
- Languages: Go, Rust, TypeScript, Python, SQL
- Backend: gRPC, Kafka, Redis, PostgreSQL, ClickHouse
- Infra: Kubernetes, Terraform, Prometheus, OpenTelemetry
- Tools: Linux, Git, GitHub Actions, Grafana

## Experience
### Farsail Tech | Senior Backend Engineer · Tech Lead | Mar 2022 - Present
- Split the payment core from a monolith into 14 services; releases went from once a week to 6 times a day
- Designed a Kafka-based reconciliation pipeline processing **320M** records a day, cutting latency from hours to 90 seconds
- Rolled out end-to-end tracing; mean time to locate incidents dropped from 47 to 8 minutes
- Lead a team of 5; set up code review and on-call rotations, halving new-hire ramp-up time
Stack: Go, Kafka, PostgreSQL, Kubernetes, OpenTelemetry

### Bluestone Data | Backend Engineer | Jul 2019 - Feb 2022
- Owned the ingestion path of the real-time metrics platform, peaking at 1.2M points/s per cluster
- Migrated the query layer from MySQL to ClickHouse; common reports went from 12 s to 0.4 s
Stack: Go, ClickHouse, Redis, gRPC

## Projects
### tidewatch | github.example/linzhou/tidewatch | ★ 2.4k
A lightweight open-source service monitor: one binary and three lines of config add health checks and alerts to any HTTP / gRPC service.
- Exports Prometheus metrics; alerts via Lark, Slack and email
- Used in production by several small teams, with PRs from 60+ outside contributors
Stack: Go, Prometheus, SQLite

## Open Source
- Fixed duplicate deliveries during consumer-group rebalancing in a popular Go message-queue client (PR merged)
- Spoke at a local tech conference on "Reconciliation as a Pipeline"; slides and code are open source

## Education
### Donghu Institute of Technology | B.Eng. in Computer Science | 2015 - 2019
- University ACM team; second prize at the provincial contest
`;

  g.JY_RESUME_SAMPLE = { zh, en };
  // 虚构的求职示例，按投递场景共用，中英文内容对应。
  g.JY_RESUME_EXAMPLES = {
    campus: {
      zh: `# 陈予安
> 软件工程应届生 · 前端方向
- 邮箱: hello@example.org

## 教育背景
### 海岬学院 · 软件工程 | 2022–2026
以浏览器性能为毕业设计方向，选修交互设计与数据库。

## 课程作品
### 校园自习室预约 | 2025
负责无障碍表单与预约状态。用键盘走通预约、取消和错误恢复。

## 实习实践
### 前端实习生 · 栖石工作室 | 2025
将重复的登记表整理为三个可复用组件，并编写接入样例。

## 毕业设计
### 弱网下的课程检索 | 2026
- 在模拟校园网络下比较三种缓存策略，记录从输入到首条结果出现的时间。
- 把重复搜索与无结果的情况单独回归，整理成可重放的测试清单。

## 校园协作
### 学生开发社 · 项目协调 | 2024–2025
- 组织四次走查，邀请新生独立完成预约，将失败步骤转成修复任务。
- 整理贡献指南并带两位新同学完成第一次提交。

## 技能
- 开发: TypeScript, CSS, SQLite`,
      en: `# Yuan Chen
> Software Engineering Graduate · Frontend
- Email: hello@example.org

## Education
### Cape College · Software Engineering | 2022–2026
Studied interaction design and databases, with a capstone in browser performance.

## Course Projects
### Study Room Booking | 2025
Built accessible forms and reservation states. Tested booking, cancellation and recovery using only the keyboard.

## Internship
### Frontend Intern · Stone Studio | 2025
Turned recurring registration forms into three reusable components and wrote integration examples.

## Capstone
### Course search on slow connections | 2026
- Compared three cache strategies on a simulated campus network and timed the first result.
- Built repeatable checks for duplicate queries and empty results.

## Campus Activities
### Project Coordinator · Student Developers | 2024–2025
- Ran four walkthroughs with incoming students and turned missed steps into fixes.
- Wrote the contribution guide and helped two new members land their first changes.

## Skills
- Development: TypeScript, CSS, SQLite`,
    },
    research: {
      zh: `# 沈禾
> 研究工程师 · 信息检索
- 邮箱: hello@example.org

## 研究方向
### 低资源检索评测
关注样本稀缺时的排序稳定性，维护可复现的离线评测流程。

## 实验经历
### 小样本检索对照实验 | 2024–2026
固定数据切分与随机种子，对照三种排序策略；为每次运行保存配置和误差区间。

## 研究产出
### 复现实验手册 | 2025
整理数据字典、标注约定和失败样例，供其他研究者复核。

## 复现实践
### 误差分层与人工复核 | 2024–2025
- 按查询长度和主题覆盖拆解失败样本，避免总体均值掩盖尾部表现。
- 由两名标注者独立复核分歧，再更新边界样本与判定说明。

## 教育背景
### 海岬学院 · 计算机硕士 | 2022–2024
研究课题围绕小样本检索，完成数据准备、基线复现与公开答辩。

## 方法与工具
- 方法: 对照实验, 误差分析
- 工具: Python, DuckDB`,
      en: `# He Shen
> Research Engineer · Information Retrieval
- Email: hello@example.org

## Research Focus
### Low-resource retrieval
Study ranking stability with limited examples and maintain a reproducible offline evaluation process.

## Experiments
### Few-shot retrieval benchmark | 2024–2026
Compared three ranking strategies with fixed splits and seeds. Archived configuration and uncertainty estimates for each run.

## Research Outputs
### Reproduction handbook | 2025
Documented the data dictionary, annotation conventions and failed cases for independent review.

## Reproduction Work
### Stratified error review | 2024–2025
- Grouped failures by query length and topic coverage to reveal long-tail behavior.
- Used independent annotation reviews to refine the rubric for boundary cases.

## Education
### MSc in Computing · Cape College | 2022–2024
Prepared the dataset, reproduced retrieval baselines and defended the findings.

## Methods and Tools
- Methods: Controlled trials, Error analysis
- Tools: Python, DuckDB`,
    },
    delivery: {
      zh: `# 许岑
> 产品工程师 · 业务系统交付
- 邮箱: hello@example.org

## 交付范围
### 现场服务工单系统
负责从需求验证、原型到灰度上线，协调客服与移动端团队。

## 代表项目
### 离线巡检工具 | 2024–2025
为离线变更设计冲突提示；上线前用断网、重复提交和恢复同步三条链路验收。

## 工作经历
### 产品工程师 · 岸线软件 | 2022–2025
为交付包增加演示数据与回退文档，带客户完成首次独立部署。

## 验收与移交
### 从试点到区域上线 | 2025
- 将“现场可用”拆成首次同步、离线填报、恢复上传三组可重复执行的验收任务。
- 和客户运维一起演练回退，记录每一步所需权限、耗时与联系人。

## 交付复盘
### 巡检记录重复入库 | 2025
定位到重试队列缺少稳定标识，为已有任务补充去重后再回放历史样本。

## 交付工具
- 原型: Figma, HTML
- 开发: TypeScript, PostgreSQL`,
      en: `# Cen Xu
> Product Engineer · Delivery Systems
- Email: hello@example.org

## Delivery Scope
### Field service work orders
Owned discovery, prototyping and rollout with support and mobile teams.

## Selected Project
### Offline inspection tool | 2024–2025
Designed conflict handling and verified disconnects, duplicate submissions and sync recovery before release.

## Experience
### Product Engineer · Shoreline Software | 2022–2025
Added demo data and rollback notes, then guided the client through its first independent deployment.

## Acceptance and Handoff
### From pilot to regional rollout | 2025
- Defined repeatable acceptance tasks for first sync, offline entry and upload recovery.
- Rehearsed rollback with operations and documented access, timing and ownership.

## Delivery Review
### Duplicate inspection records | 2025
Traced duplicates to missing stable identifiers, then replayed old samples after deduplication.

## Toolkit
- Prototyping: Figma, HTML
- Engineering: TypeScript, PostgreSQL`,
    },
    leadership: {
      zh: `# 林序
> 技术负责人 · 平台工程
- 邮箱: hello@example.org

## 团队范围
### 研发效能小组
负责发布平台与开发体验，与三个业务团队共同制定服务目标。

## 管理经历
### 平台组负责人 · 星桥科技 | 2022–2026
建立轮值与事故复盘机制；将平台需求按业务影响排序，每月公开交付进度。

## 关键决策
### 渐进式发布改造 | 2024
从一个试点服务开始验证回退时间，达成约定指标后才推广到其他团队。

## 组织建设
### 建立服务负责人机制 | 2023–2025
- 为关键服务指定负责人和备份，明确值班交接、发布例外和事故通报方式。
- 与成员共同制定季度成长目标，按实际承担的决策范围复盘。

## 业务协作
### 平台采用评审 | 2025
每月邀请业务团队演示一次真实接入，把共性阻碍列入平台迭代计划。

## 管理能力
- 团队: 招聘, 辅导, 绩效沟通
- 技术: SLO, CI/CD`,
      en: `# Xu Lin
> Engineering Lead · Platform
- Email: hello@example.org

## Team Scope
### Developer productivity group
Owned release tooling and developer experience, defining service objectives with three product teams.

## Leadership
### Platform Lead · Starbridge Systems | 2022–2026
Introduced incident reviews and rotations. Prioritized platform work by business impact and shared progress monthly.

## Decisions
### Progressive delivery rollout | 2024
Piloted rollback timing with one service and expanded only after the team met its agreed targets.

## Team Development
### Service ownership program | 2023–2025
- Assigned primary and backup owners and clarified on-call handoffs and release exceptions.
- Agreed on quarterly growth goals and reviewed actual decision scope with each engineer.

## Partnerships
### Platform adoption review | 2025
Invited product teams to demonstrate a real integration each month and prioritized shared blockers.

## Capabilities
- People: Hiring, Coaching, Performance feedback
- Systems: SLO, CI/CD`,
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
