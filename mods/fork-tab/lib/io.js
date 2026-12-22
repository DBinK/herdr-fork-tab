// adapter 共用的文件/目录辅助函数。
//
// 本机：Node 的 fs（列目录、读文件）与 Herdr 的 readTextFile。
// 远程机器（`on`）：Herdr 的 readTextFile，以及直接 exec 的二进制
// （printenv、ls、head）。
// 注意：Herdr mod 运行时的 fs/promises 只提供 readFile / writeFile / readdir /
// exists / unlink / rmdir / mkdir，没有 open / stat，也没有全局 TextDecoder。

import * as fs from "fs/promises";
import { exec, home, readTextFile } from "herdr";

const slash = (p) => String(p ?? "").replace(/\\/g, "/").replace(/\/+$/, "");

// 本机或 `on`（机器名）对应的 home 目录。
export async function homeOf(on) {
  if (!on) return slash(home());
  for (const key of ["HOME", "USERPROFILE"]) {
    const r = await exec("printenv", [key], { on });
    if (r.code === 0 && r.stdout.trim()) return slash(r.stdout.trim());
  }
  return null;
}

// 读取 UTF-8 文件（本机或 `on`），返回文本或 null。
export async function readText(path, on) {
  return readTextFile(path, { on }).catch(() => null);
}

// 读取文件前 `bytes` 个字符。会话 JSONL 的元数据都在开头，避免整份加载几 MB 的对话记录。
export async function readHead(path, on, bytes = 65536) {
  let text = await readText(path, on);
  if (text === null) {
    if (on) {
      const r = await exec("head", ["-c", String(bytes), path], { on });
      return r.code === 0 ? r.stdout : null;
    }
    // readTextFile 上限 1 MiB；更大的本地文件用 fs 作为兜底。
    try { text = await fs.readFile(path, "utf8"); } catch { return null; }
  }
  return text.slice(0, bytes);
}

// 目录项：{ name, dir? }。本机用 fs.readdir，按名字倒序（会话文件名以 ISO 时间戳开头，
// 倒序即最新在前）；远程机器用 `ls -1t`（按 mtime 最新在前）。
export async function listNewest(dir, on) {
  if (on) {
    const r = await exec("ls", ["-1t", dir], { on });
    return r.code === 0 ? r.stdout.split(/\r?\n/).filter(Boolean).map((name) => ({ name })) : [];
  }
  let entries;
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return []; }
  return entries
    .map((e) => ({ name: typeof e === "string" ? e : e.name, dir: typeof e === "string" ? undefined : e.isDirectory() }))
    .sort((a, b) => (a.name < b.name ? 1 : a.name > b.name ? -1 : 0));
}
