// omp / pi 共用的 JSONL 会话扫描：每个会话是 <base>/*/*.jsonl 下的一个文件，按最新在前。文件里含一行 {"type":"session",...,"cwd":...}，顶部附近可能还有 {"type":"title","title":...}。返回按最新排序的 [{ session, title }]。
import { listNewest, readHead } from "./io.js";

export function parseSession(text) {
  let session = null;
  let title = "";
  for (const line of text.split(/\r?\n/)) {
    if (!session && line.includes('"type":"session"')) {
      try {
        const j = JSON.parse(line);
        if (j?.type === "session" && j.id) session = j;
      } catch {}
    }
    if (!title && line.includes('"type":"title"')) {
      try {
        const j = JSON.parse(line);
        if (j?.type === "title" && j.title) title = j.title;
      } catch {}
    }
    if (session && title) break;
  }
  return session ? { session, title } : null;
}

// 最新的 `<base>/*/*.jsonl` 文件路径（最多 20 个），最新在前。
async function sessionPaths(base, on) {
  const paths = [];
  for (const sub of await listNewest(base, on)) {
    if (sub.dir === false) continue;
    for (const f of await listNewest(`${base}/${sub.name}`, on)) {
      if (f.dir === true || !f.name.endsWith(".jsonl")) continue;
      paths.push({ path: `${base}/${sub.name}/${f.name}`, name: f.name });
    }
    if (paths.length >= 200) break;
  }
  // 本机按文件名（ISO 时间戳）倒序；远程 listNewest 已按 mtime 排好。
  if (!on) paths.sort((a, b) => (a.name < b.name ? 1 : a.name > b.name ? -1 : 0));
  return paths.slice(0, 20).map((p) => p.path);
}

export async function scanJsonl(base, on) {
  const out = [];
  for (const path of await sessionPaths(base, on)) {
    const text = await readHead(path, on);
    if (!text) continue;
    const rec = parseSession(text);
    if (rec) out.push(rec);
  }
  return out;
}
