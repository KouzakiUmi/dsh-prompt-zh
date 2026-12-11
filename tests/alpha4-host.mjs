// 使用指定安装的真实 ToolStep、工具注册表、提示词与内存 Session；不打开任何生产会话。
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

const [hostRoot, pluginDir] = process.argv.slice(2);
if (!hostRoot) throw new Error('用法：node tests/alpha4-host.mjs <Alpha 4 宿主目录> [要验证的插件目录]');
const requireHost = createRequire(resolve(hostRoot, 'package.json'));
const load = (name) => import(pathToFileURL(requireHost.resolve(name)).href);
assert.equal(requireHost('@deepseek-ai/dsh/package.json').version, '0.2.3-alpha.4');
const plugin = await import(pluginDir ? pathToFileURL(resolve(pluginDir, 'lib/index.js')).href : '../lib/index.js');
const { Context } = await load('@deepseek-ai/cordis');
const { SystemPrompt } = await load('@deepseek-ai/dsh-system-prompt');
const persona = await load('@deepseek-ai/dsh-persona');
const { default: Projections } = await load('@deepseek-ai/dsh-session-projection');
const { default: Tools } = await load('@deepseek-ai/dsh-tools');
const native = await load('@deepseek-ai/dsh-tool-registry-native');
const { ToolStep } = await load('@deepseek-ai/dsh-tools/pipeline');
const { SessionId, checkSessionLog } = await load('@deepseek-ai/dsh-session');
const { ArraySessionData } = await load('@deepseek-ai/dsh-session-data');
const { Session } = await load('@deepseek-ai/dsh-session-store');

