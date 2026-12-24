import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTE, RECENT_COUNT, plain, parseNow, resolvePaths, snapshot, apply } from '../index.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sampleNow = path.join(root, 'examples', 'notes', 'now.md');
const sampleDiary = path.join(root, 'examples', 'notes', 'diary');

test('bundled examples produce the documented fictional snapshot', async () => {
  const snap = await snapshot();
  assert.equal(snap.nowUpdated, '2026-12-24 10:05');
  assert.equal(snap.todayLabel, '12-24 周四');
  assert.equal(snap.duty, '小满');
  assert.equal(snap.activity, '今日活动：晒书与整理纸页。');
  assert.equal(RECENT_COUNT, 3);
  assert.deepEqual(snap.items.map(x => x.heading), ['10:05 把桌子擦亮', '09:10 翻开新的一页', '16:40 给邻座递一杯茶']);
  assert.match(snap.items[1].body, /空白书签/);
  assert.deepEqual(snap.diaries, ['20261224', '20261223', '20261220', '20261219']);
  assert.ok(!Number.isNaN(Date.parse(snap.generatedAt)));
});

test('plain() strips only the small formatting used by the notes', () => {
  assert.equal(plain('**粗体** 和 `代码` 和 [链接](https://example.test)'), '粗体 和 代码 和 链接');
});

test('parseNow reads duty, activity, bold entries, and keeps only newest three in reverse order', () => {
  const big = '长'.repeat(380);
  const raw = [
    '# 测试屋 · 现在（2026-01-02 12:34）',
    '- **今天**：01-02 周五，小木值日。今日活动：**读**一本书。',
    '## 01-01',
    '- **07:00 太早的**：会被裁掉',
    '- **08:00 更早的**：应当保留为三条里的第三条',
    '## 01-02',
    '- **09:00 第一件**：正文',
    '- **10:00 第二件**：' + big,
    '## 工具 / 现状',
    '- **不该进日志**：这一节之后都不取',
  ].join('\n');
  const got = parseNow(raw);
  assert.equal(got.updated, '2026-01-02 12:34');
  assert.equal(got.todayLabel, '01-02 周五');
  assert.equal(got.duty, '小木');
  assert.equal(got.activity, '今日活动：读一本书。');
  assert.deepEqual(got.items.map(x => x.heading), ['10:00 第二件', '09:00 第一件', '08:00 更早的']);
  assert.equal(got.items[0].body.length, 361);
  assert.ok(got.items[0].body.endsWith('…'));
});

test('missing or unknown lines degrade to empty strings, not exceptions', () => {
  const got = parseNow('# 只有标题\n正文没有格式\n');
  assert.equal(got.updated, null);
  assert.equal(got.duty, '');
  assert.deepEqual(got.items, []);
});

test('custom paths work for real private data without changing code', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asun-desk-'));
  try {
    const notes = path.join(dir, 'mine');
    await fs.mkdir(path.join(notes, 'diary'), { recursive: true });
    await fs.writeFile(path.join(notes, 'now.md'), '# 我的现在（2026-02-03 04:05）\n- **今天**：02-03 周二，自己值日。今日活动：测试。\n## 02-03\n- **04:05 一条**：只属于本地。\n');
    await fs.writeFile(path.join(notes, 'diary', 'notes.md'), 'not listed because of the filename pattern\n');
    const oldNow = process.env.ASUN_DESK_NOW;
    const oldDiary = process.env.ASUN_DESK_DIARY;
    try {
      process.env.ASUN_DESK_NOW = path.join(notes, 'now.md');
      process.env.ASUN_DESK_DIARY = path.join(notes, 'diary');
      const p = resolvePaths();
      assert.equal(p.nowFile, process.env.ASUN_DESK_NOW);
      const snap = await snapshot();
      assert.equal(snap.duty, '自己');
      assert.deepEqual(snap.items.map(x => x.heading), ['04:05 一条']);
      assert.deepEqual(snap.diaries, []);
    } finally {
      if (oldNow === undefined) delete process.env.ASUN_DESK_NOW; else process.env.ASUN_DESK_NOW = oldNow;
      if (oldDiary === undefined) delete process.env.ASUN_DESK_DIARY; else process.env.ASUN_DESK_DIARY = oldDiary;
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('apply registers one exact anonymous read-only route and returns JSON no-store', async () => {
  let registered = null;
  let effects = 0;
  const ctx = {
    effect(fn) { effects++; return fn(); },
    webServer: { register(config) { registered = config; return () => {}; } },
  };
  apply(ctx);
  assert.equal(effects, 1);
  assert.equal(registered.kind, 'exact');
  assert.equal(registered.path, ROUTE);
  assert.equal(registered.auth, 'anonymous');
  assert.equal(registered.method, undefined, 'register uses GET/HEAD by default in the host');
  const response = await registered.resource();
  assert.match(response.headers.get('content-type'), /^application\/json/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.equal(body.duty, '小满');
  assert.equal(body.items.length, 3);
});

test('client FALLBACK is the sanitized example, not real notes', async () => {
  const source = await fs.readFile(path.join(root, 'client.js'), 'utf8');
  const m = source.match(/const FALLBACK = (\{[^\n]+\});/);
  assert.ok(m, 'FALLBACK literal should be one JSON line');
  const fallback = JSON.parse(m[1]);
  const snap = await snapshot();
  assert.deepEqual(fallback.items, snap.items);
  assert.deepEqual(fallback.diaries, snap.diaries);
  assert.equal(fallback.duty, '小满');
  assert.equal(fallback.todayLabel, '12-24 周四');
  assert.equal(fallback.nowUpdated, '2026-12-24 10:05');
  assert.match(source, /'小书桌 · 活页版'/);
});
