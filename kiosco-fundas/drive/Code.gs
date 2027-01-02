/**
 * Team Electronic · Kiosco de fundas
 * 1) Pedidos → Google Drive, RETENIDOS hasta que el operador los autorice:
 *    - p_open: recibe la ficha (modelo y capas de cada funda), crea el código TF-DDMM-XXXX (nunca uno ya usado en
 *      Pendientes, Para imprimir, Clientes o formato viejo) y un ticket temporal (45 min). Sin ticket no se guarda nada.
 *    - p_put: acepta SOLO los archivos de la lista exacta de la ficha y los guarda en "Pedidos fundas/Pendientes/<código>/".
 *      Los datos del cliente (<código>-cliente.txt) van aparte, a "Pedidos fundas/Clientes/", y nunca viajan a la máquina.
 *      Reenviar un archivo lo reemplaza (no duplica ni suma al límite).
 *    - p_done: exige la lista exacta (ni parcial ni repetida), verifica que esté todo y escribe "completo.txt".
 *      Es idempotente: si la respuesta se pierde, repetirlo devuelve ok. Después del cierre no se acepta ningún cambio.
 *      Carpeta sin completo.txt = pedido a medias. Completar o reintentar NUNCA autoriza.
 *    AUTORIZAR = el operador mueve a mano la carpeta del pedido de Pendientes a "Pedidos fundas/Para imprimir/".
 *    En la PC de la máquina, Drive para escritorio sincroniza SOLO "Para imprimir". Este script nunca escribe ahí.
 *    Nota: la URL /exec es pública (la usa una página pública), así que el ticket limita abusos pero no es secreto;
 *    la barrera real es que nada llega a la máquina sin el movimiento manual del operador.
 * 2) Buzón efímero celu → pantalla del local (op "k_*"): el celu del cliente sube sus fotos YA CIFRADAS
 *    (AES-256-GCM, la clave viaja solo en el QR, nunca llega acá) y la pantalla las baja. Todo vive en
 *    CacheService (memoria temporal, nunca Drive), caduca a los 10 minutos y se borra al bajarse o al cancelar.
 *    No se registra contenido en logs.
 *
 * Instalación: script.google.com > pegar este archivo > Implementar > Gestionar implementaciones >
 * editar la implementación existente > Versión: Nueva versión > Implementar (la URL /exec no cambia).
 */
const CARPETA = 'Pedidos fundas';
const PENDIENTES = 'Pendientes';
const CLIENTES = 'Clientes';
const AUTORIZADOS = 'Para imprimir'; // solo lo crea; nunca escribe adentro
const CODIGO = /^TF-[0-9]{4}-[A-Z0-9]{4}$/;
const PERMITIDOS = /^TF-[0-9]{4}-[A-Z0-9]{4}(-funda[0-9]{1,2})?-(vista\.jpg|impresion-[a-z0-9-]+\.png|capa-blanco\.png|capa-barniz\.png)$|^TF-[0-9]{4}-[A-Z0-9]{4}-(pedido|cliente)\.txt$/;
const MAX_BYTES = 25 * 1024 * 1024;
const P_TTL = 45 * 60;        // segundos de vida del ticket de un pedido
const P_MAX_FUNDAS = 9;       // fundas por pedido
const P_MAX_HORA = 40;        // pedidos nuevos por hora (freno a abusos)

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
    if (b && typeof b.op === 'string' && b.op.indexOf('p_') === 0) return res(pedido(b));
    return res({ ok: false, error: 'version' }); // subida vieja sin ticket: ya no se acepta
  } catch (err) { return res({ ok: false, error: 'error' }); }
}
function doGet() { return res({ ok: true, servicio: 'kiosco-fundas', buzon: 1, pedidos: 2 }); }
function sub(padre, nombre) { const it = padre.getFoldersByName(nombre); return it.hasNext() ? it.next() : padre.createFolder(nombre); }
function res(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function raiz() { return sub(DriveApp.getRootFolder(), CARPETA); }

/* ---------- Pedidos retenidos ---------- */
function azar(n) { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let t = ''; const r = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); for (let i = 0; i < n; i++) t += a[parseInt(r.substr(i * 2, 2), 16) % a.length]; return t; }
function pGet(c, code) { const v = c.get('p:' + code); return v ? JSON.parse(v) : null; }
function pSet(c, code, m) { c.put('p:' + code, JSON.stringify(m), Math.max(5, Math.min(P_TTL, Math.ceil((m.exp - Date.now()) / 1000)))); }
function hay(dir, nombre) { return dir.getFilesByName(nombre).hasNext(); }
function carpeta(padre, nombre) { const it = padre.getFoldersByName(nombre); return it.hasNext() ? it.next() : null; }
const esCliente = n => /-cliente\.txt$/.test(n);

// Lista EXACTA de archivos según la ficha declarada al abrir el pedido (no se acepta ningún otro).
function esperados(code, fundas) {
  const l = [code + '-pedido.txt', code + '-cliente.txt'];
  fundas.forEach((f, i) => {
    const pre = fundas.length > 1 ? code + '-funda' + (i + 1) : code;
    l.push(pre + '-vista.jpg', pre + '-impresion-' + f.m + '.png');
    if (f.b) l.push(pre + '-capa-blanco.png');
    if (f.z) l.push(pre + '-capa-barniz.png');
  });
  return l;
}
function fichaOk(f) { return Array.isArray(f) && f.length >= 1 && f.length <= P_MAX_FUNDAS && f.every(x => x && /^[a-z0-9-]{2,60}$/.test(String(x.m)) && typeof x.b === 'boolean' && typeof x.z === 'boolean'); }
// Un código ya usado en cualquier lado (pendiente, autorizado, formato viejo o ficha de cliente) no se vuelve a dar.
function codigoUsado(c, r, code) {
  if (pGet(c, code)) return true;
  if (carpeta(r, code)) return true; // formato viejo
  const pend = carpeta(r, PENDIENTES), aut = carpeta(r, AUTORIZADOS), cli = carpeta(r, CLIENTES);
  return !!((pend && carpeta(pend, code)) || (aut && carpeta(aut, code)) || (cli && hay(cli, code + '-cliente.txt')));
}

