# Splitpot 参考成品（reference/）

完整可运行的参考实现：**Riot.js 9 单文件组件 + @riotjs/compiler 9 + Vite 6 + TypeScript 5（严格）+ 原生 CSS**。产品是虚构英国独立酒吧/咖啡馆小费分摊 SaaS「Splitpot」：英文落地页 `#/` 与可交互分摊器 `#/pool`，全部计算在浏览器内完成，只使用 localStorage 键 `splitpot-night`。

仓库：https://github.com/liaoyuqing/clawhunt-8335-splitpot 。本目录对应仓库 `reference/`；任务说明与 rubric 在仓库 `brief/`、`assets/`、`rubric/`。

## 环境与命令

已验证环境：Windows 11 风格桌面环境、Node v22.22.2、npm 11.12.1、Git 2.54；Playwright 1.66.1 自带 Chromium 1260。Linux/macOS 上同样适用（无平台专用代码）。

| 步骤 | 命令（在 `reference/` 目录） | 预期 |
| --- | --- | --- |
| 安装依赖 | `npm ci` | 按 `package-lock.json` 安装，退出码 0 |
| 类型检查 + 生产构建 | `npm run build` | `tsc --noEmit` 通过；Vite 输出 `dist/index.html`、`dist/assets/index-*.css`、`dist/assets/index-*.js` |
| 本地开发 | `npm run dev` | Vite 开发服务（默认 5173 端口，可由 Vite 自动选择下一个可用端口） |
| 预览构建产物 | `npm run preview` | 在 **4173** 端口提供 `dist/`；`--strictPort`，端口占用会报错而不是换端口 |
| 单元测试 | `npm run test` | Vitest 3.2.7：`tests/splitpot.test.ts`，24 passed |
| 端到端测试 | `npm run test:e2e` | Playwright 1.66.1：20 passed；自动先构建再起预览（已有 4173 服务时复用） |
| 单独类型检查 | `npm run typecheck` | `tsc --noEmit` 退出码 0 |

说明：

- 运行时不需要外网、后端、账号或密钥。安装 npm 依赖与首次安装 Playwright Chromium 需要网络；本机若已存在匹配版本的 Chromium（Playwright 1.66.1 对应 1260），`npm run test:e2e` 无需额外下载。
- `playwright.config.ts` 的 base URL 由字符串拼接得到，默认指向本机 4173 端口（不写主机地址字面量）；可用环境变量 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 指定已有 Chromium 可执行文件，例如 `npx playwright install chromium` 不可用时。
- `npm ci` 需要 `package-lock.json`（已随仓库提供）。若只做代码阅读，`src/` 与 `tests/`、`e2e/` 是全部手写源码，`dist/` 与 `node_modules/` 不入仓。

## 目录结构

```text
reference/
  index.html                 # 入口 HTML：lang=en-GB、内联 favicon、#app
  vite.config.ts             # Riot 编译插件 + 4173 strictPort 预览
  vitest.config.ts           # tests/**/*.test.ts，node 环境
  playwright.config.ts       # e2e/，1440×900，串行 1 worker，自动 preview
  tsconfig.json              # strict、ES2022、bundler 解析
  src/
    main.ts                  # 注入设计令牌、register 组件、mount App
    app.riot                 # 根组件：hash 路由（parseRoute）+ header/main/footer
    design-tokens.json       # 与 assets/design-tokens.json 逐字一致
    env.d.ts                 # .riot 与 JSON 模块类型
    components/
      site-header.riot       # 品牌、导航、随路由变化的 CTA
      site-footer.riot      # 品牌说明、链接、返回顶部
      landing-page.riot      # Hero、场馆条、价值、定价、评价、FAQ、CTA
      pricing-card.riot      # 单张定价卡（props.tier）
      testimonial-card.riot  # 单条评价（props.item）
      faq-item.riot          # 单条原生 details FAQ（props.item）
      pool-page.riot         # 分摊器：输入、校验、汇总、六人表格、复制/重置
    lib/
      splitpot.ts            # 纯函数领域逻辑：解析/计算/分配/校验/格式化/存储/复制文本
      view.ts                # 合并计算结果与原始 hours 字符串
      routing.ts             # parseRoute：只认 #/pool，其余归首页
      clipboard.ts           # 异步剪贴板 + textarea execCommand 回退
    styles/
      base.css               # 令牌、重置、容器、按钮、焦点环、.money
      landing.css            # 首页与 header/footer 样式及响应式
      pool.css               # 分摊器样式、粘性汇总、≤720px 卡片堆叠
  tests/splitpot.test.ts     # Vitest 24 个用例
  e2e/splitpot.spec.ts       # Playwright 20 个用例（15 rubric + 4 补充 + 1 截图）
```

## 实现要点

### 1. Riot.js 9 单文件组件

