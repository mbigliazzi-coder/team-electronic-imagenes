/**
 * Team Electronic · Kiosco de fundas
 * 1) Pedidos → Google Drive: recibe los archivos originales de cada pedido APROBADO y los guarda en
 *    "Pedidos fundas/<código>/". En la PC de la máquina, Drive para escritorio sincroniza esa carpeta.
 * 2) Buzón efímero celu → pantalla del local (op "k_*"): el celu del cliente sube sus fotos YA CIFRADAS
 *    (AES-256-GCM, la clave viaja solo en el QR, nunca llega acá) y la pantalla las baja. Todo vive en
 *    CacheService (memoria temporal, nunca Drive), caduca a los 10 minutos y se borra al bajarse o al cancelar.
 *    No se registra contenido en logs.
 *
 * Instalación: script.google.com > pegar este archivo > Implementar > Gestionar implementaciones >
 * editar la implementación existente > Versión: Nueva versión > Implementar (la URL /exec no cambia).
 */
const CARPETA = 'Pedidos fundas';
const PERMITIDOS = /^TF-[0-9]{4}-[A-Z0-9]{4}(-funda[0-9]{1,2})?-(vista\.jpg|impresion-[a-z0-9-]+\.png|capa-blanco\.png|capa-barniz\.png|pedido\.txt)$/;
const MAX_BYTES = 25 * 1024 * 1024;

// Buzón efímero
const K_TTL = 600;               // segundos de vida de una sesión
const K_MAX_FOTOS = 12;          // fotos por sesión
const K_MAX_FOTO = 6 * 1024 * 1024; // caracteres base64 por foto cifrada (~4,5 MB)
const K_CHUNK = 90000;           // CacheService admite hasta 100 KB por clave
const K_ID = /^[A-Za-z0-9_-]{22,43}$/;

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b && typeof b.op === 'string' && b.op.indexOf('k_') === 0) return res(buzon(b));
    if (!/^TF-[0-9]{4}-[A-Z0-9]{4}$/.test(b.code) || !PERMITIDOS.test(b.name) || b.name.indexOf(b.code) !== 0) return res({ ok: false, error: 'nombre' });
    const bytes = Utilities.base64Decode(b.data);
    if (bytes.length > MAX_BYTES) return res({ ok: false, error: 'tamaño' });
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    let dir;
    try { dir = sub(sub(DriveApp.getRootFolder(), CARPETA), b.code); } finally { lock.releaseLock(); }
    const viejos = dir.getFilesByName(b.name); while (viejos.hasNext()) viejos.next().setTrashed(true);
    dir.createFile(Utilities.newBlob(bytes, b.mime || 'application/octet-stream', b.name));
    return res({ ok: true });
  } catch (err) { return res({ ok: false, error: 'error' }); }
}
function doGet() { return res({ ok: true, servicio: 'kiosco-fundas', buzon: 1 }); }
function sub(padre, nombre) { const it = padre.getFoldersByName(nombre); return it.hasNext() ? it.next() : padre.createFolder(nombre); }
function res(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- Buzón efímero cifrado ---------- */
function hash(t) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t))); }
function kGet(c, s) { const v = c.get('k:' + s); return v ? JSON.parse(v) : null; }
function kSet(c, s, m) { c.put('k:' + s, JSON.stringify(m), Math.max(5, Math.min(K_TTL, Math.ceil((m.exp - Date.now()) / 1000)))); }
function kChunks(s, i, n) { const k = []; for (let j = 0; j < n; j++) k.push('k:' + s + ':' + i + ':' + j); return k; }
function kWipe(c, s, m) { let keys = ['k:' + s]; if (m) (m.fotos || []).forEach(f => { keys = keys.concat(kChunks(s, f.i, f.n)); }); c.removeAll(keys); }