const ctx = new Context();
const id = SessionId('prompt-zh-alpha4-fixture');
const data = new ArraySessionData(checkSessionLog(id, undefined, undefined, undefined, 'snapshot'));
try {
  await ctx.plugin(Projections);
  await ctx.plugin(SystemPrompt);
  await ctx.plugin(Tools);
  await ctx.plugin(native);
  await ctx.plugin(plugin);
  const personaMount = ctx.plugin(persona, { prefix: 'You are a coding agent powered by the {{model}} model.' });
  await personaMount;
  ctx.systemPrompt.variable('model', () => 'local-fixture');
  const session = Session.fromData(data, { mode: 'create' });
  const agent = { session };
  session.append('turn/start', { turn: 1 });
  session.append('step/start', { turn: 1, step: 1 });
  const names = ['read', 'job_output', 'job_kill', 'present'];
  function register(name) {
    return ctx.tools.register({
      name, description: 'Fixture tool. Keep its schema unchanged.',
      parameters: { type: 'object', properties: {} },
      output: { schema: { type: 'string' }, render: () => [] },
      execute() { throw new Error('隔离测试禁止执行工具'); }
    });
  }
  ctx.systemPrompt.section({ name: 'tool:jobs', order: 300, text: 'Track every background job id.' });
  ctx.systemPrompt.section({ name: 'ui:deliverable-file-references', order: 400, text: 'Prefer showing the primary results before linking deliverables.' });
  // 直接从当前目标版宿主取 Timeline 的原文，避免重复的夹具与实际发布版漂移。
  const timelineSource = readFileSync(resolve(dirname(requireHost.resolve('@deepseek-ai/dsh-timeline/package.json')), 'src/guidance.ts'), 'utf8');
  const timeline = timelineSource.match(/const instructions = `([^`]+)`/u)?.[1];
  const worker = timelineSource.match(/const workerInstructions = `([^`]+)`/u)?.[1];
  assert.ok(timeline && worker);
  const { GUIDANCE: terminalPanel } = await load('@deepseek-ai/dsh-terminal-panel');
  ctx.systemPrompt.section({ name: 'tool:pty-panel', order: 310, text: terminalPanel });
  const languageSuffix = 'For Timeline task-tree content only, write titles, descriptions, progress notes, results, and discussion replies in English. Follow the user\'s language instructions for all other work and conversation.';
  let timelineText = `${timeline}\n\n${languageSuffix}`;
  ctx.systemPrompt.section({ name: 'timeline:planning', order: 120, text: () => timelineText, interpolate: false });
  ctx.systemPrompt.context({ name: 'sandbox:policy', order: 110, text: 'Current DSH file policy: danger-full-access. The DSH file sandbox does not restrict file modifications by available operations.' });
  ctx.systemPrompt.context({ name: 'tool-environment:current', required: true, order: 120, text: 'Tool calls run on the local machine, host "fixture".' });
  const capture = () => ToolStep.capture(ctx.tools, agent);
  const assemble = (toolStep) => ctx.systemPrompt.assemble({ scope: agent, agent, session, toolStep });
  const text = (a, name) => a.sections.find(s => s.name === name && !s.retire)?.text ?? '';
  function commit(assembly) {
    const changes = new Map();
    for (const { message, intent } of assembly.systemUpdates(false)) {
      session.append('system/message', { turn: 1, step: 1, message }, intent);
      for (const row of message.source.sections) changes.set(row.name, row.state);
    }
    return changes;
  }

  // 注册表在 capture 后改变；必须跟随本步已声明的快照，而非更宽或更新的实时注册表。
  const remove = names.map(register);
  const advertised = capture();
  for (const dispose of remove) dispose();
  const withTools = await assemble(advertised);
  assert.deepEqual(withTools.tools.map(t => t.name).sort(), [...names].sort());
  assert.ok(withTools.tools.every(t => t.description === 'Fixture tool. Keep its schema unchanged.'));
  assert.match(text(withTools, 'policy:filesystem'), /`read`/u);
  assert.match(text(withTools, 'tool:jobs'), /job_output/u);
  assert.match(text(withTools, 'ui:deliverable-file-references'), /present/u);
  assert.match(text(withTools, 'timeline:planning'), /timeline_tree.*timeline_tasks[\s\S]+timeline_pull[\s\S]+Timeline: tree=<id>; tasks=<ids>[\s\S]+讨论回复使用 English/u);
  assert.ok(text(withTools, 'timeline:planning').length < timelineText.length);
  assert.match(text(withTools, 'tool:pty-panel'), /terminal_open.*terminal_close.*进程继续运行.*仅在策略允许下.*密码和一次性验证码由用户/u);
  assert.ok(text(withTools, 'tool:pty-panel').length < terminalPanel.length);
  assert.match(text(withTools, 'deployment:persona-prefix'), /必须使用简体中文思考和输出面向用户的说明/u);
  const refreshed = ctx.systemPrompt.refreshContext(withTools, { scope: agent, agent, session }).contexts;
  assert.match(refreshed.find(c => c.name === 'prompt-zh:sandbox:policy').text, /当前 DSH 文件策略/u);
  assert.deepEqual(refreshed.filter(c => c.name.endsWith('tool-environment:current')).map(c => c.text), ['Tool calls run on the local machine, host "fixture".']);
  assert.equal(commit(withTools).get('policy:filesystem'), 'active');
  assert.ok(session.deriveMessages().some(message => message.role === 'system' && message.content.some(block =>
    block.text?.includes('你是由 local-fixture 模型驱动的编程代理。\n必须使用简体中文思考和输出'))),
    '实装宿主系统消息中保留动态模型名和新语言规则');

  const empty = capture();
  names.forEach(register);
  const withoutTools = await assemble(empty);
  assert.equal(withoutTools.tools.length, 0);
  assert.equal(text(withoutTools, 'policy:filesystem'), '');
  assert.equal(text(withoutTools, 'tool:jobs'), '');
  assert.doesNotMatch(text(withoutTools, 'ui:deliverable-file-references'), /present/u);
  assert.equal(commit(withoutTools).get('policy:filesystem'), 'retired');
  const restored = commit(await assemble(capture()));
  for (const key of ['tool:jobs', 'policy:filesystem']) assert.equal(restored.get(key), 'active');

  timelineText = worker;
  assert.match(text(await assemble(capture()), 'timeline:planning'), /任务树由派工人管理.*已验证结果/u);
  timelineText = `${timeline}\n\nUnknown new Timeline rule.`;
  assert.equal(text(await assemble(capture()), 'timeline:planning'), timelineText);

  await personaMount.dispose();
  const complete = 'You are a helpful software engineer assistant.';
  await ctx.plugin(persona, { prefix: complete, complete: true, includeRuntimeContext: false });
  assert.deepEqual((await assemble(capture())).sections.map(section => section.text), [complete],
    '完整 persona 由宿主保留，插件不得另加语言规则');
  console.log('PASS Alpha 4: 工具快照、指引撤回与恢复、普通及完整 persona、真实 Timeline 源文与专用语言');
} finally {
  await ctx.fiber.dispose();
  await data.close();
}
