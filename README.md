# Splitpot · Visual Coding 网站开发题包（SaaS 落地页 · expert）

本仓库是一道完整可交付的「B1 Visual Coding 网站开发」题目包：虚构英国独立酒吧与咖啡馆的夜间小费分摊 SaaS **Splitpot** 的英文落地页 + 可交互分摊器。四部分齐全：

| 部分 | 目录 | 内容 |
| --- | --- | --- |
| 1. 原始需求 | [`brief/`](brief/) | 三版演进需求：`v1.md`（按工时平分初版）→ `v2.md`（岗位系数、2.5% 手续费、最大余数法）→ `v3.md`（终版权威：校验、持久化、复制、重置、390px、技术约束） |
| 2. 输入素材 | [`assets/`](assets/) | 设计令牌 `design-tokens.json`、员工 `staff.json`、默认值 `money-defaults.json`、三张手写 SVG 线框 `wireframes/` |
| 3. 参考成品 | [`reference/`](reference/) | 可运行完整源码：Riot.js 9 单文件组件 + Vite 6 + TypeScript 5 + 原生 CSS 的两路由应用；`README.md` 含构建说明 |
| 4. 验收 rubric | [`rubric/`](rubric/) | 15 条是/否条件（视觉 V1–V5、功能 F1–F5、定量 Q1–Q5）+ 6 条补充检查，`checks.json` 含逐条可执行断言 |

另有 `PROVENANCE.md`（逐文件来源与授权）、`VERIFY.md`（真实实跑命令与输出）、`LICENSE`（代码 MIT / 素材 CC0）、`docs/screenshots/`（6 张参考截图）与 `docs/checks/`（构建与测试日志）。

## 仓库 URL

https://github.com/liaoyuqing/clawhunt-8335-splitpot

## 快速开始

```bash
cd reference
npm ci
npm run build
npm run test
npm run test:e2e
```

- 环境：Node 20+ 与 npm（实测 Node v22.22.2 / npm 11.12.1）；`npm run build` = `tsc --noEmit && vite build`；`npm run preview` 在 4173 端口（`--strictPort`）。
- 实测：构建通过 → 66 modules；Vitest **24 passed**；Playwright **20 passed**（15 条 rubric + 4 条 Extras + 1 条 Visual captures）。细节见 `VERIFY.md` 与 `docs/checks/*.log`。
- 页面：`#/` 首页（Hero、价值卡、三档定价、评价、FAQ、CTA）、`#/pool` 分摊器（金额输入、手续费开关、六人表格、复制/重置）。
- 无后端、无账号、无密钥、无外部网络请求；数据只在浏览器 localStorage 的 `splitpot-night` 键。

## 题型与场景

- 题型：**B1 Visual Coding 网站开发**（视觉编程 / 网站开发）。
- 场景：**SaaS 落地页**。本题以「小费分摊 / 夜结」这一细分方向实现，是已投十个 SaaS 落地页题之外的新方向；采用 Riot.js 9 组件化 .riot 文件与两路由（`#/`、`#/pool`）结构。
- 难度：expert。全题无真人采集数据；全部品牌、人名、场馆、评价与金额均为虚构演示。

## 目录速查

```text
brief/README.md, v1.md, v2.md, v3.md
assets/README.md, design-tokens.json, staff.json, money-defaults.json,
assets/wireframes/README.md, home-1440.svg, pool-1440.svg, pool-390.svg
reference/README.md, package.json, package-lock.json, tsconfig.json,
reference/vite.config.ts, vitest.config.ts, playwright.config.ts, index.html,
reference/src/…（8 个 .riot 组件、4 个 lib/ 模块、3 个 CSS）
reference/tests/splitpot.test.ts（24 用例）, reference/e2e/splitpot.spec.ts（20 用例）
rubric/checks.json, rubric/README.md
docs/checks/build.log, vitest.log, e2e.log
docs/screenshots/01-home-1440.png … 06-pool-copied-1440.png
PROVENANCE.md, VERIFY.md, LICENSE
```

## 证据入口

- 15 条 rubric 与参考测试的对应：`rubric/checks.json` → `checks[].referenceTest` 与 `reference/e2e/splitpot.spec.ts` 的测试标题逐字对应。
- 逐条实跑：`VERIFY.md` 的「15 条 rubric 实跑结果」表；完整输出在 `docs/checks/e2e.log`。
- 视觉证据：`docs/screenshots/01-home-1440.png`（首页 1440 整页）、`02-home-390.png`（首页 390）、`03-pool-1440.png`（分摊器 1440）、`04-pool-390.png`（390 卡片堆叠）、`05-pool-invalid-1440.png`（非法工时）、`06-pool-copied-1440.png`（复制成功）。
