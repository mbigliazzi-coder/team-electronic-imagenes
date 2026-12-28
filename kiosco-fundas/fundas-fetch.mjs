// Baja el kiosco de fundas desde GitHub (por sha de commit) y verifica el SHA-1 de cada archivo.
// fundas.json: {"base": url de dist/ en un commit, "out": carpeta destino, "files": {ruta: sha1}} (o el formato viejo: lista de {url,out,sha1}).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname } from "node:path";
const cfg = JSON.parse(readFileSync("fundas.json", "utf8"));
const list = Array.isArray(cfg) ? cfg : Object.entries(cfg.files).map(([p, sha1]) => ({ url: cfg.base + p, out: cfg.out + p, sha1 }));
await Promise.all(list.map(async f => {
  const r = await fetch(f.url); if (!r.ok) throw new Error(`fundas: ${r.status} ${f.url}`);
  const buf = Buffer.from(await r.arrayBuffer());
  const h = createHash("sha1").update(buf).digest("hex");
  if (h !== f.sha1) throw new Error(`fundas: sha1 ${h} != ${f.sha1} (${f.out})`);
  mkdirSync(dirname(f.out), { recursive: true }); writeFileSync(f.out, buf);
}));
console.log("fundas ok", list.length, "archivos");