function buzon(b) {
  const s = b.s; if (!K_ID.test(String(s || ''))) return { ok: false, error: 'sesion' };
  const c = CacheService.getScriptCache();
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    let m = kGet(c, s);
    if (m && Date.now() > m.exp) { kWipe(c, s, m); m = null; }
    const esKiosco = m && b.kt && hash(b.kt) === m.kt, esCelu = m && b.pt && m.pt && hash(b.pt) === m.pt;
    switch (b.op) {
      case 'k_open': // la pantalla crea la sesión
        if (m || !K_ID.test(String(b.kt || ''))) return { ok: false, error: 'sesion' };
        kSet(c, s, { kt: hash(b.kt), pt: null, st: 'open', exp: Date.now() + K_TTL * 1000, fotos: [], fin: false, vistas: [] });
        return { ok: true, ttl: K_TTL };
      case 'k_claim': // el celu reclama la sesión: un solo uso
        if (!m) return { ok: false, error: 'vencida' };
        if (m.st !== 'open') return { ok: false, error: 'usada' };
        if (!K_ID.test(String(b.pt || ''))) return { ok: false, error: 'sesion' };
        m.pt = hash(b.pt); m.st = 'claimed'; kSet(c, s, m);
        return { ok: true, exp: m.exp };
      case 'k_put': { // el celu sube una foto cifrada
        if (!esCelu) return { ok: false, error: m ? 'permiso' : 'vencida' };
        if (m.fin || m.st === 'closed') return { ok: false, error: 'cerrada' };
        const d = String(b.d || ''), iv = String(b.iv || '');
        if (!d || d.length > K_MAX_FOTO || !/^[A-Za-z0-9_-]{16}$/.test(iv)) return { ok: false, error: 'foto' };
        if (m.fotos.length >= K_MAX_FOTOS) return { ok: false, error: 'limite' };
        const i = m.fotos.length ? m.fotos[m.fotos.length - 1].i + 1 : 0, n = Math.ceil(d.length / K_CHUNK), put = {};
        for (let j = 0; j < n; j++) put['k:' + s + ':' + i + ':' + j] = d.slice(j * K_CHUNK, (j + 1) * K_CHUNK);
        const ttl = Math.max(5, Math.ceil((m.exp - Date.now()) / 1000));
        c.putAll(put, ttl);
        m.fotos.push({ i: i, n: n, iv: iv, len: d.length }); kSet(c, s, m);
        return { ok: true, i: i };
      }
      case 'k_done': // el celu terminó de elegir
        if (!esCelu) return { ok: false, error: m ? 'permiso' : 'vencida' };
        m.fin = true; kSet(c, s, m); return { ok: true };
      case 'k_stat': // el celu consulta qué fotos ya llegaron a la pantalla
        if (!m) return { ok: false, error: 'vencida' };
        if (!esCelu) return { ok: false, error: 'permiso' };
        return { ok: true, vistas: m.vistas, cerrada: m.st === 'closed' };
      case 'k_poll': // la pantalla consulta el estado
        if (!m) return { ok: false, error: 'vencida' };
        if (!esKiosco) return { ok: false, error: 'permiso' };
        return { ok: true, st: m.st, fin: m.fin, fotos: m.fotos.map(f => ({ i: f.i, iv: f.iv, len: f.len })), vistas: m.vistas, exp: m.exp };
      case 'k_get': { // la pantalla baja una foto y se borra del buzón
        if (!esKiosco) return { ok: false, error: m ? 'permiso' : 'vencida' };
        const f = m.fotos.filter(x => x.i === b.i)[0]; if (!f) return { ok: false, error: 'foto' };
        const keys = kChunks(s, f.i, f.n), got = c.getAll(keys);
        const partes = keys.map(k => got[k]); if (partes.some(p => p == null)) return { ok: false, error: 'perdida' };
        c.removeAll(keys); if (m.vistas.indexOf(f.i) < 0) m.vistas.push(f.i); kSet(c, s, m);
        return { ok: true, d: partes.join(''), iv: f.iv };
      }
      case 'k_del': // terminar o cancelar: borra todo
        if (!m) return { ok: true };
        if (!esKiosco && !esCelu) return { ok: false, error: 'permiso' };
        // borra todas las fotos; deja solo el estado "cerrada" un minuto para que el otro lado se entere
        kWipe(c, s, m); m.fotos = []; m.st = 'closed'; m.fin = true; m.exp = Math.min(m.exp, Date.now() + 60000); kSet(c, s, m);
        return { ok: true };
    }
    return { ok: false, error: 'op' };
  } finally { lock.releaseLock(); }
}
