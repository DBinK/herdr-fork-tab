// adapter 共用的文本辅助函数。

// 把字符串转义成 SQL 单引号字面量。
export const sql = (s) => `'${String(s).replace(/'/g, "''")}'`;

export const normPath = (p) =>
  String(p ?? "").replace(/\\/g, "/").toLowerCase().replace(/\/+$/, "");
export const normTitle = (s) =>
  String(s ?? "").replace(/^[^A-Za-z0-9]+/, "").trim().toLowerCase();
