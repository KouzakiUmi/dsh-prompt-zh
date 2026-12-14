// 从指定宿主加载真正的分发包。输入、技能注册项、投影与会话记录均为内存夹具。
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as plugin from '../lib/index.js';
import { COMPONENTS, TranslationRuntime } from '../lib/rules.js';
import { versionResolver } from '../lib/settings-host.js';
import { schemaChecks } from './settings.mjs';

const [hostRoot, version] = process.argv.slice(2);
if (!hostRoot || !version) throw new Error('用法：node tests/core-compat.mjs <宿主目录> <预期精确版本>');
const host = createRequire(resolve(hostRoot, 'package.json'));
const load = name => import(pathToFileURL(host.resolve(`@deepseek-ai/${name}`)).href);
const manifest = name => host(`${name}/package.json`);
assert.equal(manifest('@deepseek-ai/dsh').version, version);
const cores = COMPONENTS.filter(c => !c.thirdParty);
const runtime = new TranslationRuntime({}, versionResolver({}, name => {
  if (cores.some(c => c.package === name)) return manifest(name);
}));
const op = runtime.operation('contract');
for (const c of cores) assert.equal(op.versions[c.id].version, version, c.id);

// 加载当前版本的实际 Schemastery，验证经过一次服务端重建、再序列化后仍可校验。
const schema = schemaChecks((await load('schemastery')).default);
const identity = 'core:harness:identity';
const settings = schema({ preferences: { overrides: { [identity]: '此项来自设置。' } } });
const configured = new TranslationRuntime(settings).operation('contract');
assert.equal(plugin.translate('harness:identity', 'You are an AI agent powered by DeepSeek Harness.', configured), '此项来自设置。');
console.log(`PASS ${version} settings: volatile 配置进入译文、Schema 双重序列化、未知条目与占位符守卫`);

const { renderAgentInstructions } = await load('dsh-agent-instructions');
const displayPath = 'fixture/AGENTS.md';
const body = 'Fixture author content remains English.';
const { text: instructions } = renderAgentInstructions([{ displayPath, absolutePath: `/${displayPath}`, content: body }], { maxBytes: 4096 });
const rendered = plugin.translateInjectedText(instructions, op);
assert.match(rendered, /以下工作区指令/u);
assert.ok(rendered.includes(`指令来源：${displayPath}`) && rendered.includes(body));

// 注册真实 tool-skill/time-context 的监听器。仅替代目录来源和时钟投影状态；
// 由宿主版本自己的插件生成消息，测试不复制被匹配的英文模板。
const handlers = [];
const tools = new Map();
const events = [];
const session = { get seq() { return events.length; }, get surface() { return { nodes: events.map((_e,i) => i) }; }, eventAt: i => events[i] };
const agent = { session };
const skill = { name: 'compat-fixture', description: 'Fixture routing text.', invocation: { modelInvocable: true, userInvocable: true }, source: 'runtime', provider: 'test' };
let available = [skill];
const fake = {
  tools: { register: t => tools.set(t.name, t), get: n => tools.get(n) },
  skills: { snapshot: async () => ({ complete: true, skills: available }) },
  workingDirectory: { host: () => undefined, ensure: async () => '/fixture', environment: () => undefined },
  get: () => undefined,
  fiber: { assertActive() {} },
  sessionProjections: { register: def => ({ stateOf: () => def.init() }) },
  on: (event, fn) => { assert.equal(event, 'agent/pre-step'); handlers.push(fn); },
};
const args = { agent, messages: [], turn: 1, step: 1, signal: new AbortController().signal };
function run() { return handlers.reduceRight((next, fn) => () => fn(args, next), () => ({ kind: 'enter', messages: [] }))(); }
(await load('dsh-tool-skill')).apply(fake, {});
const first = (await run()).messages[0];
assert.equal(first.source.kind, 'skill-catalog');
const [catalog] = plugin.translateMessages([first], op);
assert.match(catalog.content[0].text, /当前会话中有以下可用技能/u);
assert.ok(catalog.content[0].text.includes(skill.description));
assert.equal(catalog.source, first.source);
events.push({ type: 'user/message', data: first });
available = [];
const [empty] = plugin.translateMessages((await run()).messages, op);
assert.match(empty.content[0].text, /当前没有可通过 `skill` 工具使用的技能/u);
assert.doesNotMatch(empty.content[0].text, /A user may still invoke/u);
console.log(`PASS ${version} workspace/skills: 宿主生成的工作区基线、目录与清空消息；正文和来源保留`);

handlers.length = 0;
await (await load('dsh-time-context')).apply(fake, { timeZone: 'UTC', refreshIntervalMs: 0 });
const [clock] = plugin.translateMessages((await run()).messages, op);
assert.equal(clock.source.kind, 'time-context');
assert.match(clock.content[0].text, /准备第 1 轮、第 1 步/u);
assert.match(clock.content[0].text, /浏览器时区：不可用/u);
assert.doesNotMatch(clock.content[0].text, /Elapsed since/u);

for (const c of runtime.describe().components.filter(c => !c.thirdParty)) {
  assert.equal(c.currentVersion, version);
  assert.equal(c.versionStatus, 'exact', `${c.id} 缺少已核验版本 ${version}`);
}
console.log(`PASS ${version} time/metadata: 宿主时间注入与五个核心组件的精确版本信号`);
