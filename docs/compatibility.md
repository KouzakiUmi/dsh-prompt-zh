# 兼容性与覆盖范围

[返回主页](../README.md) · [开发与验证](development.md) · [历史报告](audit-report.md)

## 0.4.0-alpha.1 验证（2026-12-25）

官方 npm Core `0.4.0-alpha.1`（Cordis `4.2.2-alpha.3`、Schemastery `3.20.2-alpha.3`）通过 `tests/core-compat.mjs` 与 `tests/host-smoke.mjs` 离线回归；实际 Core 的工作区、技能目录、时间注入、Schema 和 Cordis 生命周期通过。登记此精确基线，其余未来宿主只允许尝试加载，不视为已核验。未测试生产 Profile、实际桌面界面或远端推理。

## 0.3.0-rc.2 验证（2026-12-14）

使用 npm 官方 Core `0.3.0-rc.2`，通过 `tests/core-compat.mjs` 和 `tests/host-smoke.mjs`。五个核心组件登记为精确匹配；未启动生产 Profile、桌面界面或远端推理。

## 0.3.0-rc.1 验证（2026-12-14）

使用官方 npm `0.3.0-rc.1` 的同版组件、Cordis `4.2.0` 和 Schemastery `3.20.0`，运行 `tests/core-compat.mjs` 和 `tests/host-smoke.mjs`。实测真实宿主的系统提示组装／刷新、作用域监听生命周期、配置 Schema 往返、工作区指令、技能目录及清空、时间和时区注入。五个核心组件登记为精确匹配；不更改未命中文本或第三方门控，也不代表完整生产 Profile、浏览器界面或远端推理已验。

## 1.3.11 验证矩阵（2026-12-12）

| Core | 实际验证 | 证据边界 |
| --- | --- | --- |
| `0.2.2-rc.5` | 官方 npm 同版组件：真实 Cordis 组装与卸载、`toolSet` 旧入口、动态时间、上下文刷新、Schema 往返 | 不含生产 Profile 和浏览器交互 |
| `0.2.3-alpha.3` | 官方 npm 同版组件：真实工具注册表和 `ToolStep`、内存 Session 指引写入／撤回／恢复、运行时上下文刷新 | 沿用该版的 Session 构造接口；不是用 Alpha 4 模拟 Alpha 3 |
| `0.2.3-alpha.4` | 实际宿主：捕获步骤快照后改变工具注册表，检查指引仍匹配快照，并验证明确空集、后续恢复、必需/可选上下文刷新 | 不改真实会话、模型、权限或设置，不代表所有英文都有译文 |
| `0.3.0-alpha.1` | 本机实际宿主：以当前会话的系统快照与注入历史做 `audit-coverage --strict` 回放，覆盖 0.3.0 新增的侧栏终端交还控制权段落与审批策略变更注入；`node tests/check.mjs` ALL PASS、`check-manifest` 通过 | 启发式巡检不是最终请求全量覆盖；未做浏览器设置页保存、生产 Profile 与第三方组件版本核验 |

