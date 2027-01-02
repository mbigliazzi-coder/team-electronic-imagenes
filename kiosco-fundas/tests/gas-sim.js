// Ejecuta el drive/Code.gs real en Node, con Drive/Cache/Lock/Utilities simulados. Sin red ni servicios reales.
// Uso: const G = require('./gas-sim')(); G.call({op:'p_open', ...}) → objeto respuesta.
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), path = require('path');
module.exports = function (gs = path.join(__dirname, '..', 'drive', 'Code.gs')) {
  const st = { cache: new Map(), files: [], dirs: new Set(['']), offset: 0, calls: [], fail: null, dropReply: null, uuids: [] };
  const now = () => Date.now() + st.offset;
  const live = k => { const e = st.cache.get(k); if (!e) return null; if (now() > e.exp) { st.cache.delete(k); return null; } return e.v; };
  const put = (k, v, ttl) => { if (String(v).length > 100 * 1024) throw new Error('valor grande'); st.cache.set(k, { v: String(v), exp: now() + Math.min(ttl || 600, 21600) * 1000 }); };
  const cache = { get: live, put, getAll: ks => Object.fromEntries(ks.map(k => [k, live(k)]).filter(([, v]) => v != null)), putAll: (o, t) => Object.entries(o).forEach(([k, v]) => put(k, v, t)), remove: k => st.cache.delete(k), removeAll: ks => ks.forEach(k => st.cache.delete(k)) };
  const D = function (...a) { return a.length ? new Date(...a) : new Date(now()); }; D.now = now;
  const it = arr => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
  const folder = p => ({
    getFoldersByName: n => it(st.dirs.has(p + '/' + n) ? [folder(p + '/' + n)] : []),
    createFolder: n => { st.dirs.add(p + '/' + n); return folder(p + '/' + n); },
    getFilesByName: n => it(st.files.filter(f => f.dir === p && f.name === n && !f.trashed).map(f => ({ setTrashed: () => { f.trashed = true; } }))),
    createFile: (a, content) => { const f = typeof a === 'string' ? { name: a, data: Buffer.from(content) } : { name: a.name, data: Buffer.from(a.bytes) }; st.files.push({ dir: p, name: f.name, data: f.data, trashed: false }); },
  });
  const blob = (bytes, mime, name) => ({ name, bytes, getDataAsString: () => Buffer.from(bytes).toString('utf8') });
  const ctx = {
    Date: D, JSON, Math, String, Object, Array, Set, parseInt, Buffer: undefined, console: { log() { } },
    CacheService: { getScriptCache: () => cache },
    LockService: { getScriptLock: () => ({ waitLock() { }, releaseLock() { } }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()].map(x => x > 127 ? x - 256 : x),
      base64EncodeWebSafe: b => Buffer.from(b.map(x => x & 255)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      base64Decode: s => [...Buffer.from(s, 'base64')], newBlob: blob, getUuid: () => st.uuids.length ? st.uuids.shift() : crypto.randomUUID(),
      formatDate: (d, tz, f) => f === 'ddMM' ? String(d.getDate()).padStart(2, '0') + String(d.getMonth() + 1).padStart(2, '0') : f === 'yyyyMMddHH' ? d.toISOString().slice(0, 13) : d.toISOString(),
    },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
    MimeType: { PLAIN_TEXT: 'text/plain' },
    DriveApp: { getRootFolder: () => folder('') },
  };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(gs, 'utf8'), ctx);
  st.post = body => { let j = {}; try { j = JSON.parse(body); } catch (e) { } st.calls.push(j.op || 'viejo');
    if (st.fail && st.fail(j, st)) return '{"ok":false,"error":"error"}';
    const out = ctx.doPost({ postData: { contents: body } }).s;
    if (st.dropReply && st.dropReply(j, st)) throw new Error('respuesta perdida'); // el servidor ya procesó, el cliente no se entera
    return out; };
  st.call = o => JSON.parse(st.post(JSON.stringify(o)));
  st.get = () => JSON.parse(ctx.doGet().s);
  // Para Playwright: page.route('https://script.google.com/**', G.route)
  st.route = async route => { const r = route.request(); try { const body = r.method() === 'POST' ? st.post(r.postData() || '') : ctx.doGet().s; await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body }); } catch (e) { await route.abort('failed'); } };
  st.live = () => st.files.filter(f => !f.trashed);
  st.tree = () => st.live().map(f => f.dir + '/' + f.name);
  st.move = (from, to) => { st.dirs.delete(from); st.dirs.add(to); st.files.forEach(f => { if (f.dir === from) f.dir = to; }); }; // operador mueve carpeta
  return st;
};
