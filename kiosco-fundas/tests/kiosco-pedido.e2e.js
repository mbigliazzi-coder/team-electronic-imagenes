// Prueba de punta a punta del envío de pedidos con el Apps Script v3 SIMULADO (sin red real, sin Drive real).
// Requiere: python3 build.py --produccion (usa dist/index.html) y Playwright. Uso: node kiosco-fundas/tests/kiosco-pedido.e2e.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), sim = require('./gas-sim');
const DIST = path.join(__dirname, '..', 'dist'), R = '/Pedidos fundas';
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/fundas\/?/, '/'); if (p === '/') p = '/index.html'; const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': { '.html': 'text/html', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let pass = 0; const ok = (n, c, info = '') => { assert.ok(c, n + ' ' + info); pass++; console.log('ok -', n, info); };

async function armar(b, G, kiosk) {
  const k = await b.newContext({ viewport: { width: 1080, height: 1920 } });
  await k.route('https://script.google.com/**', G ? G.route : r => r.abort('failed'));
  await k.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort('failed'));
  const p = await k.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(`http://localhost:${srv.address().port}/fundas/${kiosk ? '?modo=kiosco' : ''}`, { waitUntil: 'load' });
  await p.click('[data-tab-g="nombre"]'); await p.click('[data-cf-go]'); await p.click('[data-m="apple-iphone-16"]'); await p.waitForTimeout(1200);
  await p.locator('.toQuote:visible').first().click(); await p.waitForTimeout(400);
  await p.fill('#fName', 'Cliente Prueba'); await p.fill('#fPhone', '3462000000').catch(() => { }); await p.check('#ok1'); await p.check('#ok2');
  return p;
}
const enviar = async p => { await p.click('#send'); await p.waitForFunction(() => !document.querySelector('#send').disabled, null, { timeout: 60000 }); await p.waitForTimeout(300); };
const hecho = p => p.isVisible('#done');
const completos = G => G.tree().filter(x => x.endsWith('completo.txt'));

(async () => {
  await new Promise(r => srv.listen(0, r)); const b = await chromium.launch();
  try {
    { // A) web: todo bien
      const G = sim(), p = await armar(b, G); await enviar(p);
      const code = await p.locator('#doneCode').innerText();
      ok('A pedido terminado', await hecho(p), code);
      ok('A una sola apertura y cierre', G.calls.filter(c => c === 'p_open').length === 1 && G.calls.filter(c => c === 'p_done').length === 1, G.calls.join(','));
      ok('A completo.txt en Pendientes', completos(G).length === 1 && completos(G)[0] === `${R}/Pendientes/${code}/completo.txt`);
      const ped = G.live().find(f => f.name === `${code}-pedido.txt`).data.toString();
      ok('A pedido.txt sin nombre ni teléfono', !/Cliente Prueba|3462000000/.test(ped));
      ok('A cliente.txt aparte, en Clientes', G.live().some(f => f.dir === `${R}/Clientes` && f.name === `${code}-cliente.txt`));
      ok('A nada en Para imprimir', !G.tree().some(x => x.includes('/Para imprimir/')));
      ok('A sin errores de página', !p.errs.length, p.errs.join('|'));
      await p.context().close();
    }
    { // B) kiosco: falla un archivo (los 2 intentos), reintento con el mismo código, sin duplicados
      const G = sim(); let n = 0; G.fail = o => o.op === 'p_put' && (++n === 3 || n === 4);
      const p = await armar(b, G, true); await enviar(p);
      ok('B primer envío no termina y ofrece reintentar', !(await hecho(p)) && (await p.locator('#send').innerText()) === 'Reintentar envío');
      await enviar(p); const code = await p.locator('#doneCode').innerText();
      ok('B reintento termina con el mismo pedido', await hecho(p) && G.calls.filter(c => c === 'p_open').length === 1, code);
      ok('B sin duplicados', G.tree().length === new Set(G.tree()).size && completos(G).length === 1);
      ok('B una sola carpeta', [...G.dirs].filter(d => d.startsWith(`${R}/Pendientes/`)).length === 1);
      await p.context().close();
    }
    { // C) se pierde la respuesta del cierre: se repite y el cierre es idempotente
      const G = sim(); let d = 0; G.dropReply = o => o.op === 'p_done' && ++d === 1;
      const p = await armar(b, G); await enviar(p);
      ok('C termina igual', await hecho(p), G.calls.filter(c => c === 'p_done').length + ' cierres');
      ok('C un solo completo.txt', completos(G).length === 1);
      await p.context().close();
    }
    { // D) sin servidor v3 (responde "version" o no hay red): no inventa código ni usa la carga vieja
      for (const [n, G] of [['servidor viejo', (() => { const g = sim(); g.fail = o => o.op === 'p_open'; return g; })()], ['sin red', null]]) {
        const p = await armar(b, G, true); await enviar(p);
        ok(`D ${n}: no se muestra pedido ni código`, !(await hecho(p)) && !(await p.locator('#doneCode').innerText().catch(() => '')));
        ok(`D ${n}: no sube nada`, !G || (G.calls.every(c => c === 'p_open') && !G.files.length), G ? G.calls.join(',') : '');
        ok(`D ${n}: ofrece reintentar`, (await p.locator('#send').innerText()) === 'Reintentar envío');
        await p.context().close();
      }
    }
    { // E) reiniciar el kiosco borra el ticket: el pedido siguiente tiene otro código
      const G = sim(); let n = 0; G.fail = o => o.op === 'p_put' && ++n <= 2;
      const p = await armar(b, G, true); await enviar(p);
      const opens1 = G.calls.filter(c => c === 'p_open').length;
      await p.click('#kReset'); await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.click('#kYes')]); await p.waitForTimeout(800);
      await p.click('[data-tab-g="nombre"]'); await p.click('[data-cf-go]'); await p.click('[data-m="apple-iphone-16"]'); await p.waitForTimeout(1200);
      await p.locator('.toQuote:visible').first().click(); await p.waitForTimeout(400); await p.fill('#fName', 'Cliente Prueba'); await p.fill('#fPhone', '3462000000'); await p.check('#ok1'); await p.check('#ok2');
      await enviar(p); const code = await p.locator('#doneCode').innerText();
      ok('E tras reiniciar se abre otro pedido', opens1 === 1 && G.calls.filter(c => c === 'p_open').length === 2 && await hecho(p), code);
      await p.context().close();
    }
    console.log(`\n${pass} comprobaciones ok`);
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error('FALLA:', e.message); process.exit(1); });
