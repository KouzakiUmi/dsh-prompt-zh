<p align="center">
  <img src="https://raw.githubusercontent.com/KouzakiUmi/dsh-prompt-zh/main/assets/banner.svg" width="100%" alt="Prompt ZH：让Deepseek使用中文回复。系统段落、MCP 指导与已知运行时注入；其他模型的语言遵循情况可能不同。">
</p>

<div align="center">

# Prompt ZH

**少一点语言切换，多一点规则可读性。**

DeepSeek Harness 的系统提示词中文化插件。精简已知的英文指引，在普通预设中要求使用简体中文思考、汇报进度和给出最终回复；不改宿主源码、工具名或参数结构。

<sub>中文提示词是语言引导，不是输出保证。其他模型不一定同样遵循；本轮未做跨模型回复语言对照测试。</sub>

[![Release](https://github.com/KouzakiUmi/dsh-prompt-zh/actions/workflows/release.yml/badge.svg)](https://github.com/KouzakiUmi/dsh-prompt-zh/actions/workflows/release.yml)
[![npm](https://img.shields.io/npm/v/dsh-prompt-zh?color=1f6feb&label=npm)](https://www.npmjs.com/package/dsh-prompt-zh)
[![MIT](https://img.shields.io/badge/license-MIT-68786a)](LICENSE)

[开始使用](#开始使用) · [覆盖范围](#中文化不等于全部改写) · [兼容性](docs/compatibility.md) · [开发文档](docs/development.md) · [更新记录](CHANGELOG.md)

</div>

## 规则更易读，契约不改动

它不是聊天翻译器。Prompt ZH 在宿主的提示词组装和运行时注入环节处理已知规则，并提供原生译文设置页：逐条编辑实际替换用的译文、按组件开关、查看精确版本与插件阶段的命中／输出改变信号。

| 你关心的内容 | Prompt ZH 如何处理 |
| --- | --- |
| 系统行为指引 | 精简交付、计划模式、Timeline、委派和侧栏终端等已知提示词；保留关键约束，按当前可见工具裁剪相关句子 |
| MCP 使用规则 | Blender、Context7、GitHub、Playwright、Chrome DevTools 按已知原文守卫翻译，不依赖服务器版本；未知服务器保持原文，不用 MCP 客户端版本冒充 |
| 运行时提醒 | 翻译已知的时间、工作区、技能目录与 Hindsight 包装。匹配的可选上下文在刷新后可保留中文；工作目录、当前主机、协作身份等必需事实以及快照标题可能由宿主重新生成，仍为英文。`prompt-zh:*` 是中文化条目的来源名，不表示重复注入 |
| Git Bash 附加指导 | 中文化已知 MSYS 路径、shell 路由及 `run_code` 开启／关闭提示；只替换匹配的 Bash description 附加文本 |
| 工具调用契约 | 保留工具名、参数 schema、代码和动态值；通用 description 及未知附加内容保持原文 |

### 看一个真实例子

```text
You are an AI agent powered by DeepSeek Harness.
↓
你是由 DeepSeek Harness 驱动的 AI agent。
```

```text
Browser time zone for this request: unavailable. Ask the user to clarify otherwise-unqualified dates and times.
↓
本次请求的浏览器时区：不可用。请用户澄清未明确限定时区的日期和时间。
```

<sub>示例与横幅取自当前翻译函数，并有离线断言；横幅是说明图，不是 DSH 界面截图。</sub>

## 中文化，不等于全部改写

**已知规则才替换，未知内容不猜译。** 翻译可以重复执行；没有命中时保留原文。工具相关句子只按已确认的本步工具声明裁剪。Core `0.2.3-alpha.4` 使用 `toolStep.declarations`；读取失败不等于工具集为空，此时保留宿主指引，不自行推测可用工具。

运行时翻译保留全局兜底，并在 agent 初始化完成后注册本 agent 的作用域监听器，覆盖随后由 preset 挂载的时间等注入；对已经存在的 agent 回补，并随 agent、依赖或插件卸载清理。

Git Bash、Hindsight 按独立的精确版本门控；已知 MCP 只翻译命中的原文。Core `0.2.2-rc.1` 起工具声明由提供方持有，通用工具说明和参数不是此插件的翻译入口。具体基线和未覆盖范围见[兼容性说明](docs/compatibility.md)。

## 逐条编辑译文

在宿主的 **Prompt ZH 设置页**或插件配置区域中，每条内置译文都有区块、匹配方式、已核验／当前解析版本和处理计数。编辑框默认是内置译文，保存覆盖值后由实际翻译函数读取；不能编辑原文匹配规则。

- **保存到当前 Profile**：使用原生配置表单及修订号校验，不使用浏览器存储代替。保存成功不代表已经遇到原文或最终请求已生效。
- **还原全部草稿／还原此条草稿**：只改变编辑内容，再点保存才持久化。
- **组件开关**：关闭后对应文本保留原文；第三方版本门控不能由开关绕过（MCP 已知 server 例外：按每条原文守卫执行，不依赖服务器版本，未知 server 仍不翻译）。
- **刷新信号**：读取当前保存配置的累计命中／输出改变；不保留会话正文或动态捕获值。
- **工具可见性保护**：关联工具缺失时，该段自定义译文临时回退内置值再裁剪，并显示回退次数；保存值不变，关联工具齐全时继续使用自定义译文。

动态 `$1`、`$2` 等占位符必须保留。保存失败或并发冲突保留草稿，不会自动覆盖更新后的远端配置。详见[设置说明](<docs/settings.md>)。

> [!IMPORTANT]
> **仍看到英文，不一定是插件未生效。** 宿主在翻译之后重建的 runtime-context 快照、创建完成后新增的外层注入方，以及宿主之外追加的系统消息仍可能为英文。技能自身的摘要／正文、未知 MCP 正文和工具 schema 也不做全面翻译。完整边界见 [兼容性与覆盖范围](docs/compatibility.md)。

## 开始使用

### 安装 npm 版本

一般安装参考使用 `dsh plugin`，以下统一以 `web` 作为示例 Profile：

```powershell
dsh plugin --profile web add dsh-prompt-zh
```

更新已安装版本：

```powershell
dsh plugin --profile web update dsh-prompt-zh@latest
```

`web` 仅是文档示例，不代表你的实际安装目标。实际操作前应核实环境、Profile 和命令入口；Desktop 使用目标桌面壳自带的 DSH Desktop CLI，不用独立公共/Core CLI 管理保留的 `desktop` Profile，也不在 Profile 中裸跑 npm/pnpm 安装。

安装／更新后，按部署方式重新启动或重载 DSH，让 Host 插件重新加载。**npm 徽章显示实际已发布版本；main、版本字段与当前运行会话不自动等同。**

### 使用固定版本的 Release 包

从 [GitHub Releases](https://github.com/KouzakiUmi/dsh-prompt-zh/releases) 下载 `dsh-prompt-zh.tgz`，使用下载文件的绝对路径：

```powershell
dsh plugin --profile web add "<tarball 的绝对路径>"
```

不要把 GitHub 源码 ZIP 当作验证过的发布包。已有安装优先用上面的 npm 更新命令。

## 克制，也包括权限

**不读取账户凭据，不改宿主安装包，不启动子进程，不向外部翻译服务发送提示词。** 翻译处理本身不写文件；保存操作复用宿主原生配置表单，由宿主写入当前 Profile。版本证据只读取公开解析得到的包 manifest 名称／版本；客户端仅以同源 GET 读取已认证的固定诊断路径，不进行外部网络翻译。

- `systemPrompt` 是必需宿主服务；`agents` 动态接入，缺少时保留静态翻译与全局兜底。
- Node.js 要求 `>=18`；DSH 仅声明最低版本 `>=0.2.1-alpha.2`，不再对后续 alpha、RC 或稳定版设置安装上限。范围决定是否允许尝试加载，不等于逐版测试。只有实际核验的版本才登记到 `dshReleases`；不因通过区间检查而放宽第三方规则的精确版本门控或原文保护。
- **1.3.10 回归基线：`0.2.2-rc.5`、`0.2.3-alpha.3`、`0.2.3-alpha.4`。** 覆盖工作区和技能包装、时间、配置 Schema、系统提示与运行时快照；旧版本的历史证据继续保留。这里不是对每条英文、所有客户端或每种模型组合的全量认证。

## 进一步了解

| 文档 | 内容 |
| --- | --- |
| [兼容性与覆盖范围](docs/compatibility.md) | 能翻译什么、英文残留原因、已验证环境与权限边界 |
| [开发与验证](docs/development.md) | 模块结构、离线测试、真实宿主验证、打包与发布流程 |
| [1.3.2 历史加固报告](docs/audit-report.md) | 当时的审查与测试记录；最新版本以兼容性说明和更新记录为准 |
| [更新记录](CHANGELOG.md) | Alpha 4 工具可见性、系统增量巡检，以及早期版本的撤回、兼容和快照修复 |
| [展示资源说明](assets/README.md) | 横幅的事实来源、字体引用与文档素材约定 |

---

[MIT License](LICENSE) · [报告问题](https://github.com/KouzakiUmi/dsh-prompt-zh/issues) · [GitHub Releases](https://github.com/KouzakiUmi/dsh-prompt-zh/releases)
