# VERIFY — 实跑证据与复现步骤

本文件记录 Splitpot 题包在真实环境中的验证结果（全部为命令实际输出，未手改数字）。日志原文在 `docs/checks/`。

## 1. 环境

| 项 | 值 |
| --- | --- |
| OS | Windows（x64） |
| Node | v22.22.2 |
| npm | 11.12.1 |
| Git | 2.54.windows.1 |
| Playwright | 1.66.1（Chromium 1260） |
| Vite | 6.4.6 |
| Riot | 9.4.11（@riotjs/compiler 9.4.9） |
| TypeScript | 5.9.3 |
| Vitest | 3.2.7 |

## 2. 从干净 clone 复跑（命令与退出码）

在 `reference/` 目录依次执行：

```bash
npm ci                       # EXIT 0 — 按 package-lock.json 安装（约 1-2 分钟）
npm run build                # EXIT 0 — tsc --noEmit && vite build
npm run test                 # EXIT 0 — Vitest 24 passed
npm run test:e2e             # EXIT 0 — Playwright 20 passed
```

实测输出（摘自 `docs/checks/build.log`、`docs/checks/vitest.log`、`docs/checks/e2e.log`）：

```text
> splitpot-reference@1.0.0 build
> tsc --noEmit && vite build
vite v6.4.6 building for production...
✓ 66 modules transformed.
dist/index.html                  0.90 kB │ gzip:  0.52 kB
dist/assets/index-C4LjnYdB.css  23.66 kB │ gzip:  5.49 kB
dist/assets/index-BlkR_FsB.js   53.75 kB │ gzip: 16.88 kB
✓ built in 1.50s

> splitpot-reference@1.0.0 test
> vitest run
 ✓ tests/splitpot.test.ts (24 tests) 28ms
 Test Files  1 passed (1)
      Tests  24 passed (24)

> splitpot-reference@1.0.0 test:e2e
> playwright test
Running 20 tests using 1 worker
  ok  1 e2e\splitpot.spec.ts:87:1 › V1 layout grid: ...
  …（20 条逐条见 docs/checks/e2e.log）
  20 passed (47.3s)
```

说明：构建产物文件名带内容哈希（CSS 的 `index-C4LjnYdB.css` 稳定；JS 哈希随构建轻微变化）。`docs/checks/*.log` 是最近一次实跑的原文。

## 3. 15 条 rubric 实跑结果（Playwright 测试标题与 `rubric/checks.json` 的 `referenceTest` 逐字对应）

| ID | Playwright 测试（标题摘要） | 结果 | 关键断言值 |
| --- | --- | --- | --- |
| V1 | V1 layout grid … 1200px container on both pages | ok | 两页 header/hero/pool-hero/pool/footer 宽 1200、左 120 |
| V2 | V2 visual hierarchy: three pricing tiers … | ok | 3 张卡同排；Solo £0 / Venue £19 / Group £49；Most popular 唯一 |
| V3 | V3 money formatting … | ok | 6 份额两位小数、text-align right、tabular-nums、右缘差 ≤1px |
| V4 | V4 responsive 390 … staff rows stack as cards | ok | scrollWidth ≤390；6 张卡 display:block |
| V5 | V5 keyboard focus … visible focus ring | ok | 每页 6 个 Tab 停靠点 :focus-visible、3px 琥珀 outline |
| F1 | F1 fee switch … | ok | 关：£1,500.00 / £63.16 / 六份额 378.95…；开：£1,470.00 / £61.89 |
| F2 | F2 invalid row … excluded from the split | ok | 提示文案、待修正、invalid 1 行、总点 21.75、有效份额和 147000 |
| F3 | F3 correction … restores the exact default split | ok | 改回 4 → invalid 0 行、Bea £123.79、默认六份额 |
| F4 | F4 persistence … survive a full reload | ok | 600/100/关/2 → £700.00、22.75；storage JSON 同值 |
| F5 | F5 reset … restores the sample night … | ok | reset → 1200/300/开、£1,470.00、默认六份额 |
| Q1 | Q1 default pool … | ok | £1,470.00、£30.00、23.75、£61.89 |
| Q2 | Q2 default shares … | ok | 371.37/340.42/309.47/123.79/232.11/92.84；和 £1,470.00 |
| Q3 | Q3 fee off … | ok | £1,500.00、£63.16、378.95/347.37/315.79/126.31/236.84/94.74 |
| Q4 | Q4 Bea at 2h … | ok | 22.75、£64.62、387.69/355.38/323.08/64.62/242.31/96.92 |
| Q5 | Q5 Nell as Barback … | ok | 20.75、£70.84、212.53/389.64/354.22/141.69/265.66/106.26 |

