# 开发与验证

[返回主页](../README.md) · [覆盖范围](compatibility.md) · [历史报告](audit-report.md) · [更新记录](../CHANGELOG.md)

## 模块结构

| 文件 | 职责 |
| --- | --- |
| `lib/index.js` | 静态组装监听、section／context 翻译（含让译文在宿主 `refreshContext` 重建后保留的条目改名）、句子级工具裁剪、网络／文件／委派策略；导出纯函数 |
| `lib/lifecycle.js` | 全局与 agent 作用域消息翻译接线、动态 `agents` 依赖、外部监听 disposer 的所有权 |
| `lib/injections.js` | 工作区指令、技能目录、时间／时区、Hindsight 等已知注入片段；消息安全浅拷贝 |
| `lib/mcp.js` / `lib/blender.js` | MCP 服务器指导说明的识别与中文化；Blender 规则按区块隔离、容忍折行，不猜译未知段落 |
| [gitbash.js](<../lib/gitbash.js>) | 已知 Git Bash 文本译表；仅改写 Bash description 的匹配附加说明，保留工具参数 |
| [rules.js](<../lib/rules.js>) | 内置译文登记、组件／精确版本门控、Profile 实例配置快照与不含会话正文的计数 |
| [settings-host.js](<../lib/settings-host.js>) | 原生 volatile Schema、公开包版本解析和已认证 Connection 状态接口 |
| [client.js](<../lib/client.js>) | 原生设置页、逐条编辑、草稿还原、修订号保存与失败／冲突保留草稿 |
| [settings.mjs](<../tests/settings.mjs>) | 编辑值进入实际翻译、版本停译、隐私与客户端保存控制器的隔离回归 |
| `cordis.patch.yml` | bundle 注册 `prompt-zh` Host 插件 |
| `tests/check.mjs` / `tests/lifecycle.mjs` / `tests/new-guidance.mjs` | 离线回归、幂等、句子关联、委派解析、动态依赖、生命周期模拟及新增指导全文覆盖 |
| `tests/fixtures/` | 本轮实际收到的 Blender 原文与已核实的 Git Bash 新旧分支样本 |
| `tests/host-smoke.mjs` | 可选的真实宿主隔离验证 |
| `tests/core-compat.mjs` | 逐版用真实工作区、技能、时间和配置 Schema 渲染，验证五个核心组件的版本信号 |
| `tests/alpha3-host.mjs` | Alpha 3 的真实 `ToolStep`、内存 Session、系统指引撤回及恢复 |
| `tests/alpha4-host.mjs` | 用 Alpha 4 的实际工具注册表、`ToolStep` 与内存 Session 验证已声明、撤回及恢复的指引 |
| `scripts/check-manifest.mjs` | 清单、导出目标、patch 与发布字段校验 |
| `scripts/audit-coverage.mjs` | 只读巡检最近一次会话：列出仍为英文的提示词段、可归因规则与已知边界（`--strict` 有未归因项时失败） |
| `scripts/prepare-release.mjs` | 检查 npm pack 文件清单，并复制固定名称的 Release 资产 |

Host 为 JavaScript ESM；Client 是直接注册惰性 CommonJS 工厂的 JavaScript，无转译／构建步骤。React 由宿主提供，不打包第二份 React。可选的 `@deepseek-ai/schemastery` peer 用于原生 volatile 保存表单；未解析时不假装具备保存能力。Node.js `>=18`。修改前核对目标宿主实际导出的契约，不把通用 Cordis 或最新版文档直接套到旧宿主。

## 设计约束

- 已知规则才改写；保留工具名、代码、参数 schema 和动态值。不添加联网翻译服务。
- 工具 description 仅翻译已核实的 Bash 附加指导，不修改通用说明、参数字段或其他工具；输入被冻结时也通过浅拷贝处理。
- Blender 翻译不跨 MCP 区块；原文折行／空白差异可匹配，未知段落与上游措辞变化保留原文。
- 委派句式只维护一个解析器，由识别、移除英文、插入锚点和生成中文策略共用。
- 先执行长匹配再执行包含其中的短匹配，避免完整基线被提前替换导致漏译。
- 不修改冻结请求，不 patch 宿主方法，不操作私有 hook 列表。
- `agent.ctx` 注册不自动属于本插件；把返回的 disposer 保存在本插件自身的 `effect` 中，同时处理 agent 注销。
- 动态依赖通过 `ctx.inject(['agents'], ...)` 管理；不只在启动时 `ctx.get` 一次。

