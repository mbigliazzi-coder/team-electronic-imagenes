// Baja las páginas del kiosco de fundas desde GitHub (por sha de commit) y verifica su SHA-1.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname } from "node:path";
const list = JSON.parse(readFileSync("fundas.json", "utf8"));
for (const f of list) {
  const r = await fetch(f.url); if (!r.ok) throw new Error(`fundas: ${r.status} ${f.url}`);
  const buf = Buffer.from(await r.arrayBuffer());
  const h = createHash("sha1").update(buf).digest("hex");
  if (h !== f.sha1) throw new Error(`fundas: sha1 ${h} != ${f.sha1} (${f.out})`);
  mkdirSync(dirname(f.out), { recursive: true }); writeFileSync(f.out, buf); console.log("fundas ok", f.out, buf.length);
}