三版另外各跑同一份契约测试：从对应包实际生成工作区基线、技能目录及撤空、时间与时区，检查模型文本与保留的来源和正文；用实际 Schemastery 验证配置的二次序列化、动态占位符和未知键拒绝。目录、投影和输入均是内存夹具，不读取生产内容、不调用模型。测试入口见[开发文档](development.md#真实宿主契约验证)。

检查时[官方 npm 包](https://www.npmjs.com/package/@deepseek-ai/dsh?activeTab=versions)的 `latest`/`next` 为 `0.2.2-rc.5`，`alpha` 为 `0.2.3-alpha.4`；对应[上游发布列表](https://github.com/deepseek-ai/deepseek-harness/releases)亦列出 Alpha 4 与前一版 Alpha 3。渠道标签会移动，兼容登记使用**精确包版本**，不绑定可变标签。

Alpha 3/4 的本步声明由 `context.toolStep.declarations` 给出，归属必须匹配当前 Agent。无法可靠读取时保留宿主工具指引，不以全局列表代替本步声明；确认是空集时才按无工具裁剪。宿主仍拥有工具名称、参数和说明，插件不会在请求层改写它们。下文历史验证中的 `toolSet` 是旧宿主接口。

系统提示也不是“日志中最后一条消息”：重启时一条更新可能只改两个命名段，其余有效段继续存在。巡检按来源重建，不把历史撤回通知当作当前模型的行为规则。此项验证不等于新增英文、各客户端设置页或远端请求已全面覆盖。

## 翻译从哪里进入

| 接入点 | 处理内容 | 不代表什么 |
| --- | --- | --- |
| `system-prompt/assemble` | 已知 `sections` 和 `contexts`；MCP 指导说明；按可见工具组装文件、网络和委派策略 | 不会拦截宿主后续重新生成的上下文 |
| 全局 `agent/pre-step` | 汇入 `decision.messages` 的已知注入文本，作为兜底 | 全局 `prepend` 不保证早于所有运行时注册 |
| `agent/created` 后的作用域 `agent/pre-step` | factory setup 完成后通过 `agent.ctx` 注册；对已有 agent 回补；处理 preset 后挂载的时间等注入 | 不保证覆盖创建完成后新增的外层 `prepend` |

`agents` 使用动态 `ctx.inject`；依赖恢复后重新回补。重复创建通知不重复注册。agent 注销时清理本 agent 的监听器；依赖或插件卸载时通过自己的 `effect` disposer 清理外部 `agent.ctx` 注册。

## 已知文本覆盖

- 系统段落：身份／persona、计划模式、Timeline、后台 Job、交付物引用、侧栏终端、文件操作纪律、goal、委派、桌面操作和宿主 Web 界面等已知规则。新版 Timeline、侧栏终端和长版委派只压缩已核实的完整原文，保留独立任务语言、终端接管与凭据限制、动态并发上限及审阅测试要求。0.3.0-alpha.1 的侧栏终端整段（含 `control=user`／`control=agent`、交还后先读屏）与审批策略变更注入按全文精确匹配补译，0.2.x 旧整段保留独立译文。
- MCP：已识别服务器的规则，包括 `context7`、`github`、`playwright`、`chrome-devtools`，以及 Blender 全文指导（手册、代码执行、场景／数据块、对象创建、变换／坐标空间）；Blender 译表限定在自己的 MCP 区块内，不猜译未知正文。服务器版本无法核验时，已知 server 仍按每条原文特征翻译（命中才替换，未命中的原文保持英文）；未知 server 的标题与正文保留原文，不把 MCP 客户端版本当作服务器版本。
- Git Bash：已核实的 `dsh-gitbash-shell` 0.39.0／0.39.4／0.42.2／0.43.2 指导文本，包括完整／严格 MSYS 盘根说明、`run_code` 旧版提示与新版开启／关闭分支、pwsh 可见／隐藏路由和 MSYS 工具附加说明；0.42.2 重写的执行通道选择、`gitbash_native`／`gitbash_to_native_path` 原生通道与持久终端方言单独按版本登记。0.43.2 逐条比对当前 Profile 实际安装副本，11 条原文与基线一致；0.42.2 的破折号变体在新版已移除，该条只保留 0.42.2。保留路径与 `$VARS` 等字面值，不把“尽力转换”译成保证转换。
- 工作区指令：来源说明、完整基线／替换基线、截断提示、文件更新包装；用户自己的指令正文不做通用翻译。
- 技能系统：目录引导、目录变化、调用纪律与资源路径说明；不翻译任意技能的自然语言摘要和完整正文。
- 时间上下文：时间采样、已知／缺省／混合浏览器时区、前序消息／步骤耗时；保留时间戳、IANA 时区列表和实际时长。
- Hindsight：记忆、知识页与刷新包装中的已知提示语；检索到的任意记忆内容不做通用翻译。

固定译文表和 CUA section 分支均带原文特征守卫：仅在匹配时替换，不匹配则保留原文。权限相关的 `subagent:delegation` 只接受已核实全文，内容追加或权限语义变化均保留原文。其他部分守卫只校验前缀，不是全文一致性校验；若上游保留开头却改变后续语义，仍需人工复核。此处不包括按工具可见性重新生成或移除的策略段，也不宣称适配任意上游重写。

## 设置与第三方精确版本门控

Host＋Client 接入已核验 Core `0.2.1-alpha.2`、`0.2.1-alpha.3`、`0.2.1-rc.2`、`0.2.1-rc.3`、`0.2.1-rc.4`、`0.2.1-rc.5` 与 `0.2.2-rc.1` 的 `settings`、`configForms` 和已认证 `connection.fetch` 契约；`0.2.2-rc.3` 以桌面安装包随包 Core 只读解包后的 host-smoke 作为宿主接口与既有规则回归证据，本轮未单独复核其 `configForms`／`connection.fetch` 实现，也未运行设置页浏览器回归。不沿用旧纯 Host 版本对早期 Core 的界面兼容声明。缺少相应服务或 Schema 时不能冒充可保存配置。兼容指宿主接口与既有规则回归通过，不表示新版新增的每条英文都有译文。0.2.2-rc.1 起工具声明由 provider 持有，assemble 不再接收 `tools`，旧宿主的工具 description 附加翻译在新宿主不适用（见下文边界）。

每个内置译文条目使用同一运行时登记点，保存的覆盖值在真实 section、context、消息或附加说明替换函数中读取。带工具关联的自定义段落在关联工具缺失时临时回退内置值再裁剪，并记录回退次数；不改保存值，工具齐全后继续使用覆盖值。组件关闭后保留原文。第三方按精确版本放行：Git Bash 0.39.0／0.39.4／0.42.2／0.43.2 的提示分别登记适用版本（0.42.2 的路由与原生通道指导独立列出，0.43.2 逐条复核），Hindsight 包装基线为 0.8.1／0.8.2；未知版本不放行。MCP 已知 server 是例外：每条译文都带原文特征守卫，命中才替换，因此不依赖服务器版本；未知 server 仍按标题与正文保留原文处理。

界面所称“当前版本”是宿主公开包解析服务提供的 manifest 版本，不证明旧模块已经重载。命中次数、输出改变与版本是否一致分别展示；固定原文、正则、section 名和生成条件不能混称全文精确匹配。上下文条目会说明运行时快照的刷新重建链路与仍由宿主生成的英文部分，计数仍不代表最终请求全量中文化。详见[设置说明](<settings.md>)。

## 提示词语言与模型回复语言

普通预设已有 persona 段时，插件在其中只加入一条语言要求：必须使用简体中文思考并输出面向用户的说明（包括进度和最终回复），代码、标识符、引文及指定交付格式保留。该规则不依赖工具可见性，可在设置中覆盖；核心组件关闭时不处理。标记为 `complete: true` 的完整提示（例如内置 Minimal 预设）由宿主接管，插件不会改写；这种预设的语言要求应写进它自己的 persona。插件不改模型参数、解码器或权重，无法保证或验证模型内部推理的语言。

其他模型可能不受中文提示词同样影响。中文提示词是否改变回复语言，应在实际模型、provider、指令优先级和会话条件下核验；本轮只验证翻译与宿主链路，未做 Deepseek 与其他模型的回复语言对照实验。

## 为什么仍可能看到英文

1. **运行时快照的标题与必需事实**：`refreshContext` 可能在 `pre-step` 后重新生成上下文。已中文化的可选项挂在 `prompt-zh:*` 名下，刷新时可保留；宿主标记为 `required` 的条目不能靠改名本地化，否则会按原名补回并可能重复。此类事实随宿主和作用域而变，包括工作目录、当前工具主机与协作身份。快照框架句的两代已知措辞只在经过翻译管线时替换，之后重建的标题仍可能为英文。插件不修改宿主实现。
2. **聊天页「上下文注入」面板的条目名**：`0.2.2` 起聊天页会为注入消息渲染可展开的「上下文注入」行，面板内容取自消息的 `source`（`kind`／`form`／`sections`），其中 `sections` 直接显示每个运行时上下文条目的 **名字与文本**。插件为中文化而改名的条目会以原名加前缀的形式出现（例如 `prompt-zh:sandbox:policy`），文本是中文译文。这是面板如实展示模型收到的条目名，不是重复注入；宿主按名字判定快照是否变化的逻辑不受影响（改名稳定，前后一致）。面板的本地化标题、`form` 分类（`snapshot`／`instructions`／`catalog` 等）由宿主提供，插件不参与。
3. **注册发生得更晚**：创建完成后才挂载的外层 `prepend`（例如运行期间重组 preset），其返回内容仍可能晚于翻译处理。没有 Cordis `ctx` 的自定义 registry agent 也只能使用全局层，不保证覆盖其后追加的 preset 消息。
4. **宿主之外的系统消息**：provider、网关或远端服务追加的文本可能不经过本插件的两个翻译管线。
5. **刻意保留的工具契约**：参数 schema、工具调用名称、代码和动态值保持原状；通用 `description` 及未知附加内容不翻译。唯一新增的例外是 `bash` description 中已核实的 Git Bash 自然语言附加说明，使用安全浅拷贝翻译，不修改参数结构或其他工具。该例外只在旧宿主（≤ `0.2.1-rc.5`，瀑布值携带 `tools`）生效；`0.2.2-rc.1` 起工具声明由 provider 持有、assemble 不再接收 `tools`，宿主也不提供公开的声明改写入口，故 Git Bash 附加说明在该版本上保持原文。
6. **未知内容**：不调用额外模型猜译未知 MCP、任意技能正文或上游变化后的规则。
7. **工具返回值**：`skill` 等工具直接返回的全文不经过 `agent/pre-step` 注入翻译；有对应字符串译文，也不等于该工具结果被拦截。

不采用替换宿主方法、操作私有 hook 列表或改写冻结请求来绕过这些边界。`llm/stream` 的 `next()` 不接收替换消息参数，冻结的 options 也不能就地改写。

## 历史验证证据与版本归属

1.3.9 在 Core `0.2.3-alpha.3` 适配按名称持久记录的系统指引与省略 `mode` 的原生可写设置表单；既有宿主撤销通知保持原样，设置 Schema 经二次序列化仍校验条目 ID 和占位符。1.3.10 对工具快照与核心组件版本信号的核验见页首矩阵。

[宿主隔离测试](<../tests/host-smoke.mjs>)先前直接解析展开的 Desktop 模块；2026-10-15 再核验了当前 ASAR 版本的只读静态副本。2026-10-22 以只读 ASAR 解析复核包版本与插件依赖的服务契约（`settings.configure`、`configEditor`、`connection.fetch.register`、`pluginPackages.packageOf`）仍存在，并把 ASAR 只读解包到工作区临时目录后运行 host-smoke：rc.2 宿主与 alpha.3 fixture 均为 ALL PASS（插件加载、assemble、作用域监听、卸载清理与 `refreshContext` 边界）。该次静态复核未运行浏览器回归。提取时验证归档文件完整性，未修改安装包；测试只创建内存服务，不加载生产 Profile、凭据或真实 provider。

2026-10-23 的 1.3.2 修复快照重新通过离线回归、清单校验、alpha.3 fixture 与 rc.2 解包宿主的 host-smoke。使用现场已有 Playwright Core 1.63.0、Chrome 和 rc.2 前端静态库（React 18.3.1）完成离线浏览器回归：编辑／模拟宿主保存进入实际翻译、草稿还原、390px 布局、依赖消失禁用保存和样式清理均通过。没有访问生产 GUI 或进行生产 Profile 保存。

2026-10-25 复核当前官方桌面安装包（DeepSeek Harness，桌面壳 `@deepseek-ai/dsh-desktop` 与 Core 均为 `0.2.1-rc.3`）：只读解析 ASAR 并校验头与条目 SHA256 完整性，解包到工作区临时目录后运行 host-smoke，rc.3 宿主 ALL PASS（插件加载、assemble、时间注入、作用域监听、卸载／恢复与 `refreshContext` 边界）。rc.2→rc.3 的逐文件对照改用 npm registry 发布的同版本包（只读下载、内存解包、逐文件 SHA256）：`@deepseek-ai/dsh-system-prompt`、`dsh-time-context`、`dsh-agent-instructions`、`dsh-tool-skill`、`dsh-agent-loop`、`dsh-scope`、`dsh-llm`、`dsh-settings`、`dsh-config-editor`、`dsh-client-connection`、`dsh-app-boot` 的全部文件一致，唯一差异是 `package.json` 的版本号，无新增或删除文件；桌面 ASAR 中部分包的 README／LICENSE 缺失是安装包打包裁剪所致，不是上游删除（npm 包内两版都存在且一致）。因此既有 section／context 原文守卫与时间、工作区、技能目录译文无需改表，插件依赖的 `settings.configure`、`configEditor`、`connection.fetch.register` 实现文件同样未变。`pluginPackages.packageOf(specifier, parentURL)` 签名与返回结构（`name`／`version`／`dir`／`manifestPath`／`manifest`）保持不变，`profileContext.resolvePackageManifest` 服务在 rc.2 与 rc.3 中均不存在，插件改用的 `packageOf` 解析路径继续适用。使用现场 Playwright Core `1.64.0-alpha-1790635538000`、Chrome `155.0.8059.85` 与 rc.3 随包前端静态库（随包资源哈希已变更、React 18.3.1）完成同一套离线浏览器回归：编辑／模拟宿主保存进入实际翻译、草稿还原、390px 布局、依赖消失禁用保存与样式清理均通过。rc.3 桌面随包不再包含 `dsh-computer-use`、`dsh-experimental-computer-use-cua-driver-native` 等实验包（npm 上仍有对应 rc.3 版本），相应 CUA 译文只在匹配到原文时才生效；条目未删除，不影响其他已知文本。此前使用的旧 NEXT 桌面安装包（`2.0.19-next`）随包文件与 npm 发布版不同，不作为 rc.2 基线。提取时验证归档完整性，未修改安装包；没有访问生产 GUI、没有做真实配置保存，也没有在生产 Profile 安装。

2026-10-31 复核 dsh-go 手机 App 本机引擎（`/etc/dsh-app/runtime.json`：bridge `0.4.0`，Core `0.2.1-rc.4`，Node `24.22.1`，`dshPatches` 为 fs-create-exclusive／route-guard／zz-direct-runtime）。只读核对 `/opt/dsh-go` 与 dsh-go-bridge 源码：不含 `system-prompt`／`assemble`／`pre-step` 接入，go 侧没有独立提示词系统，手机提示词走同一套 Core 管线加同一份 `~/.dsh/AGENTS.md`（普通工作区指令，来源与包装由 `workspace` 组件处理，用户正文不通用翻译）。用该宿主自身导出的 `evaluatePluginCompatibility` 判定 `1.3.6` 清单为 compatible；`tests/host-smoke.mjs /opt/dsh` 在该 rc.4 宿主上 ALL PASS。未做 rc.4 与 rc.3／rc.5 的逐文件 SHA256 对照，未运行浏览器回归，未在 go 实机会话中逐条验收新增译文条目。

2026-11-05 适配并核验 Core `0.2.2-rc.1`（本机 `/opt/dsh`：npm `@deepseek-ai/dsh@0.2.2-rc.1`，Node `24.22.1`，cordis `4.1.0`，schemastery `3.19.0`）。**该版本改变了工具声明的归属**：`system-prompt/assemble` 的瀑布值不再包含 `tools`，改由 `systemPrompt.tools(provider)` 提供、宿主在瀑布之后追加，assemble 上下文以 `toolSet` 给出本步骤获准的工具。插件因此改为从 `context.toolSet` 读取工具名（旧宿主回退读取瀑布值），否则段落可见性与策略段会按“无工具”误裁剪。同时，新宿主没有公开的工具声明改写入口（`tools` 只有 `register`／`setExecutor`，`llm/stream` 的 options 为冻结对象），assemble 阶段无法再改写 bash description，**Git Bash 附加指导在 0.2.2-rc.1 上保持原文**；旧宿主与已登记的 Git Bash 版本继续翻译。对照 `0.2.1-rc.5 → 0.2.2-rc.1` 的提示词相关包（`dsh-system-prompt`、`dsh-time-context`、`dsh-agent-instructions`、`dsh-tool-skill`、`dsh-agent-loop`、`dsh-tools`、`dsh-tool-fs`、`dsh-tool-schedule`、`dsh-subagent`、`dsh-tool-subagent` 等）：既有 section／context 原文（身份、计划模式、Job、委派、时间、工作区、技能目录主句、文件与联网段落）措辞未变，无需改表；新增 `tool:apply_patch`、`tool:schedule` 段落与技能发现不完整分支已补译文，`tool:structured_output` 的守卫修正为实际开头。设置链路 `settings.configure(presentation, owner)`（0.2.2 新增 `owner` 参数，插件已传入 `ctx.fiber`）、`configEditor`、`connection.fetch.register`、`pluginPackages.packageOf` 均存在。验证：`tests/host-smoke.mjs /opt/dsh` ALL PASS（插件加载、assemble、`toolSet` 裁剪、刷新边界、时间注入、作用域监听与卸载／恢复），宿主 `evaluatePluginCompatibility` 判定 `1.3.7` 清单为 compatible。未做全包逐文件 SHA256 对照、未运行浏览器回归、未在生产 Profile 安装或保存。

| 层级／包 | 先前基线 → 当前再核验 | 核验范围 |
| --- | --- | --- |
| Desktop 桌面壳 | `2.0.19-next` → `0.2.1-rc.3` | 当前运行进程来源与安装包 manifest；官方 DeepSeek Harness 安装包，不是 CLI 版本 |
| dsh-go 本机引擎 | `—` → `0.2.1-rc.4`（bridge 0.4.0） | 运行时清单与源码只读核对；无独立提示词系统；host-smoke ALL PASS，未做逐文件对照 |
| `@deepseek-ai/dsh`（Core，npm） | `0.2.1-rc.5` → `0.2.2-rc.1` | 本机 `/opt/dsh` 安装；host-smoke ALL PASS，未做全包逐文件对照 |
| `@deepseek-ai/dsh-system-prompt` | `0.2.1-rc.5` → `0.2.2-rc.1` | 组装契约变化：瀑布值不再携带 `tools`；提示词字符串未变 |
| `@deepseek-ai/dsh-time-context` | `0.2.1-rc.5` → `0.2.2-rc.1` | 提示词字符串未变；投影注册改为返回句柄（host-smoke 桩同步） |
| `@deepseek-ai/dsh-scope` | 随对应 Core 解析（`0.2.2-rc.1`） | agent 作用域路由与子作用域隔离 |
| `@deepseek-ai/cordis` | `4.0.5` → `4.1.0` | 动态依赖、冻结消息、卸载／恢复、插件清理 |
| `@deepseek-ai/schemastery` | `3.18.5` → `3.19.0` | 保存值校验、动态占位符保护与客户端 JSON 重建 |
| `@deepseek-ai/dsh-web-frontend` | 当前 `0.2.2-rc.1` | 仅确认版本；本轮未运行浏览器回归 |

**这些是具体包和桌面壳的版本，不是 DSH CLI 或 DSH 自带 npm 管理器版本。** 本轮不以 `dsh --version` 推断 Core，也未单独验证 CLI 发行版本。

1.3.8 登记了八个历史基线（`0.2.1-alpha.2`、`0.2.1-alpha.3`、`0.2.1-rc.2` 至 `0.2.1-rc.5`、`0.2.2-rc.1`、`0.2.2-rc.3`）。1.3.10 保留这些记录，并加入页首三版；五个核心组件共用经测试与 `dshReleases` 对照的基线。`engines.dsh` 和 `dsh.compatibility.dsh` 现为 `>=0.2.1-alpha.2`：满足区间不证明该精确版本测试通过。Git Bash/Hindsight 的精确门控、MCP 原文守卫互相独立，未因 Core 升级放宽。

2026-11-14 复核当前桌面安装包（`DSH NEXT` 壳 `2.0.23-next` 随包 Core `0.2.2-rc.3`，cordis `4.1.0`，schemastery `3.19.0`）：只读解析 ASAR 索引并解包到临时目录后运行 host-smoke，rc.3 宿主 ALL PASS（插件真实加载、assemble、时间注入、作用域监听、卸载／恢复与 `refreshContext` 边界）；宿主 `evaluatePluginCompatibility` 按 includePrerelease 语义判定新范围命中。与 npm 发布的 `0.2.2-rc.1` 对照 `dsh-system-prompt`、`dsh-time-context`、`dsh-agent-instructions`、`dsh-tool-skill`、`dsh-agent-loop`、`dsh-scope`、`dsh-app-boot`：`dsh-time-context`、`dsh-agent-instructions`、`dsh-scope` 的 JS 无差异；`dsh-system-prompt`（PTY 面板 section 等）、`dsh-tool-skill`（team/mode）、`dsh-agent-loop`（运行时上下文实现）与 `dsh-app-boot`（WSL 平台支持）存在差异。新增或变更的英文未逐条补译，按原文守卫未命中时保留英文。本轮未做全包逐文件 SHA256 对照、设置页浏览器回归和生产 Profile 保存验收。

## 插件库兼容与固定来源复核

`engines.dsh` 与 `dsh.compatibility.dsh` 只声明 `>=0.2.1-alpha.2`。宿主按 includePrerelease 规则比较版本；未来预发布／正式版本不再需要逐版放行。发布前检查范围覆盖每个 compatible 版本，并用低于最低要求的版本和未来版本作正反例。只有实际核验才更新 `dshReleases` 与运行时组件版本元数据；范围放行不等于新增英文已验收。

DSH STORE 的固定源码策略还会识别文件与网络能力。本插件通过 Host 只读包 manifest 名称／版本，并由 Client 对已认证的固定同源诊断路径发 GET；配置保存使用宿主原生表单。这些是应如实审阅的功能，不为通过扫描而隐藏。商店目录更新、固定提交审阅与安装资格是独立步骤，GitHub／npm 发布成功不代表商店已恢复可安装；详见 [DSH STORE 规则](https://github.com/AI-Scarlett/DSH-Store/blob/main/registry/README.md)。

## 权限与数据边界

- Host 与 Client 物理隔离；原生设置页不使用浏览器存储代替 Profile 保存。
- 保存通过宿主原生配置表单完成；版本证据只读公开解析的包 manifest。诊断仅访问已认证的固定同源 GET，不向外部翻译服务发送提示词，不读账户凭据、不启动子进程。
- 消息翻译采用安全浅拷贝，保留身份和来源；无匹配时返回原消息数组，`reject` 决策原样透传。
- 精确命中的用户文本也可能被已有注入翻译器改写；它不是任意文本的语言隔离器。
- 没有工具时裁掉相关指引，但翻译插件不授予、扩大或代替宿主权限。

## 报告漏译

请提供脱敏后的英文原文、插件版本、目标 Profile／preset 和发生阶段。优先给最小片段，不上传密钥、Cookie、完整生产配置或未经脱敏的会话日志。可使用导出的纯函数先确认是“字典未命中”还是“运行链路未经过翻译”，见 [开发文档](development.md)。