## 离线检查

在源码克隆中运行：

```powershell
npm test
npm run check
node scripts/market-alignment-check.mjs
```

`npm test` 运行翻译断言与生命周期模拟；`npm run check` 追加发布清单检查。兼容入口 `node check.mjs` 与 CI 使用同一套测试。市场检查是有界静态扫描，不等于商店已收录或完整安全审计。

源码是 JavaScript，语法检查使用 `node --check`；没有 TypeScript 构建配置，不额外安装编译器来虚构类型检查结果。

## 会话覆盖巡检

在源码仓库或 `1.3.10` 起的本地安装包目录中使用 [巡检脚本](<../scripts/audit-coverage.mjs>)，优先显式指定一份受信任的本地会话：

```sh
npm run audit:coverage -- --session "path/to/session.v4.jsonl.zstd"
node scripts/audit-coverage.mjs --session "path/to/session.v4.jsonl" --json --strict
```

- 未指定 `--session` 时，从当前用户的 DSH 会话目录中选最近修改的 JSONL／压缩 JSONL，**不限当前工作区**。新版系统消息可能只是增量：巡检重建当前有效章节，不把最后一条消息当成全文。旧式无章节快照沿用全文口径。注入消息一栏检查该文件中的注入历史，不等于都在当前请求中。
- JSON 的 `system.snapshots` 是系统消息写入次数，`system.activeSections` 才是当前非空命名段数。含无法逐项归属的旧快照时后者为 `null`，不是 0；`system.characters` 也不是模型的输入 token 数。
- `--plugin` 指定受信任的插件源码目录，默认当前目录；脚本会导入并执行其中的翻译模块。`--profile` 仅用于读取 Git Bash／Hindsight 包版本，默认 `desktop`，不读取已保存组件开关或自定义译文。报告是默认配置下的离线回放，不代表正在运行的插件副本已生效。
- 普通 JSONL 支持 Node 18+；压缩文件需 Node 的 zstd API（22.15+）。按 [RFC 8878 标准帧结构](<https://www.rfc-editor.org/rfc/rfc8878.html#section-3.1.1>)解析边界，再交给 zlib 解压；不按内容中的魔数切帧。非标准或不支持的帧、截断帧和不完整 JSON 会明确失败，不静默丢弃记录。
- 退出码：`0` 表示成功生成报告，`--strict` 下发现待核对项返回 `1`，输入或执行错误返回 `2`；`--json` 不改变这些规则。
- 这是**启发式归因，不是全文覆盖率**：新版从持久化的来源确定章节边界，旧快照只能近似归因。英文行识别对同行中英混排、短词、代码、产品名有局限；版本未放行不算命中。回放仅替换一部分时仍核对剩余原文。Hindsight 包装与记忆正文分开，`source.kind=user` 的用户请求不计为插件注入。
- 输出含会话路径和短文本摘要，仅适合本地查看；对外分享前应脱敏，不上传完整生产会话。

[巡检回归](<../tests/audit-coverage.mjs>)纳入 `npm test`；压缩相关断言在缺少 zstd API 时显式标记跳过。

## 真实宿主契约验证

使用同一个实际宿主目录运行**共同契约**和该版的**专用检查**。共同契约的第二个参数必须与目标包版本相等，不能用一个宿主冒充多个版本：

```sh
node tests/core-compat.mjs "<宿主 app 根目录>" 0.2.3-alpha.4
node tests/alpha4-host.mjs "<宿主 app 根目录>"
```

共同契约从指定安装加载对应版本的工作区渲染、技能目录和时间插件、Schemastery；工具注册表数据和会话内容是内存夹具。三个版本使用各自的实际分发包。Alpha 4 专项先捕获工具快照再改变注册表，核对声明与指引一致、空集时撤回、恢复及 `refreshContext` 的必需/可选项边界。该专项可追加一个插件目录以比较已安装版与工作区版。Alpha 3 使用 `tests/alpha3-host.mjs`，RC.5 使用下列旧版烟测；都不打开生产会话、不启动引擎、不调用模型。

```powershell
node tests/host-smoke.mjs "<宿主 app 根目录>"
```

脚本从该目录解析实际的 `@deepseek-ai/cordis`、`dsh-scope`、`dsh-system-prompt`、`dsh-llm` 和 `dsh-time-context`。只创建内存服务和作用域，不加载生产 Profile、不读凭据、不启动服务器、不调用模型。

验证项：

- 插件真实加载，已知身份与新版多工具委派规则进入中文组装结果。
- 通用工具 description 与参数 schema 保持原文。旧 RC 宿主测试其 `toolSet` 入口；Alpha 3/4 的独立用例使用宿主实际 `ToolStep`。旧版的 Git Bash description 附加翻译只适用于组装值携带 `tools` 的版本。
- Blender 译表有纯函数全文覆盖；已知 MCP 服务器无需版本证明，按原文守卫翻译，未知服务器不套用其他服务器的译表。已核验 Git Bash context 与其余运行时上下文在 `refreshContext` 重建后保留中文（条目改挂 `prompt-zh:*` 自有名字），并断言标题句与 required 条目仍为英文的边界。
- 插件先加载、preset 后注册时，旧全局接线漏译；初始化后的作用域接线修复该顺序。
- 已有／新建 agent、真实时间插件、缺省／已知时区、子作用域路由与冻结消息。
- `agents` 卸载／恢复、插件卸载时，对外部 `agent.ctx` 监听器的清理。

脚本对宿主版本自适应：`system-prompt/assemble` 的瀑布值是否携带 `tools` 决定工具描述断言；`sessionProjections.register` 同时兼容旧服务查询与 0.2.2-rc.1 的返回句柄形态。

本轮基线与生产验收状态见 [兼容性文档](compatibility.md)。此脚本不自动进入公共 CI，因为 CI 没有桌面宿主安装目录。脚本也执行[设置 Schema 回归](<../tests/settings.mjs>)，验证实际宿主 Schema 与客户端 JSON 重建，不将一次性会话探针代替固定测试入口。

## 隔离浏览器回归

[浏览器测试](<../tests/settings-browser.mjs>)使用已有 Chromium、Playwright 和目标宿主的静态前端 React／ReactDOM 库声明。它不运行应用 bootstrap、不启动替代服务器、不登录或写生产 Profile；诊断读取与配置表单使用隔离测试数据。验证真实 textarea 编辑／保存进入实际翻译函数、还原仅改草稿、390px 布局、MCP 不可核验警告与样式卸载。参数必须提供现场已有依赖，测试不会自动安装它们。

```sh
node tests/settings-browser.mjs "<宿主 app 根目录>" "<已有 Playwright 解析入口 package.json>" "<已有 Chromium 可执行文件>"
```

截图存于忽略的测试产物目录，展示的是隔离测试页面，不是生产设置页验收。

## 定位某个英文片段

发布包导出纯函数，npm 安装者也可以调用；测试目录不随 npm 包发布。

```js
import { translate, translateInjectedText } from 'dsh-prompt-zh'

console.log(translate('harness:identity', 'You are an AI agent powered by DeepSeek Harness.'))
console.log(translateInjectedText('Elapsed since the preceding step context: unavailable.'))
```

如果纯函数能翻译但模型收到英文，检查注入点、注册时机、来源与宿主后续重建；不要继续堆同一句的字典。若原文变化，保留原文并为已核实的新规则补测试。

## 打包与发布

现有 `.github/workflows/release.yml` 只由 `v*` tag 推送触发：

1. 校验 tag 等于 `package.json` 的 `v<version>`。
2. 清单检查、离线回归；`npm pack --ignore-scripts` 生成发布包。
3. `prepare-release.mjs` 验证文件清单；拒绝测试、CI、node_modules 泄漏。
4. 发布固定资产名 `dsh-prompt-zh.tgz` 的 GitHub Release。
5. `publish-npm` 在 `npm` environment 内，通过 Trusted Publisher／OIDC 发布 public npm 包，并附 provenance。

**推送 main 本身不发布；GitHub Release 成功也不代表 npm job 成功。** 发布后分别核验 workflow、Release 资产、npm 版本及 `latest` 标签，不绕过 environment 审批或权限。

发布包包括 `lib`、`icon.svg`、patch、许可证、README、更新记录、文档、横幅和供手动调用的只读巡检脚本。巡检不会在安装或运行插件时自行执行；测试和其他开发脚本仅留在仓库。README 图片使用仓库 main 的 raw URL。

本地预检（只落盘到当前仓库，不发布）：

```powershell
npm pack --ignore-scripts --json > pack.json
node scripts/prepare-release.mjs
```

发布前核对产物、版本与 tag，发布后分别确认 Release 资产和 npm registry 状态。已发布版本的产物保持不变；仓库文档修订不自动改变 npm 包或当前运行会话。
