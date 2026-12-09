// 直接驱动已注册的瀑布，不使用生产 Profile、真实 Agent 或模型。
import assert from 'node:assert/strict';
import { apply } from '../lib/index.js';

const scope = {};
const declared = (...names) => names.map(name => ({ name }));
const step = (names, agent = scope) => ({ scope, toolStep: { agent, declarations: declared(...names) } });
const oldShort = 'Start independent subagent delegations together in one assistant message and continue useful work while they run.';
const short = 'Start independent delegations with `subagent` together in one assistant message and continue useful work while they run.';
const multi = short + ' The concurrency limit of all the subagents is 8. When only waiting for their results remains, end your turn instead of sleeping or polling; the next result starts a new turn. Collect the subagent results required to complete the task before giving the user a final answer.\n\nBash, formatters, code generators, and scripts can overwrite concurrent edits without conflict detection; coordinate their changes explicitly. The agent integrating the work must review the final diff and run relevant tests.';
const sdk = { name: 'tools:sdk', order: 18, text: 'Literal SDK unchanged: {{verbatim}}', interpolate: false };
const upstreamRetirement = { name: 'tool:pwsh', order: 19, text: 'Upstream withdrawal remains authoritative.', retire: true };
const sections = [
  ['tool:read', 'Read only the permitted files.'],
  ['tool:jobs', 'Track every background job id you start.'],
  ['ui:deliverable-file-references', 'Prefer showing the primary results within your final response.'],
  ['tool:subagent', short],
  ['tool:web_fetch', 'Fetch the specified URL only.'],
  ['tool:workflow', 'Use the workflow tool ONLY when the user explicitly asks for a workflow.'],
  ['tool:xai-backend-search', 'The xAI server-side web_search and x_search operate in this step.'],
].map(([name, text], order) => ({ name, text, order })).concat(sdk, upstreamRetirement);
const contexts = [{ name: 'context:file-reference', text: 'Tokens prefixed with @ are paths the user explicitly referenced.' }];
const base = { sections, contexts, variables: { fixture: 1 } };
const policyNames = ['policy:network', 'policy:filesystem', 'policy:delegation'];
const byName = (rows, name) => rows.find(row => row.name === name);

function harness(services = {}, preferences) {
  let handle;
  apply({
    get: name => services[name], inject() {},
    on(name, listener) { if (name === 'system-prompt/assemble') handle = listener; },
  }, { preferences });
  return (context, assembly = base) => handle(assembly, context, async () => assembly);
}

function originalNotEmpty(result, input = base) {
  for (const row of input.sections) assert.deepEqual(byName(result.sections, row.name), row, row.name);
  assert.deepEqual(result.contexts, input.contexts);
  for (const name of policyNames) {
    // 这些有序宿主的合成策略只能撤回。普通来源即使同名，也不属于本插件。
    if (!byName(input.sections, name)) assert.equal(byName(result.sections, name)?.retire, true, name);
  }
}

const assemble = harness();
const names = ['read', 'present', 'job_output', 'job_kill', 'subagent', 'run_code'];
const known = await assemble(step(names));
assert.match(byName(known.sections, 'policy:filesystem').text, /检查文本用/);
assert.match(byName(known.sections, 'policy:delegation').text, /subagent/);
assert.match(byName(known.sections, 'tool:jobs').text, /job_output.*job_kill/);
assert.match(byName(known.sections, 'ui:deliverable-file-references').text, /present/);
assert.equal(known.contexts[0].name, 'prompt-zh:context:file-reference');
assert.equal(byName(known.sections, sdk.name), sdk);
assert.equal(byName(known.sections, upstreamRetirement.name), upstreamRetirement);
assert.equal('tools' in known, false, '不能把工具声明加入新宿主的 presentation');

// 旧形态仍可用；传给旧服务的作用域和步骤不丢失。
const legacySet = { view: owner => { assert.equal(owner, scope); return new Map(names.map(n => [n, null])); } };
assert.deepEqual(await assemble({ scope, toolSet: legacySet }), known);
assert.deepEqual((await assemble({}, { ...base, tools: declared(...names) })).sections, known.sections);
const service = harness({ tools: { schemas(owner) { assert.equal(owner, scope); return declared(...names); } } });
assert.deepEqual(await service({ scope }), known);

const empty = await service({ ...step([]), toolSet: legacySet }); // 更宽的旧来源不能覆盖已声明的空集。
assert.equal(byName(empty.sections, 'policy:filesystem').retire, true);
assert.equal(byName(empty.sections, 'tool:jobs').retire, true);
assert.doesNotMatch(byName(empty.sections, 'ui:deliverable-file-references').text, /present/);
assert.equal(empty.contexts.length, 0);
const some = await assemble(step(['job_output']));
assert.match(byName(some.sections, 'tool:jobs').text, /job_output/);
assert.doesNotMatch(byName(some.sections, 'tool:jobs').text, /job_kill/);

originalNotEmpty(await assemble({ scope }));
originalNotEmpty(await service(step(names, {}))); // 外来步骤不能借用该服务的完整目录。
originalNotEmpty(await service({ toolStep: { declarations: declared('read') } }));
originalNotEmpty(await service({ scope, toolStep: { agent: scope, declarations: [{ name: 'read' }, null] } }));
originalNotEmpty(await service({ scope, toolStep: { agent: scope, get declarations() { throw Error('unavailable'); } } }));
originalNotEmpty(await service({ scope, toolSet: { view: () => new Map([[undefined, {}]]) } }));
originalNotEmpty(await service({ scope, toolSet: { view: () => [] } }));
originalNotEmpty(await assemble({}, { ...base, tools: [{ get name() { throw Error('unavailable'); } }] }));
const brokenTools = { ...base, get tools() { throw Error('unavailable'); } };
const passthrough = await assemble({}, brokenTools);
originalNotEmpty(passthrough);
assert.equal(Object.getOwnPropertyDescriptor(passthrough, 'tools').get, Object.getOwnPropertyDescriptor(brokenTools, 'tools').get);
const ownerPolicy = { name: 'policy:filesystem', text: 'Source-owned policy.', order: 20 };
const withOwner = { ...base, sections: [...base.sections, ownerPolicy] };
originalNotEmpty(await assemble({}, withOwner), withOwner);
const legacyWithoutOrder = { ...base, sections: [{ name: 'tool:read', text: 'Keep the source.' }] };
assert.deepEqual(await assemble({}, legacyWithoutOrder), legacyWithoutOrder);

// 旧的单句可压缩，不能据此前缀吞掉 Alpha.4 新增的并发上限、等待、写入审阅或未知尾段。
for (const text of [multi, short + '\n\nFuture restrictions.', oldShort + '\n\nChanged permissions.']) {
  const extended = { ...base, sections: [{ name: 'tool:subagent', order: 4, text }] };
  assert.equal(byName((await assemble(step(names), extended)).sections, 'tool:subagent').text, text);
}

const userJobs = '自定义后台规则：job_output、job_kill。';
const custom = harness({}, { overrides: { 'core:tool:jobs': userJobs } });
assert.equal(byName((await custom(step(names))).sections, 'tool:jobs').text, userJobs);
assert.notEqual(byName((await custom(step(['job_output']))).sections, 'tool:jobs').text, userJobs);
assert.equal(byName((await custom({ scope })).sections, 'tool:jobs').text, byName(base.sections, 'tool:jobs').text);
assert.equal(byName((await custom(step(names))).sections, 'tool:jobs').text, userJobs);
const disabled = harness({}, { disabledComponents: ['core', 'context'] });
originalNotEmpty(await disabled(step(names)));
