import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as localization from '../lib/index.js';

// Run against the actual Alpha 3 packages. The Session exists in memory only.
const hostRoot = process.argv[2];
if (!hostRoot) throw new Error('用法：node tests/alpha3-host.mjs <Alpha 3 宿主 app 根目录>');
const requireHost = createRequire(resolve(hostRoot, 'package.json'));
assert.equal(requireHost('@deepseek-ai/dsh/package.json').version, '0.2.3-alpha.3');
const load = (name) => import(pathToFileURL(requireHost.resolve(name)).href);
const { Context, Service } = await load('@deepseek-ai/cordis');
const { default: SessionProjectionRegistry } = await load('@deepseek-ai/dsh-session-projection');
const { Session, SessionId } = await load('@deepseek-ai/dsh-session');
const { SystemPrompt, renderContextSnapshot, renderPrompt } = await load('@deepseek-ai/dsh-system-prompt');
const { default: Tools } = await load('@deepseek-ai/dsh-tools');
const { ToolStep, NativeToolRegistry } = await load('@deepseek-ai/dsh-tools/pipeline');
const ctx = new Context();

try {
  await ctx.plugin(SessionProjectionRegistry);
  await ctx.plugin(SystemPrompt);
  await ctx.plugin(Tools);
  ctx.tools.setRoot(new NativeToolRegistry());
  class TestPackages extends Service {
    constructor(owner) { super(owner, 'pluginPackages'); }
    packageOf(name) {
      if (!name.startsWith('@deepseek-ai/')) return undefined;
      const { version } = requireHost(name + '/package.json');
      return { name, version };
    }
  }
  await ctx.plugin((owner) => { new TestPackages(owner); });
  await ctx.plugin(localization);
  const prompt = ctx.systemPrompt;
  const release = prompt.section({
    name: 'tool:structured_output', order: 305,
    text: 'When you have your final answer, you MUST report it by calling the `structured_output` tool with arguments matching its parameter schema exactly. Do not finish with a plain text answer: only the tool call counts as your result.',
    retirement: 'The fixture tool guidance has been withdrawn.'
  });
  prompt.context({
    name: 'sandbox:policy', order: 110,
    text: 'Current DSH file policy: danger-full-access. The DSH file sandbox does not restrict file modifications by available operations.'
  });
  const session = Session.create(SessionId('prompt-zh-alpha3'));
  session.append('turn/start', { turn: 1 });
  session.append('step/start', { turn: 1, step: 1 });
  const agent = { session };
  let registrations = [];
  function assemble(names) {
    registrations.forEach(dispose => dispose());
    registrations = names.map(name => ctx.tools.register({
      name, description: 'Fixture declaration.', parameters: { type: 'object', properties: {} },
      output: { schema: { type: 'string' }, render: () => [] },
      execute() { throw new Error('隔离测试不执行工具'); }
    }));
    return prompt.assemble({ session, agent, scope: agent, toolStep: ToolStep.capture(ctx.tools, agent) });
  }
  function commit(assembly) {
    const updates = assembly.systemUpdates(false);
    for (const { message, intent } of updates) {
      session.append('system/message', { turn: 1, step: 1, message }, intent);
    }
    return updates.map(({ message }) => message);
  }
  const active = await assemble(['structured_output', 'read']);
  assert.match(renderPrompt(active), /有最终答案时/u);
  assert.match(renderContextSnapshot(prompt.refreshContext(active)), /当前 DSH 文件策略/u);
  const [first] = commit(active);
  assert.ok(first.content.some(({ text }) => /有最终答案时/u.test(text)));
  const visibleTool = first.source.sections.find(({ name }) => name === 'tool:structured_output');
  assert.equal(visibleTool?.state, 'active');

  const files = first.source.sections.find(({ name }) => name === 'policy:filesystem');
  assert.equal(files?.state, 'active');
  assert.ok(Number.isFinite(files.order));
  assert.match(renderPrompt(active), /检查文本用/);

  const gated = await assemble([]);
  assert.doesNotMatch(renderPrompt(gated), /有最终答案时|检查文本用/u);
  const gatedUpdates = commit(gated).flatMap(({ source }) => source.sections);
  for (const name of ['tool:structured_output', 'policy:filesystem']) {
    assert.equal(gatedUpdates.find((section) => section.name === name)?.state, 'retired');
  }
  assert.deepEqual(commit(await assemble([])), [], '已经撤销的指导不重复写入');
  const restored = commit(await assemble(['structured_output', 'read'])).flatMap(({ source }) => source.sections);
  for (const name of ['tool:structured_output', 'policy:filesystem']) {
    assert.equal(restored.find((section) => section.name === name)?.state, 'active');
  }

  release();
  const retired = await assemble([]);
  assert.equal(retired.sections.find(({ name }) => name === 'tool:structured_output')?.retire, true,
    '失去工具时仍须保留宿主 retire: true；省略会让已提交指导继续有效');
  const messages = commit(retired);
  const retirement = messages.flatMap(({ source }) => source.sections).find(({ name }) => name === 'tool:structured_output');
  assert.equal(retirement?.state, 'retired');
  assert.ok(messages.some(({ content }) => content.some(({ text }) => text === 'The fixture tool guidance has been withdrawn.')));
  console.log('PASS Alpha 3: 实际 ToolStep 与内存 Session，工具指引撤回、恢复及宿主退役通知');
} finally {
  await ctx.fiber.dispose();
}
