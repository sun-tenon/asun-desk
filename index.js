/**
 * 小书桌 · 活页版 — Host half.
 *
 * Reads one local Markdown "now" file and lists a diary directory, then serves
 * a JSON snapshot to the desk panel. Read-only: no writes, no telemetry, no
 * outbound network requests.
 *
 * Data paths are deliberately configurable. The bundled examples contain only
 * fictional sample data and are used until you point the environment at yours:
 *   ASUN_DESK_NOW    path to your now.md
 *   ASUN_DESK_DIARY  path to the directory containing YYYYMMDD.md diaries
 */
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROUTE = '/__asun-desk__/snapshot.json';
export const RECENT_COUNT = 3;

export function resolvePaths(env = process.env) {
  return {
    nowFile: path.resolve(env.ASUN_DESK_NOW || path.join(HERE, 'examples', 'notes', 'now.md')),
    diaryDir: path.resolve(env.ASUN_DESK_DIARY || path.join(HERE, 'examples', 'notes', 'diary')),
  };
}

export function plain(s) {
  return s
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim();
}

/**
 * Understands a small, deliberately plain Markdown convention documented in
 * README.md. It is not a general Markdown parser.
 */
export function parseNow(raw) {
  const lines = raw.split(/\r?\n/);
  const title = lines[0] || '';
  const updated = (title.match(/(\d{4}-\d{2}-\d{2} \d{2}:\d{2})/) || [])[1] || null;
  const todayRaw = lines.find((line) => line.startsWith('- **今天**：')) || '';
  const today = plain(todayRaw.replace(/^- \*\*今天\*\*：\s*/, ''));
  const head = today.match(/^(\d{2}-\d{2} 周[一二三四五六日])[，,]\s*([^，,。]+?)值日/);
  const todayLabel = head ? head[1] : '';
  const duty = head ? head[2] : '';
  const dot = today.indexOf('。');
  const activity = dot >= 0 ? today.slice(dot + 1).trim() : '';

  const items = [];
  const toolsAt = lines.findIndex((line) => line.trim() === '## 工具 / 现状');
  const end = toolsAt >= 0 ? toolsAt : lines.length;
  let inDatedLog = false;
  for (let i = 0; i < end; i++) {
    if (/^## \d{2}-\d{2}/.test(lines[i])) {
      inDatedLog = true;
      continue;
    }
    if (!inDatedLog) continue;
    const m = lines[i].match(/^- \*\*(.+?)\*\*[：:]?\s*(.*)$/);
    if (!m) continue;
    const body = plain(m[2]);
    items.push({ heading: plain(m[1]), body: body.length > 360 ? body.slice(0, 360) + '…' : body });
  }
  return { updated, todayLabel, duty, activity, items: items.slice(-RECENT_COUNT).reverse() };
}

export async function snapshot({ nowFile, diaryDir } = {}) {
  const fallbackPaths = resolvePaths();
  const file = nowFile || fallbackPaths.nowFile;
  const dir = diaryDir || fallbackPaths.diaryDir;
  const [nowRaw, diaryFiles] = await Promise.all([readFile(file, 'utf8'), readdir(dir)]);
  const parsed = parseNow(nowRaw);
  return {
    generatedAt: new Date().toISOString(),
    nowUpdated: parsed.updated,
    todayLabel: parsed.todayLabel,
    duty: parsed.duty,
    activity: parsed.activity,
    items: parsed.items,
    diaries: diaryFiles
      .filter((name) => /^\d{8}\.md$/.test(name))
      .map((name) => name.slice(0, 8))
      .sort()
      .reverse()
      .slice(0, 4),
  };
}

export const inject = ['webServer'];

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE,
    auth: 'anonymous',
    resource: async () => {
      try {
        return new Response(JSON.stringify(await snapshot()), {
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          },
        });
      } catch (error) {
        // 500 carries a short error message only; never return file contents.
        return new Response(JSON.stringify({ error: String(error && error.message || error) }), {
          status: 500,
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          },
        });
      }
    },
  }));
}
