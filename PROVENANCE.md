# 素材来源与授权说明（PROVENANCE）

本仓库是 CedarWorks 为「B1 Visual Coding 网站开发 · SaaS 落地页」题目包原创制作的完整题包。**所有内容均为虚构演示，不含任何真实生产数据、有效凭证、个人隐私或无权对外交付的第三方内容。**

## 授权总则

- **代码**（`reference/src/`、`reference/tests/`、`reference/e2e/`、配置文件）：**MIT License**（全文见 `LICENSE` 的 MIT 段）。可复制、修改、分发、商用、再许可。
- **素材**（`assets/**`、`brief/**`、`rubric/**`、`docs/**`、README 文本与三张线框 SVG）：**CC0-1.0** 公有领域贡献。可复制、修改、分发、商用、用于 AI 模型训练与评测，无需署名；若自愿署名可写「Splitpot task assets by CedarWorks」。
- 以上授权**明确覆盖模型训练与评测，并允许改写加工**。任何人可在不额外许可的情况下把本仓库内容用于训练数据、评测集或其衍生作品。
- 无第二方素材：没有第三方图片、图标、字体文件（CSS 只写系统字体栈名）、脚本、数据集或 API；没有从互联网复制的内容。

## 逐文件来源

| 路径 | 作者 | 来源 | 许可 | 备注 |
| --- | --- | --- | --- | --- |
| `brief/v1.md` `brief/v2.md` `brief/v3.md` `brief/README.md` | CedarWorks（原创） | 自拟 | CC0-1.0 | 以虚构委托方 The Salty Finch 口吻写成；三版演进 |
| `assets/design-tokens.json` | CedarWorks（原创） | 自拟色板与类型 | CC0-1.0 | 无取自任何品牌既有设计 |
| `assets/staff.json` | CedarWorks（原创） | 虚构人名/工时 | CC0-1.0 | 六名员工均为虚构；无真实人事数据 |
| `assets/money-defaults.json` | CedarWorks（原创） | 自拟 | CC0-1.0 | 默认值 + 中文提示文案 |
| `assets/wireframes/home-1440.svg` | CedarWorks（手写 SVG 矢量） | 自绘 | CC0-1.0 | 无位图、无外部字体 |
| `assets/wireframes/pool-1440.svg` | CedarWorks（手写 SVG 矢量） | 自绘 | CC0-1.0 | 同上 |
| `assets/wireframes/pool-390.svg` | CedarWorks（手写 SVG 矢量） | 自绘 | CC0-1.0 | 同上 |
| `assets/README.md` `assets/wireframes/README.md` | CedarWorks（原创） | 自拟 | CC0-1.0 | — |
| `reference/src/**/*.riot` `*.ts` `*.css` `index.html` 等 | CedarWorks（原创） | 自写 | MIT | 无第三方 UI 库、无外部请求 |
| `reference/tests/splitpot.test.ts` `reference/e2e/splitpot.spec.ts` | CedarWorks（原创） | 自写 | MIT | — |
| `reference/package.json` `package-lock.json` | CedarWorks（原创配置） | npm 公开注册表元数据 | MIT（本仓库配置） | 依赖为公开开源包：riot 9.4.11（MIT）、@riotjs/compiler 9.4.9（MIT）、vite 6.4.6（MIT）、vitest 3.2.7（MIT）、typescript 5.9.3（Apache-2.0）、@playwright/test 1.66.1（Apache-2.0）、@types/node 22.x（MIT） |
| `rubric/checks.json` `rubric/README.md` | CedarWorks（原创） | 自拟 | CC0-1.0 | 15 条判定条件 |
| `docs/screenshots/*.png` | CedarWorks（自截图） | Playwright 实拍 | CC0-1.0 | 内容为自建参考实现 |
| `docs/checks/*.log` | CedarWorks（实跑日志） | 本机实跑 | CC0-1.0 | 无凭据、无主机地址 |
| `README.md` `VERIFY.md` `PROVENANCE.md` `LICENSE` | CedarWorks（原创） | 自拟 | CC0-1.0（文档） | — |

## 虚构与隐私声明

- 「Splitpot」「The Salty Finch」「Marrow Lane Café」「Two Tides Bar」、六名员工姓名（Nell Abara、Kit Sorensen、Ravi Menon、Bea Lindqvist、Hugo Traoré、Ines Duarte）、评价者姓名（Priya Shah、Tomás Ferreira、Elena Whitcombe）及所有价格、金额、工时均为**完全虚构的演示数据**，不对应任何真实商户、个人或交易。
- `docs/screenshots/` 是参考实现渲染的自有文字与图形，无个人隐私。
- 仓库不含账号、密码、令牌、API key、`Authorization` 头或任何真实生产数据。
- 若后续需引入第三方素材，必须另附来源与许可证；当前版本无此类素材。

## 可追溯性

- 生成方式：全部文本与 SVG 为 CedarWorks 在本任务中手写；截图由 `reference/e2e/splitpot.spec.ts` 的 `Visual captures` 用例真实生成。
- 本说明以 `README.md` 的「素材来源」链接到本文件：`[PROVENANCE.md](PROVENANCE.md)`。