- 共 8 个 `.riot` 文件。`vite.config.ts` 的 `splitpotRiot()` 插件约 15 行：对每个 `.riot` 文件调用 `compile(code, { file: id })`，返回 `{ code, map }`，其余交给 Vite。
- Riot 9 编译结果是 `export default { css, template, exports, name }` 风格的组件包装对象，由 `register(name, wrapper)` 注册、`component(App)(mountPoint)` 挂载。
- **踩坑记录**：Riot 9 的 `.riot` 文件只允许一个根元素；`<script>` 必须写在根元素**内部**（例如 `<app> … <script>…</script></app>`），不能与根元素并列。带 props 的子组件（`pricing-card`、`testimonial-card`、`faq-item`）通过注册名在父模板里使用，并读取 `props.*`；列表用 `each={ item in state.list }`，条件用 `if={ expr }`，类名用 `class={ 表达式 }`。
- 模板里可见文字是英文；按需求固定为中文的控件与提示（`复制分摊表`、`重置示例`、`已复制分摊表`、`复制失败，请手动选择`、`待修正`、`待修正 N 行`、两条校验提示）保持不变。

### 2. 数据流

1. `pool-page` 的 `state.input` 保存原始字符串与开关；`state.view = buildView(input)` 由纯函数算出展示数据。
2. 每次输入事件经 `commit`/`setField`/`setStaff`：先写 localStorage，再 `this.update({ input, view })`；Riot 局部更新 DOM，输入框不会被重建，焦点保持。
3. 首次挂载 `onBeforeMount`：`loadInput(localStorage.getItem('splitpot-night'))`，非法 JSON / 错版本 / 形状不对一律回退 `createDefaultInput()` 并写回默认。
4. 重置按钮一次性写默认输入、默认视图与默认存储；复制按钮调用 `buildShareText(view)` 并展示 2.6 秒状态。
5. 根组件 `app.riot` 监听 `hashchange`，用 `parseRoute(window.location.hash)` 切换 `landing-page` / `pool-page`，并 `scrollTo(0, 0)`。

### 3. 金额与点数精度

- 金额全部转整数分；点数全部转 1/200 点的整数单位；分配用 `BigInt` 做 `poolPence × units / totalUnits`，取整除与余数，余数降序 → 点数降序 → 列表顺序，逐个补 1 分，保证合计严格等于池。
- 手续费 `roundHalfUp(cardPence × 25, 1000)`；每点展示 `roundHalfUp(poolPence × 200, totalUnitsUnits)`；格式函数 `formatPence` 固定两位小数 + 千分位；`formatPoints` 最多三位小数去尾零。
- 工时合法域：0–12 且 0.5 步进；非法行不计点、不参与分配、显示 `—`；金额空/负/超两位小数时池相关项全部 `—`。

### 4. 视觉与无障碍

- 使用 `design-tokens.json` 的 Midnight & Amber 令牌：墨绿/米纸/琥珀/赤陶/鼠尾草；标题用衬线字体栈、正文无衬线、数字等宽（tabular）。启动时 `main.ts` 把令牌写进 `document.documentElement` 的 CSS 变量；`base.css` 保留同值首屏兜底。
- `.container` 宽 `min(1200px, 100% - 48px)`、居中；header、Hero、分摊器主体、footer 共用。
- `:focus-visible` 全局 3px 琥珀 outline（offset 3px）+ 5px 墨色外环；`prefers-reduced-motion` 降低过渡。
- 390px：`pool.css` 在 ≤720px 把表头变视觉隐藏（仍可供屏幕阅读器读取）、隐藏 tfoot、每个 `tr.staff-row` 变为白色圆角卡片、单元格按 `data-label` 显示字段名；≤480px 汇总按钮单列。

### 5. 测试与证据

- `tests/splitpot.test.ts`：24 个 Vitest 用例，覆盖金额解析与格式、手续费、岗位系数、最大余数法与并列、非法行、零点数/非法金额、持久化规范化与坏数据、视图、复制文本与路由。
- `e2e/splitpot.spec.ts`：15 条 rubric（标题以 V1…Q5 开头，与 `rubric/checks.json` 的 `referenceTest` 逐字对应）、4 条 `Extras:`（复制、金额非法恢复、坏存储回退、hash 路由）、1 条 `Visual captures:`（写 6 张截图到 `../docs/screenshots/`）。所有用例的 `beforeEach/afterEach` 断言零 `console error`、`pageerror`、`requestfailed`。
- 真实运行记录见仓库 `VERIFY.md` 与 `docs/checks/`（构建日志、单测日志、端到端日志、差异/卫生检查）。
- 参考截图（`docs/screenshots/`）：`01-home-1440.png` 首页完整长页、`02-home-390.png` 首页 390、`03-pool-1440.png` 分摊器桌面、`04-pool-390.png` 分摊器 390 卡片堆叠、`05-pool-invalid-1440.png` 非法工时状态、`06-pool-copied-1440.png` 复制成功状态。

### 6. 已知边界

- 这是纯前端演示：不接后端、不登录、不连接刷卡机或支付；localStorage 是本机数据，换浏览器/清站点数据后回到示例。
- 品牌、场馆、人名、评价均为虚构演示；不包含任何真实客户或生产数据。
- 依赖版本固定在 `package.json` / `package-lock.json`（riot 9.4.11、@riotjs/compiler 9.4.9、vite 6.4.6、vitest 3.2.7、typescript 5.9.3、@playwright/test 1.66.1、@types/node 22.x）。升级 Riot 主版本前请先重读 `.riot` 单根与 `<script>` 位置约束。
