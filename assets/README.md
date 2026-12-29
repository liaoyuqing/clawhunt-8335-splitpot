# 输入素材（assets/）

本目录是任务的**输入素材**：设计令牌、员工样例、金额与文案默认值、以及三张自绘线框 SVG。全部由 CedarWorks 为本题原创，采用 CC0-1.0（见根目录 `LICENSE` 与 `PROVENANCE.md`）。没有第三方图片、图标、字体文件、真实数据或隐私。

## 文件清单

| 文件 | 内容 | 被谁使用 |
| --- | --- | --- |
| `design-tokens.json` | Splitpot「Midnight & Amber」色板、圆角、阴影、字体栈、容器 1200px、栏距 24px、断点与三条用法说明 | `reference/src/design-tokens.json` 是它的逐字副本，启动时注入 `--sp-*` 变量；`brief/v2.md`、`brief/v3.md` 引用 |
| `staff.json` | 5 个岗位（key / 英文 label / 点数系数）与 6 名员工（id / 姓名 / 默认岗位 / 默认工时）；数组顺序即最大余数法并列时的最终顺序 | `reference/src/lib/splitpot.ts` 的 `ROLES` 与 `STAFF_SEEDS` 与之一致；`brief/v2.md`、`v3.md` 引用 |
| `money-defaults.json` | 默认卡/现金小费、手续费开关与 2.5% 费率、工时范围与步进、全部中文提示与按钮文案、存储键与版本 | `reference/src/lib/splitpot.ts` 的常量与 `createDefaultInput()` 与之一致；`brief/v3.md` 引用 |
| `wireframes/home-1440.svg` | 首页 1440 桌面线框，含容器与分节标注 | 视觉输入；用于理解首屏、区块顺序、三档定价与页脚 |
| `wireframes/pool-1440.svg` | 分摊器页 1440 桌面线框，含两栏尺寸与表格列宽标注 | 视觉输入；用于理解输入区、深色汇总卡、六人表格 |
| `wireframes/pool-390.svg` | 分摊器页 390 手机线框，含纵向卡片堆叠标注 | 视觉输入；用于理解窄屏卡片、单列按钮与留白 |

## 数据一致性说明

- 金额以 GBP 展示，输入保存为原始字符串（如 `1200`、`600`），计算时转整数分；点数以 1/200 点为单位。
- `staff.json` 为任务层的规范数据；`reference` 在 TypeScript 中镜像常量是为了离线打包与严格类型，二者修改时应同步。
- `money-defaults.json` 里的中文文案（`hourError`、`amountError`、`invalidBadge`、`invalidCount`、`reset`、`copy`、`copyOk`、`copyFail`）是界面必须逐字出现的字符串。
- 所有姓名、场馆、评价、金额与工时均为虚构演示，不对应任何真实个人、商户或交易。

## 授权与改写

上述全部素材以 CC0-1.0 贡献到公有领域：允许复制、修改、分发、商用、用于模型训练与评测，无需署名。若保留署名，可写「Splitpot task assets by CedarWorks」。详见 `PROVENANCE.md`。