其余 5 个 Playwright 测试（不计入 15 条）：4 条 `Extras:`（copy 11 行文本、金额非法提示与恢复、坏存储回退、hash 路由不整页刷新）与 1 条 `Visual captures:`（生成 6 张截图）——`20 passed` 含全部。所有用例的 beforeEach/afterEach 共同断言全程无 console error / pageerror / requestfailed。

## 4. 截图（`docs/screenshots/`，Playwright 实拍，1440×900 / 390×844）

| 文件 | 画面 |
| --- | --- |
| `01-home-1440.png` | 首页 1440 完整长页：深色 Hero + 示例票据、价值卡、三档定价、评价、FAQ、CTA、页脚 |
| `02-home-390.png` | 首页 390 视口：单栏布局，无横向溢出 |
| `03-pool-1440.png` | 分摊器 1440：输入卡、360px 深色汇总卡、六人表格（默认 £1,470.00） |
| `04-pool-390.png` | 分摊器 390：六张员工纵向卡片堆叠、单列按钮 |
| `05-pool-invalid-1440.png` | Bea 工时 4.25 非法：红框、中文提示、待修正徽标、该行「—」、待修正 1 行 |
| `06-pool-copied-1440.png` | 点击复制后：状态区显示「已复制分摊表」 |

## 5. 单元测试分组（`reference/tests/splitpot.test.ts`，24 个）

覆盖：金额解析（`parseAmountPence`）与格式化（`formatPence` / `formatPoints`）、`parseHours` 边界、`allocateShares` 最大余数法及并列规则（余数 → 点数 → 列表序）、`computePool` 四组样例、岗位系数、手续费 round-half-up、非法行剔除、零点数、非法金额、`loadInput`/`normalizeInput` 坏数据回退、`serializeInput` 形状、`buildShareText` 11 行、`buildView`、`parseRoute`。

## 6. 卫生检查

- 文本扫描（`reference/**`、`brief/**`、`assets/**`、`rubric/**`、`docs/checks/*.log`、根文档）：`cph_|gho_|ghp_|localhost|127.0.0.1|TODO|placeholder|xxx|占位|Authorization: Bearer` 0 命中；40 位十六进制 commit sha 0 命中。
- `reference/package-lock.json` 只有公开 npm 包元数据，无 token、无本机路径。
- `node_modules/`、`dist/`、`test-results/` 不入仓（`.gitignore`）；`.gitattributes` 声明 `* text=auto eol=lf`。
- 仓库无 `REQUIREMENT.md`、session-id、REVIEW.md 等内部文件。

## 7. 复现注意

- `npm run test:e2e` 会自动执行 `npm run build && npm run preview`（webServer），需要 4173 端口空闲；若已有本地预览服务会复用（`reuseExistingServer: true`）。
- 若环境无 Playwright 自带浏览器，可设 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 指向本机 Chromium 可执行文件。
- `npm run preview` 的端口固定 4173；文档中不出现主机地址字面量。
- 干净 clone 的实测步骤与这次一致；如遇 `npm ci` 网络问题，可先 `npm install --no-package-lock` 后按相同命令跑。