function pedido(b) {
  const c = CacheService.getScriptCache();
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try { // todo pasa bajo el mismo lock: apertura, archivos y cierre
    const r = raiz();
    if (b.op === 'p_open') {
      if (!fichaOk(b.fundas)) return { ok: false, error: 'ficha' };
      const hora = 'p:h:' + Utilities.formatDate(new Date(), 'GMT', 'yyyyMMddHH'), usados = +(c.get(hora) || 0);
      if (usados >= P_MAX_HORA) return { ok: false, error: 'limite' };
      sub(r, PENDIENTES); sub(r, CLIENTES); sub(r, AUTORIZADOS);
      const dia = Utilities.formatDate(new Date(), 'America/Argentina/Cordoba', 'ddMM');
      let code = '';
      for (let i = 0; i < 12 && !code; i++) { const k = 'TF-' + dia + '-' + azar(4); if (!codigoUsado(c, r, k)) code = k; }
      if (!code) return { ok: false, error: 'error' };
      const t = azar(32), fundas = b.fundas.map(x => ({ m: String(x.m), b: x.b, z: x.z }));
      pSet(c, code, { t: hash(t), exp: Date.now() + P_TTL * 1000, esp: esperados(code, fundas), got: [], cerrado: false });
      c.put(hora, String(usados + 1), 3700);
      return { ok: true, code: code, t: t };
    }
    const code = String(b.code || '');
    if (!CODIGO.test(code)) return { ok: false, error: 'nombre' };
    const m = pGet(c, code);
    if (!m || Date.now() > m.exp || !b.t || hash(b.t) !== m.t) return { ok: false, error: 'ticket' };
    const aut = carpeta(r, AUTORIZADOS);
    if (aut && carpeta(aut, code)) return { ok: false, error: 'autorizado' }; // el operador ya lo movió: nada lo modifica
    const pend = sub(r, PENDIENTES), dirExiste = carpeta(pend, code);
    const cerrado = m.cerrado || !!(dirExiste && hay(dirExiste, 'completo.txt'));

    if (b.op === 'p_put') {
      if (cerrado) return { ok: false, error: 'cerrado' };
      const name = String(b.name || '');
      if (m.esp.indexOf(name) < 0) return { ok: false, error: 'nombre' };
      const bytes = Utilities.base64Decode(String(b.data || ''));
      if (!bytes.length || bytes.length > MAX_BYTES) return { ok: false, error: 'tamaño' };
      if (/-pedido\.txt$/.test(name)) { // ficha técnica mínima: código y modelo de cada funda
        const txt = Utilities.newBlob(bytes).getDataAsString();
        if (txt.indexOf(code) < 0 || m.esp.filter(n => /-impresion-/.test(n)).some(n => txt.indexOf(n.replace(/^.*-impresion-|\.png$/g, '')) < 0)) return { ok: false, error: 'ficha' };
      }
      const dir = esCliente(name) ? sub(r, CLIENTES) : (dirExiste || pend.createFolder(code));
      const viejos = dir.getFilesByName(name); while (viejos.hasNext()) viejos.next().setTrashed(true); // reintento: reemplaza, no duplica
      dir.createFile(Utilities.newBlob(bytes, b.mime || 'application/octet-stream', name));
      if (m.got.indexOf(name) < 0) m.got.push(name); // reintentar el mismo archivo no suma
      pSet(c, code, m);
      return { ok: true };
    }
    if (b.op === 'p_done') {
      const lista = Array.isArray(b.names) ? b.names.map(String) : [];
      const exacta = lista.length === m.esp.length && new Set(lista).size === lista.length && m.esp.every(n => lista.indexOf(n) >= 0);
      if (!exacta) return { ok: false, error: 'lista' };
      if (cerrado) return { ok: true, ya: true }; // cierre idempotente: la respuesta anterior se pudo perder
      const cli = sub(r, CLIENTES), dir = dirExiste;
      const faltan = m.esp.filter(n => !(esCliente(n) ? hay(cli, n) : (dir && hay(dir, n))));
      if (faltan.length) return { ok: false, error: 'faltan', faltan: faltan };
      dir.createFile('completo.txt', 'Pedido ' + code + ' completo (' + Utilities.formatDate(new Date(), 'America/Argentina/Cordoba', 'dd/MM/yyyy HH:mm') + ').\n' +
        m.esp.filter(n => !esCliente(n)).join('\n') + '\n\nCompletar el pedido NO lo autoriza. Para autorizar: el operador revisa el TF completo y mueve esta carpeta a "' + CARPETA + '/' + AUTORIZADOS + '".\n', MimeType.PLAIN_TEXT);
      m.cerrado = true; pSet(c, code, m); // el ticket queda vivo solo para responder el cierre de nuevo; no admite cambios
      return { ok: true };
    }
    return { ok: false, error: 'op' };
  } finally { lock.releaseLock(); }
}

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
