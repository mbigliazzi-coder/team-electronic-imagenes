// Pruebas del Apps Script v3 (pedidos retenidos) sin red: node kiosco-fundas/tests/pedidos.test.js
const assert = require('assert'), sim = require('./gas-sim');
const B64 = s => Buffer.from(s).toString('base64');
const R = '/Pedidos fundas';
let pass = 0; const t = (n, f) => { f(); pass++; console.log('ok -', n); };
function abrir(G, fundas = [{ m: 'apple-iphone-16', b: true, z: false }]) { const j = G.call({ op: 'p_open', fundas }); assert.ok(j.ok, JSON.stringify(j)); return j; }
function esperados(code, fundas) { const l = [code + '-pedido.txt', code + '-cliente.txt']; fundas.forEach((f, i) => { const p = fundas.length > 1 ? code + '-funda' + (i + 1) : code; l.push(p + '-vista.jpg', p + '-impresion-' + f.m + '.png'); if (f.b) l.push(p + '-capa-blanco.png'); if (f.z) l.push(p + '-capa-barniz.png'); }); return l; }
function subir(G, j, name, fundas) { const data = /pedido\.txt$/.test(name) ? B64(`Pedido ${j.code}\n` + fundas.map(f => `Funda: (${f.m})`).join('\n')) : B64('x' + name); return G.call({ op: 'p_put', code: j.code, t: j.t, name, mime: 'application/octet-stream', data }); }
function completo(G, fundas) { const j = abrir(G, fundas), l = esperados(j.code, fundas); l.forEach(n => assert.ok(subir(G, j, n, fundas).ok, n)); return { j, l }; }

