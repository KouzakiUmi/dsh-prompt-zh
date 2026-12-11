#!/usr/bin/env node
// 发布前机械校验：包名 / dsh.bundle / peer 归属 / repository / files / exports / patch 注册。
// 在本地与 GitHub Actions 中都运行；任何一项失败即退出非零。
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { satisfiesRange } from './compat-range.mjs';

const PKG_NAME = "dsh-prompt-zh";
const OWNER = "KouzakiUmi";

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fail = (m) => { console.error('FAIL ' + m); process.exitCode = 1; };
const ok = (m) => console.log('PASS ' + m);

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

if (pkg.name !== PKG_NAME) fail(`package.name 应为 ${PKG_NAME}，实际 ${pkg.name}`);
else ok('package.name = ' + PKG_NAME);

if (pkg.private === true) fail('package.private 为 true，无法发布');
else ok('未标记 private');

if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(pkg.version || '')) fail('version 不是 semver: ' + pkg.version);
else ok('version = ' + pkg.version);

const dsh = pkg.dsh || {};
if (!dsh.bundle || !dsh.bundle.patch) fail('缺少 dsh.bundle.patch');
else if (!existsSync(join(root, dsh.bundle.patch))) fail('dsh.bundle.patch 指向的文件不存在: ' + dsh.bundle.patch);
else ok('dsh.bundle.patch -> ' + dsh.bundle.patch);

// DSH 范围放行后续 alpha/rc，dshReleases 只记录已核验基线；
// 范围必须覆盖每个 compatible 版本；进入 0.3.0 线必须已有 0.3.0 基线，且不得越过尚未验收的 0.3.1 线。
const dshRange = pkg.engines?.dsh;
const releaseStates = Object.entries(dsh.compatibility?.dshReleases || {});
const supported = releaseStates.filter(([, state]) => state === 'compatible').map(([version]) => version).sort();
const invalidState = releaseStates.filter(([, state]) => !['compatible', 'incompatible', 'unknown'].includes(state));
if (typeof dshRange !== 'string' || dshRange.trim() === '') fail('engines.dsh 必须是非空范围');
else if (dsh.compatibility?.dsh !== dshRange) fail('engines.dsh 与 dsh.compatibility.dsh 必须一致');
else if (invalidState.length) fail('dshReleases 含非法状态: ' + invalidState.map(([v, s]) => `${v}=${s}`).join(', '));
else if (!supported.length) fail('dshReleases 至少需要一个 compatible 版本');
else {
  try {
    const outside = supported.filter((version) => !satisfiesRange(version, dshRange));
    const enters030 = satisfiesRange('0.3.0-0', dshRange) || satisfiesRange('0.3.0', dshRange);
    const has030Baseline = supported.some((version) => version.startsWith('0.3.0-'));
    if (outside.length) fail(`DSH 范围未覆盖已核验版本: ${outside.join(', ')}`);
    else if (enters030 && !has030Baseline) {
      fail('DSH 范围已进入 0.3.0 线，但 dshReleases 没有 0.3.0 的已核验基线');
    } else if (satisfiesRange('0.3.1-0', dshRange)) {
      fail('DSH 范围越过 0.3.1 线；0.3.1 尚未验收，需先更新范围与基线再发版');
    } else ok(`DSH 范围 ${dshRange} 覆盖 ${supported.length} 个已核验版本${enters030 ? '，含 0.3.0 线' : '，且止于 0.2.x'}`);
  } catch (error) {
    fail('DSH 范围无法解析: ' + error.message);
  }
}

const peer = pkg.peerDependencies || {};
const corePeers = Object.keys(peer).filter((k) => k.startsWith('@deepseek-ai/'));
const coreDeps = Object.keys(pkg.dependencies || {}).filter((k) => k.startsWith('@deepseek-ai/'));
if (coreDeps.length > 0) fail('@deepseek-ai/* 出现在 dependencies（应只在 peerDependencies）: ' + coreDeps.join(', '));
else ok(corePeers.length ? `核心包仅声明在 peerDependencies（${corePeers.length} 个）` : '未声明 @deepseek-ai/* 依赖');

const repo = typeof pkg.repository === 'string' ? pkg.repository : (pkg.repository || {}).url || '';
if (!repo.includes(`${OWNER}/${PKG_NAME}`)) fail(`repository 缺失或未指向 ${OWNER}/${PKG_NAME}：${repo || '(空)'}`);
else ok('repository 指向 ' + OWNER + '/' + PKG_NAME);

const files = pkg.files || [];
if (!files.includes('cordis.patch.yml')) fail('files 缺少 cordis.patch.yml');
else ok('files = ' + files.join(', '));

for (const [key, target] of Object.entries(pkg.exports || {})) {
  if (typeof target !== 'string') continue;
  if (target.includes('*')) {
    if (!existsSync(join(root, dirname(target)))) fail(`exports["${key}"] -> ${target} 目录不存在`);
    continue;
  }
  if (!existsSync(join(root, target))) fail(`exports["${key}"] -> ${target} 文件不存在`);
}
ok('exports 目标均存在');

const patchPath = join(root, dsh.bundle.patch || 'cordis.patch.yml');
if (existsSync(patchPath)) {
  const patch = readFileSync(patchPath, 'utf8');
  if (!patch.includes('- insert:')) fail('cordis.patch.yml 缺少 - insert: 结构');
  else if (!new RegExp('name:\\s*' + PKG_NAME + '\\b').test(patch)) fail('cordis.patch.yml 未注册 name: ' + PKG_NAME);
  else ok('cordis.patch.yml 含 insert 条目(' + PKG_NAME + ')');
}

if (process.exitCode) console.error('\n清单校验未通过 —— 以上 FAIL 项修完再发版。');
else console.error('\n清单校验全部通过。');