t('subida vieja sin ticket se rechaza', () => { const G = sim(); assert.deepStrictEqual(G.call({ code: 'TF-0101-ABCD', name: 'TF-0101-ABCD-pedido.txt', data: 'eA==' }), { ok: false, error: 'version' }); });
t('p_open exige ficha válida', () => { const G = sim(); ['x', [], [{ m: 'A B', b: true, z: false }], [{ m: 'ok', b: 1, z: false }], Array(10).fill({ m: 'ok', b: true, z: false })].forEach(f => assert.strictEqual(G.call({ op: 'p_open', fundas: f }).error, 'ficha')); });
t('pedido completo: Pendientes + Clientes aparte + completo.txt, nada en Para imprimir', () => {
  const G = sim(), F = [{ m: 'apple-iphone-16', b: true, z: true }], { j, l } = completo(G, F);
  assert.ok(G.call({ op: 'p_done', code: j.code, t: j.t, names: l }).ok);
  const tr = G.tree();
  assert.ok(tr.includes(`${R}/Pendientes/${j.code}/completo.txt`));
  assert.ok(tr.includes(`${R}/Clientes/${j.code}-cliente.txt`));
  assert.ok(!tr.some(p => p.startsWith(`${R}/Pendientes/`) && /cliente\.txt$/.test(p)));
  assert.ok(!tr.some(p => p.includes('/Para imprimir/')));
  const c = G.live().find(f => f.name === 'completo.txt').data.toString(); assert.ok(/NO lo autoriza/.test(c) && !/cliente/.test(c));
});
t('1) cierre idempotente si se pierde la respuesta; sin cambios después del cierre', () => {
  const G = sim(), F = [{ m: 'apple-iphone-16', b: true, z: false }], { j, l } = completo(G, F);
  G.dropReply = o => o.op === 'p_done'; assert.throws(() => G.call({ op: 'p_done', code: j.code, t: j.t, names: l })); G.dropReply = null;
  const r = G.call({ op: 'p_done', code: j.code, t: j.t, names: l }); assert.ok(r.ok && r.ya, JSON.stringify(r));
  assert.strictEqual(G.live().filter(f => f.name === 'completo.txt').length, 1);
  assert.strictEqual(subir(G, j, l[2], F).error, 'cerrado');
  G.cache.clear(); // aunque se pierda el caché, completo.txt en Drive sigue cerrando el pedido
  assert.strictEqual(subir(G, j, l[2], F).error, 'ticket');
});
t('3) p_done exige lista exacta: ni parcial, ni repetida, ni con extras', () => {
  const G = sim(), F = [{ m: 'apple-iphone-16', b: true, z: false }], { j, l } = completo(G, F);
  [l.slice(1), l.concat([l[0]]), l.slice(0, -1).concat([l[0]]), l.concat([j.code + '-capa-barniz.png'])].forEach(x => assert.strictEqual(G.call({ op: 'p_done', code: j.code, t: j.t, names: x }).error, 'lista'));
  assert.ok(!G.tree().some(p => p.endsWith('completo.txt')));
});
t('3) solo se aceptan los archivos de la ficha (capas declaradas y vista/impresión por funda)', () => {
  const G = sim(), F = [{ m: 'apple-iphone-16', b: false, z: false }, { m: 'samsung-galaxy-a15', b: true, z: true }], j = abrir(G, F);
  assert.strictEqual(subir(G, j, j.code + '-funda1-capa-blanco.png', F).error, 'nombre'); // no declarada
  assert.strictEqual(subir(G, j, j.code + '-funda3-vista.jpg', F).error, 'nombre');
  assert.strictEqual(subir(G, j, j.code + '-funda1-impresion-otro-modelo.png', F).error, 'nombre');
  assert.ok(subir(G, j, j.code + '-funda2-capa-barniz.png', F).ok);
  const l = esperados(j.code, F); assert.strictEqual(l.length, 2 + 2 + 4);
  l.forEach(n => subir(G, j, n, F)); assert.ok(G.call({ op: 'p_done', code: j.code, t: j.t, names: l }).ok);
});
t('3) ficha técnica mínima: pedido.txt con código y modelos', () => {
  const G = sim(), F = [{ m: 'apple-iphone-16', b: true, z: false }], j = abrir(G, F);
  assert.strictEqual(G.call({ op: 'p_put', code: j.code, t: j.t, name: j.code + '-pedido.txt', data: B64('sin datos') }).error, 'ficha');
  assert.strictEqual(G.call({ op: 'p_put', code: j.code, t: j.t, name: j.code + '-pedido.txt', data: B64(j.code + ' otro-modelo') }).error, 'ficha');
  assert.strictEqual(G.call({ op: 'p_put', code: j.code, t: j.t, name: j.code + '-vista.jpg', data: '' }).error, 'tamaño');
});
t('3) faltan archivos: p_done lo informa y no cierra', () => {
  const G = sim(), F = [{ m: 'apple-iphone-16', b: true, z: false }], j = abrir(G, F), l = esperados(j.code, F);
  l.slice(0, -1).forEach(n => subir(G, j, n, F)); const r = G.call({ op: 'p_done', code: j.code, t: j.t, names: l });
  assert.deepStrictEqual([r.error, r.faltan], ['faltan', [l[l.length - 1]]]);
});
t('3) reenviar el mismo archivo reemplaza, no duplica ni suma', () => {
  const G = sim(), F = [{ m: 'apple-iphone-16', b: true, z: false }], j = abrir(G, F), l = esperados(j.code, F);
  for (let i = 0; i < 30; i++) assert.ok(subir(G, j, l[2], F).ok);
  l.forEach(n => assert.ok(subir(G, j, n, F).ok, n));
  assert.strictEqual(G.live().filter(f => f.name === l[2]).length, 1);
  assert.ok(G.call({ op: 'p_done', code: j.code, t: j.t, names: l }).ok);
});
t('4) carpeta movida a Para imprimir: no se modifica', () => {
  const G = sim(), F = [{ m: 'apple-iphone-16', b: true, z: false }], j = abrir(G, F), l = esperados(j.code, F);
  l.forEach(n => subir(G, j, n, F)); G.move(`${R}/Pendientes/${j.code}`, `${R}/Para imprimir/${j.code}`);
  assert.strictEqual(subir(G, j, l[2], F).error, 'autorizado');
  assert.strictEqual(G.call({ op: 'p_done', code: j.code, t: j.t, names: l }).error, 'autorizado');
  assert.ok(!G.tree().some(p => p.includes(`Pendientes/${j.code}`)));
});
t('4) nunca se vuelve a dar un código ya usado (Para imprimir, ficha de cliente, formato viejo, pendiente)', () => {
  const U = ['11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444', '55555555-5555-5555-5555-555555555555'];
  const codeDe = u => { const G = sim(); G.uuids = [u, u]; return abrir(G).code; };
  const X = codeDe(U[0]);
  const casos = {
    'Para imprimir': G => G.dirs.add(`${R}/Para imprimir/${X}`),
    'ficha de cliente': G => { G.dirs.add(`${R}/Clientes`); G.files.push({ dir: `${R}/Clientes`, name: X + '-cliente.txt', data: Buffer.from('x'), trashed: false }); },
    'formato viejo': G => G.dirs.add(`${R}/${X}`),
    'pendiente': G => G.dirs.add(`${R}/Pendientes/${X}`),
  };
  for (const [n, prep] of Object.entries(casos)) {
    const G = sim(); G.dirs.add(R); prep(G); G.uuids = [U[0], U[0], U[1], U[1]];
    const j = abrir(G); assert.notStrictEqual(j.code, X, n); assert.strictEqual(j.code, codeDe(U[1]), n);
  }
});
t('ticket falso o vencido se rechaza', () => {
  const G = sim(), F = [{ m: 'apple-iphone-16', b: true, z: false }], j = abrir(G, F);
  assert.strictEqual(G.call({ op: 'p_put', code: j.code, t: 'Y'.repeat(32), name: j.code + '-vista.jpg', data: 'eA==' }).error, 'ticket');
  G.offset = 46 * 60 * 1000; assert.strictEqual(subir(G, j, j.code + '-vista.jpg', F).error, 'ticket');
});
t('límite de pedidos nuevos por hora', () => { const G = sim(); let e; for (let i = 0; i < 41; i++) e = G.call({ op: 'p_open', fundas: [{ m: 'x1', b: false, z: false }] }); assert.strictEqual(e.error, 'limite'); });
t('el buzón de fotos (k_*) sigue respondiendo', () => { const G = sim(); assert.strictEqual(G.call({ op: 'k_poll', s: 'a'.repeat(22) }).ok, false); assert.strictEqual(G.get().pedidos, 2); });
console.log(`\n${pass} pruebas ok`);
