/* Kiosco de fundas Team Electronic · editor, cotizador y pedido */
(() => {
"use strict";

/* ---------- Configuración comercial ---------- */
const CFG = {
  wa: "5493462591003",
  descEfectivo: 0.15,      // lista = efectivo / (1 - 15%), redondeado hacia arriba a $1.000 (Martin 28/12)
  // Martin 28/12: precios EN EFECTIVO por funda (incluye la funda): 1 = $30.000; promo 2 por $50.000 ($25.000 c/u, también desde 3)
  escalas: [[1, 30000], [2, 25000]], // [desde cantidad, precio efectivo c/u]
  pxmm: 12,                // archivo de impresión: 12 px por mm (~305 DPI)
  // Martin 28/12: WhatsApp comprime. Si hay URL, los archivos originales van a su Google Drive (Apps Script, ver drive/Code.gs)
  // y de ahí a la PC de la máquina con Google Drive para escritorio. Vacío = flujo viejo (descargar y mandar por WhatsApp).
  ia: false,               // IA paga apagada hasta tener tarjeta en AI Gateway (no se muestra)
  drive: "https://script.google.com/macros/s/AKfycbwexyVuLCRV1wOjeGJ-N4JypQb3CYroZl50r-2gp-l7wQ3prtqfUcaVnwhWcAGS4OUG/exec",
};

/* ---------- Modelos (medidas de la funda en mm, vista trasera) ---------- */
// cam: tipo de módulo de cámara
const M = [];
const add = (brand, name, pw, ph, cam, extra) => M.push(Object.assign({ id: (brand + "-" + name).toLowerCase().replace(/[^a-z0-9]+/g, "-"), brand, name, w: +(pw + 3).toFixed(1), h: +(ph + 3).toFixed(1), r: brand === "apple" ? 11 : 9, cam }, extra || {}));
[
  ["iPhone 11", 75.7, 150.9, "ip2v"], ["iPhone 11 Pro", 71.4, 144, "ip3"], ["iPhone 11 Pro Max", 77.8, 158, "ip3L"],
  ["iPhone 12", 71.5, 146.7, "ip2v"], ["iPhone 12 Pro", 71.5, 146.7, "ip3"], ["iPhone 12 Pro Max", 78.1, 160.8, "ip3L"],
  ["iPhone 13", 71.5, 146.7, "ip2d"], ["iPhone 13 Pro", 71.5, 146.7, "ip3"], ["iPhone 13 Pro Max", 78.1, 160.8, "ip3L"],
  ["iPhone 14", 71.5, 146.7, "ip2d"], ["iPhone 14 Plus", 78.1, 160.8, "ip2d"], ["iPhone 14 Pro", 71.5, 147.5, "ip3"], ["iPhone 14 Pro Max", 77.6, 160.7, "ip3L"],
  ["iPhone 15", 71.6, 147.6, "ip2d"], ["iPhone 15 Plus", 77.8, 160.9, "ip2d"], ["iPhone 15 Pro", 70.6, 146.6, "ip3"], ["iPhone 15 Pro Max", 76.7, 159.9, "ip3L"],
  ["iPhone 16", 71.6, 147.6, "ippill"], ["iPhone 16 Plus", 77.8, 160.9, "ippill"], ["iPhone 16 Pro", 71.5, 149.6, "ip3"], ["iPhone 16 Pro Max", 77.6, 163, "ip3L"],
  ["iPhone 17", 71.5, 149.6, "ippill"], ["iPhone Air", 74.7, 156.2, "ipair"], ["iPhone 17 Pro", 71.9, 150, "ip17p"], ["iPhone 17 Pro Max", 78, 163.4, "ip17p"],
].forEach(a => add("apple", ...a));
[
  ["Galaxy A05", 78.2, 168.8, "s2"], ["Galaxy A06", 77.3, 167.3, "s2"], ["Galaxy A15", 76.8, 160.1, "s3"], ["Galaxy A16", 77.9, 164.4, "s3"],
  ["Galaxy A25", 76.5, 161, "s3"], ["Galaxy A26", 77.5, 164, "s3i"], ["Galaxy A35", 78, 161.7, "s3"], ["Galaxy A36", 78.2, 162.9, "s3i"],
  ["Galaxy A55", 77.4, 161.1, "s3"], ["Galaxy A56", 77.5, 162.2, "s3i"], ["Galaxy S24", 70.6, 147, "s3"], ["Galaxy S25", 70.5, 146.9, "s3"],
  ["Galaxy S24 Ultra", 79, 162.3, "s5"], ["Galaxy S25 Ultra", 77.6, 162.8, "s5"],
].forEach(a => add("samsung", ...a));
[
  ["Moto E14", 75, 163.5, "m2"], ["Moto G04 / G24", 75, 163.5, "m2"], ["Moto G05 / E15", 75.9, 166.9, "m2"], ["Moto G15", 76, 165.7, "m2"],
  ["Moto G35", 75.8, 166.3, "m2"], ["Moto G54", 73.8, 161.6, "m2"], ["Moto G84", 74.4, 160, "m2"], ["Moto G85", 73.1, 161.9, "m2"],
  ["Moto Edge 50 Fusion", 73.1, 161.9, "m2"],
].forEach(a => add("motorola", ...a));
[
  ["Redmi A3", 76.3, 168.4, "x2"], ["Redmi 13C", 78, 168, "x3"], ["Redmi 14C", 77.8, 171.9, "x3"],
  ["Redmi Note 13", 75.8, 162.2, "x3"], ["Redmi Note 14", 75.5, 163.3, "x3"], ["Redmi Note 14 Pro", 74.4, 162.3, "x3"],
].forEach(a => add("xiaomi", ...a));

const BRANDS = [["apple", "iPhone"], ["samsung", "Samsung"], ["motorola", "Motorola"], ["xiaomi", "Xiaomi"]];

/* Geometría de cámara: devuelve {x,y,w,h,r, lenses:[[cx,cy,rad]], flash:[cx,cy,rad]} en mm */
function camera(m) {
  const L = (x, y, r) => [x, y, r];
  switch (m.cam) {
    case "ip2v": return { x: 6, y: 6, w: 31, h: 31, r: 8, lenses: [L(15, 15, 6.5), L(15, 28, 6.5)], flash: L(28, 15, 2) };
    case "ip2d": return { x: 6, y: 6, w: 32, h: 32, r: 8, lenses: [L(15, 15, 6.5), L(29, 29, 6.5)], flash: L(29, 14, 2) };
    case "ippill": return { x: 6, y: 6, w: 19, h: 36, r: 9.5, lenses: [L(15.5, 15.5, 6.3), L(15.5, 32.5, 6.3)], flash: L(30, 12, 2) };
    case "ip3": return { x: 5.5, y: 5.5, w: 38, h: 38, r: 9, lenses: [L(15, 15, 7), L(15, 34, 7), L(32, 24.5, 7)], flash: L(33, 11, 2) };
    case "ip3L": return { x: 5.5, y: 5.5, w: 42, h: 42, r: 10, lenses: [L(16, 16, 7.8), L(16, 37, 7.8), L(35, 26.5, 7.8)], flash: L(36, 12, 2.2) };
    case "ipair": return { x: 3, y: 4, w: m.w - 6, h: 18, r: 9, lenses: [L(14, 13, 6)], flash: L(25, 13, 2) };
    case "ip17p": return { x: 3, y: 3, w: m.w - 6, h: 36, r: 11, lenses: [L(14, 13, 7.2), L(14, 30, 7.2), L(29, 21.5, 7.2)], flash: L(m.w - 14, 13, 2.2) };
    case "s2": return { x: 0, y: 0, w: 0, h: 0, r: 0, lenses: [L(13, 14, 5.6), L(13, 27, 4)], flash: L(22, 14, 2) };
    case "s3": return { x: 0, y: 0, w: 0, h: 0, r: 0, lenses: [L(13, 14, 5.3), L(13, 26.5, 5.3), L(13, 39, 5.3)], flash: L(22, 14, 2) };
    case "s3i": return { x: 7, y: 7, w: 13, h: 39, r: 6.5, lenses: [L(13.5, 14, 5), L(13.5, 26.5, 5), L(13.5, 39, 5)], flash: L(25, 14, 2) };
    case "s5": return { x: 0, y: 0, w: 0, h: 0, r: 0, lenses: [L(14, 14, 6), L(14, 28, 6), L(14, 42, 6), L(26, 16, 4.6), L(26, 29, 4.6)], flash: L(27, 41, 2) };
    case "m2": return { x: 6, y: 6, w: 24, h: 36, r: 7, lenses: [L(18, 16, 6.8), L(18, 32, 5)], flash: L(25, 39, 1.8) };
    case "x2": return { x: 6, y: 6, w: 22, h: 32, r: 6, lenses: [L(17, 15, 6), L(17, 29, 3)], flash: L(24, 34, 1.8) };
    case "x3": return { x: 6, y: 6, w: 28, h: 36, r: 7, lenses: [L(15, 15, 6), L(15, 31, 5), L(27, 15, 3)], flash: L(27, 27, 1.8) };
  }
}
// zonas que la funda deja abiertas (para recortar el diseño)
function holes(m) {
  const c = camera(m), pad = 1.2;
  if (c.w > 0) return [{ x: c.x - pad, y: c.y - pad, w: c.w + 2 * pad, h: c.h + 2 * pad, r: c.r + pad }];
  // lentes sueltos: una ranura que los abarca
  const xs = c.lenses.map(l => l[0]), ys = c.lenses.map(l => l[1]), rs = Math.max(...c.lenses.map(l => l[2]));
  const x0 = Math.min(...xs) - rs - pad, y0 = Math.min(...ys) - rs - pad, x1 = Math.max(...xs, c.flash[0]) + rs + pad, y1 = Math.max(...ys) + rs + pad;
  return [{ x: x0, y: y0, w: x1 - x0, h: y1 - y0, r: rs + pad }];
}

/* ---------- Utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => "$" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const round100 = n => Math.round(n / 100) * 100;
const uid = () => Math.random().toString(36).slice(2, 9);
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : (ctx.moveTo(x + r, y), ctx.arcTo(x + w, y, x + w, y + h, r), ctx.arcTo(x + w, y + h, x, y + h, r), ctx.arcTo(x, y + h, x, y, r), ctx.arcTo(x, y, x + w, y, r), ctx.closePath()); }
function toast(msg, ms = 2600) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), ms); }
const track = (ev, data) => { try { window.fbq && fbq("track", ev, data); } catch (e) { } };

/* ---------- Estado ---------- */
const FONTS = [["Montserrat", "800"], ["Bebas Neue", "400"], ["Anton", "400"], ["Playfair Display", "700"], ["Abril Fatface", "400"], ["Pacifico", "400"], ["Lobster", "400"], ["Dancing Script", "700"], ["Great Vibes", "400"], ["Satisfy", "400"], ["Caveat", "700"], ["Permanent Marker", "400"], ["Righteous", "400"], ["Nunito", "800"]];
// Estilos de nombre listos: [etiqueta, fuente, peso, color, borde, giro]
const NAME_STYLES = [["Firma", "Great Vibes", "400", "#ffffff", null, 0], ["Deportivo", "Anton", "400", "#ffffff", "#22112D", -90], ["Lujo", "Playfair Display", "700", "#F3E1C7", null, 0], ["Romántico", "Dancing Script", "700", "#E8445A", "#ffffff", 0], ["Retro", "Lobster", "400", "#FFD32A", "#E8445A", 0], ["Neón", "Righteous", "400", "#ffffff", "#9C5CE7", 0], ["Manuscrito", "Caveat", "700", "#22112D", null, 0], ["Clásico", "Montserrat", "800", "#ffffff", "#4F378B", 0]];
const DESIGNS = [["dis-marmol", "Mármol"], ["dis-flores", "Flores"], ["dis-galaxia", "Galaxia"], ["dis-mariposas", "Mariposas"], ["dis-ondas", "Ondas"], ["dis-tropical", "Tropical"], ["dis-cuadros", "Retro 70"], ["dis-acuarela", "Acuarela"], ["dis-cebra", "Cebra"], ["dis-lunares", "Lunares pop"]];
// Fundas listas para personalizar: diseño de fondo + textos/plantilla (todo original)
const T = (text, font, w, color, stroke, size, y, rot = 0) => ({ text, font, w, color, stroke, size, y, rot });
const COMBOS = [
  { id: "marmol", n: "Mármol con iniciales", dis: "dis-marmol", texts: [T("M.B.", "Playfair Display", "700", "#B8892B", null, 17, .64)] },
  { id: "flores", n: "Flores con tu nombre", dis: "dis-flores", texts: [T("Sofía", "Great Vibes", "400", "#4F378B", "#ffffff", 24, .56)] },
  { id: "galaxia", n: "Galaxia neón", dis: "dis-galaxia", texts: [T("LUCAS", "Righteous", "400", "#ffffff", "#9C5CE7", 17, .7)] },
  { id: "mariposas", n: "Mariposas de lujo", dis: "dis-mariposas", texts: [T("Valentina", "Playfair Display", "700", "#F3E1C7", null, 12, .84)] },
  { id: "ondas", n: "Ondas deportivo", dis: "dis-ondas", texts: [T("MARTU 10", "Anton", "400", "#ffffff", "#22112D", 26, .6, -90)] },
  { id: "tropical", n: "Tropical retro", dis: "dis-tropical", texts: [T("Summer", "Lobster", "400", "#FFD32A", "#E8445A", 20, .62)] },
  { id: "smile", n: "Retro 70", dis: "dis-cuadros", texts: [T("good vibes", "Caveat", "700", "#22112D", "#ffffff", 16, .86)] },
  { id: "acuarela", n: "Acuarela con foto", dis: "dis-acuarela", slot: [.12, .3, .76, .46, 4], texts: [T("Nuestro lugar", "Caveat", "700", "#4F378B", null, 12, .84)] },
  { id: "amigas", n: "Collage de amigas", tpl: "grilla", texts: [T("Mejores amigas", "Pacifico", "400", "#ffffff", "#E8445A", 11, .93)] },
  { id: "mascota", n: "Mi mascota", tpl: "full", texts: [T("ROCCO", "Bebas Neue", "400", "#ffffff", "#4F378B", 24, .86)] },
];
const BGS = ["none", "#ffffff", "#000000", "#4F378B", "#CABFD9", "#F59F49", "#E8445A", "#2E86DE", "#1DD1A1", "#FFD32A", "lg:#4F378B:#F59F49", "lg:#22112D:#9C5CE7", "lg:#FF9A9E:#FAD0C4", "lg:#00C6FF:#0072FF"];
const STK = "corazon,estrella,destello,margarita,mariposa,arcoiris,luna,sol,nube,trebol,corona,rayo,fuego,cereza,huella,gatito,perrito,pelota,joystick,auriculares,nota,anteojos,palmera,ola,cactus,montana,helado,cafe,mate,alfajor,avion".split(",");
const STICKERS = ["❤️", "⭐", "✨", "🔥", "🌸", "🦋", "⚽", "🎮", "🐶", "🐱", "🌈", "👑", "💜", "😎", "🍀", "🎵"];
const CASES = [["transparente", "Transparente", "Combina con el color de tu celu. Imprimimos blanco debajo para que los colores no se laven."], ["color", "De color", "Elegí el color de la funda para combinar, o cubrila con un fondo impreso."]];
const CASE_COLORS = [["#141217", "Negra"], ["#fbfbfb", "Blanca"], ["#4F378B", "Violeta"], ["#CABFD9", "Lila"], ["#F6B8C8", "Rosa"], ["#E8445A", "Roja"], ["#9CC9E8", "Celeste"], ["#1F3A68", "Azul"], ["#A7D7B5", "Verde agua"], ["#2F5D45", "Verde"], ["#F3E1C7", "Arena"]];
const FIN = [["mate", "Mate", "Sin brillo"], ["sector", "Laca sectorizada", "Brillo en detalles"], ["brillo", "Laca full", "Brillo en toda la imagen"]];
// Galería de intenciones de la portada: cada una abre su plantilla después de elegir el celular
const INTENTS = [
  { id: "pareja", h: "Su historia, en dos fotos", x: "Elegí dos fotos y sumá sus nombres.", c: "Crear nuestra funda", e: "Llevá a tu persona favorita a todos lados", n: "Pareja", d: "Dos fotos y sus nombres", fb: "combo-acuarela", tpl: "dos", texts: [T("Ana & Juan", "Great Vibes", "400", "#ffffff", "#E8445A", 15, .5)] },
  { id: "flores", g: "nombre", acc: "#f4b6c9", h: "Tu nombre entre flores", x: "Un diseño floral listo: escribí tu nombre y queda armado.", c: "Poner mi nombre", e: "Flores con tu nombre", n: "Flores", d: "Flores con tu nombre", dis: "dis-flores", texts: [T("Sofía", "Great Vibes", "400", "#4F378B", "#ffffff", 24, .56)], pick: 0 },
  { id: "familia", h: "Toda la familia, en una funda", x: "Armá un collage con 4 fotos y sumá un nombre o una frase.", c: "Armar mi collage", e: "Tu familia, siempre con vos", n: "Familia", d: "Collage de 4 fotos", fb: "regalo", tpl: "grilla", texts: [T("Familia", "Pacifico", "400", "#ffffff", "#4F378B", 12, .955)] },
  { id: "retro", g: "arte", acc: "#ffcf6e", h: "Onda retro, buena vibra", x: "Cuadros y caritas setentosas con una frase que podés cambiar.", c: "Elegir el retro", e: "Retro 70", n: "Retro", d: "Retro 70 con frase", dis: "dis-cuadros", texts: [T("good vibes", "Caveat", "700", "#22112D", "#ffffff", 16, .86)], pick: 0 },
  { id: "mascotas", h: "Tu compañero, siempre con vos", x: "Subí su mejor foto y sumá su nombre.", c: "Crear su funda", e: "Tu compañero de cuatro patas, en tu mano", n: "Mascotas", d: "Su foto y su nombre", fb: "combo-mascota", tpl: "full", texts: [T("ROCCO", "Bebas Neue", "400", "#ffffff", "#4F378B", 24, .86)] },
  { id: "iniciales", g: "nombre", acc: "#e6d3ae", h: "Tus iniciales, en mármol", x: "Mármol elegante con tus iniciales en dorado.", c: "Poner mis iniciales", e: "Mármol con iniciales", n: "Iniciales", d: "Mármol con iniciales", dis: "dis-marmol", texts: [T("M.B.", "Playfair Display", "700", "#B8892B", null, 17, .64)], pick: 0 },
  { id: "futbol", h: "Tu camiseta, en tu celular", x: "Poné tu nombre y tu número sobre los colores que quieras.", c: "Crear mi funda de fútbol", e: "Tu nombre y tu número, como en la cancha", n: "Fútbol", d: "Tu nombre y tu número", fb: "combo-ondas", bg: "lg:#1F3A68:#2E86DE", texts: [T("MARTU", "Anton", "400", "#ffffff", "#0b1530", 14, .4), T("10", "Anton", "400", "#ffffff", "#0b1530", 62, .64)], pick: 0 },
  { id: "panda", g: "arte", acc: "#b6e0a4", h: "Un panda con mucha onda", x: "Personaje ilustrado, listo para tu funda.", c: "Elegir el panda", e: "Panda ilustrado", n: "Panda", d: "Personaje ilustrado", dis: "dis-panda", texts: [] },
  { id: "nombre", h: "Tu nombre, con tu estilo", x: "Escribí tu nombre y probá 8 estilos de letra.", c: "Probar mi nombre", e: "Tu nombre, con tu estilo", n: "Tu nombre", d: "8 estilos para elegir", bg: "#F3BAC2", texts: [T("Sofía", "Great Vibes", "400", "#8B1E3F", null, 28, .55, -8)], pick: 0 }, // fondo rosa liso, distinto de Flores
  { id: "arte", h: "Arte que habla de vos", x: "Elegí un diseño listo y sumale tu nombre o una foto.", c: "Elegir mi diseño", e: "Arte que habla de vos", n: "Arte", d: "Diseños listos para personalizar", fb: "combo-galaxia", dis: "dis-mariposas", texts: [], designs: true },
];
// Nombres de muestra que se reemplazan por el nombre del cliente
const NAME_SAMPLES = new Set(["M.B.", "Sofía", "LUCAS", "Valentina", "MARTU 10", "ROCCO", "TU NOMBRE", "MARTU", "Ana & Juan"]);
function nameText(sample, name) {
  name = String(name || "").trim(); if (!name) return sample;
  if (/^([A-Z]\.)+$/.test(sample)) return name.split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase() + ".").join("").slice(0, 8);
  const num = sample.match(/\s(\d+)$/); const base = num ? sample.slice(0, -num[0].length) : sample;
  const out = base === base.toUpperCase() ? name.toUpperCase() : name;
  return num ? out + num[0] : out;
}

const STYLE_N = { acuarela: "acuarela", anime: "anime", cartoon3d: "dibujo 3D", popart: "pop art", minimal: "minimalista", foto: "foto realista", floral: "floral", graffiti: "graffiti", retro: "retro 80s" };
let S = { cart: [], aiStyle: "acuarela", step: 1, brand: "apple", model: null, caseType: "transparente", caseColor: "#141217", finish: "brillo", bg: "none", layers: [], sel: null, qty: 1, envio: "retiro", name: "", phone: "", note: "", mejora: false, myName: "", intent: null, cat: null };
const IMGS = new Map(); // id -> {img: HTMLImageElement|Canvas, blob}

/* ---------- Persistencia (IndexedDB) ---------- */
const DB = { db: null };
function idb() { return new Promise(res => { if (DB.db) return res(DB.db); try { const r = indexedDB.open("te-fundas", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(DB.db = r.result); r.onerror = () => res(null); } catch (e) { res(null); } }); }
async function kvSet(k, v) { const d = await idb(); if (!d) return; return new Promise(r => { const t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = r; t.onerror = r; }); }
async function kvGet(k) { const d = await idb(); if (!d) return null; return new Promise(r => { const q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); }
let saveT;
const allLayers = () => S.layers.concat(...(S.cart || []).map(it => it.layers));
function save() { if (KIOSK) return; clearTimeout(saveT); saveT = setTimeout(() => { const st = JSON.parse(JSON.stringify(S)); const blobs = {}, cuts = {}; allLayers().forEach(l => { const it = l.type === "img" && IMGS.get(l.src); if (it) { blobs[l.src] = it.blob; if (it.cutBlob) cuts[l.src] = it.cutBlob; } }); kvSet("state", { st, blobs, cuts, t: Date.now() }); }, 400); }
async function restore() {
  if (KIOSK) return false;
  const d = await kvGet("state"); if (!d || !d.st) return false;
  for (const [id, blob] of Object.entries(d.blobs || {})) { try { const it = { img: await blobToImg(blob), blob, alpha: blob.type === "image/png" }; const cb = d.cuts && d.cuts[id]; if (cb) { it.cut = await blobToImg(cb); it.cutBlob = cb; } IMGS.set(id, it); } catch (e) { } }
  S = Object.assign(S, d.st); const okL = l => l.type !== "img" || IMGS.has(l.src); S.layers = S.layers.filter(okL); S.cart = (S.cart || []).map(it => Object.assign(it, { layers: it.layers.filter(okL) })).filter(it => it.layers.length || it.bg !== "none"); S.layers.forEach(l => { if (l.cut && !(IMGS.get(l.src) || {}).cut) l.cut = false; }); S.sel = null;
  if (S.model && !M.find(m => m.id === S.model)) S.model = null;
  return true;
}

/* ---------- Imágenes ---------- */
function blobToImg(blob) { return new Promise((res, rej) => { const u = URL.createObjectURL(blob); const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; }); }
async function normalize(file, opaque) {
  // decodifica respetando la rotación EXIF y limita a 16 MP
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { bmp = await blobToImg(file); }
  const w = bmp.width, h = bmp.height, k = Math.min(1, Math.sqrt(16e6 / (w * h)));
  const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const alpha = !opaque && /image\/(png|webp)/.test(file.type);
  const blob = await new Promise(r => c.toBlob(r, alpha ? "image/png" : "image/jpeg", 0.92));
  return { img: await blobToImg(blob), blob, alpha };
}

/* ---------- Pasos ---------- */
function designError() {
  if (S.layers.some(l => l.type === "slot")) return "Te falta poner una foto en la plantilla (tocá el recuadro con el +)";
  const has = S.layers.some(l => (l.type === "img" && IMGS.has(l.src)) || (l.type === "text" && String(l.text).trim()));
  return has || S.bg !== "none" ? "" : "Agregá una foto, un texto o un diseño a tu funda";
}
function go(step, fromPop) {
  if (step > 1 && !S.model) { toast("Primero elegí tu celular"); step = 1; }
  if (step === 3 && designError() && S.cart.length && !S.layers.length && S.bg === "none") loadItem(S.cart.pop());
  if (step === 3 && KIOSK && S.layers.some(l => l.type === "slot")) return kPhoneAsk(); // las fotos se suben desde el celu del cliente
  if (step === 3 && designError()) { toast(designError(), 3200); step = 2; }
  $("#done").hidden = true;
  S.step = step; $$(".pane").forEach(p => p.hidden = +p.dataset.step !== step);
  $$(".steps li").forEach(li => { const n = +li.dataset.step; li.classList.toggle("on", n === step); li.classList.toggle("done", n < step); });
  const u = new URL(location.href); if (step === 1) u.searchParams.delete("paso"); else u.searchParams.set("paso", ["", "modelo", "diseno", "pedido"][step]);
  if (!fromPop && u.href !== location.href) history[go.started ? "pushState" : "replaceState"](null, "", u.href); go.started = true;
  if (step === 2) { track("CustomizeProduct"); requestAnimationFrame(() => { fitCanvas(); draw(); renderProps(); }); }
  if (step === 3) { $("#ok1").checked = $("#ok2").checked = false; $("#send").disabled = true; renderQuote(); track("AddToCart", { value: unitPrice().ef * S.qty, currency: "ARS" }); }
  window.scrollTo({ top: 0, behavior: "smooth" }); save();
}

/* ---------- Paso 1: modelos ---------- */
function miniSVG(m) {
  const c = camera(m), s = 1;
  let g = `<rect x="0.5" y="0.5" width="${m.w - 1}" height="${m.h - 1}" rx="${m.r}" fill="#ece8f3" stroke="#4F378B" stroke-width="1.2"/>`;
  if (c.w) g += `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="${c.r}" fill="#2a2433"/>`;
  c.lenses.forEach(l => g += `<circle cx="${l[0]}" cy="${l[1]}" r="${l[2]}" fill="#111" stroke="#555" stroke-width=".8"/>`);
  return `<svg viewBox="0 0 ${m.w} ${m.h}" aria-hidden="true">${g}</svg>`;
}
function renderBrands() {
  $("#brands").innerHTML = BRANDS.map(([id, n]) => `<button type="button" role="tab" aria-selected="${S.brand === id && !($("#q").value || "").trim()}" data-b="${id}">${n}</button>`).join("");
}
/* Búsqueda de modelo: tokens exactos (letra/número separados), "+" = Plus, coincidencia exacta primero aunque sea de otra marca */
const mNorm = v => String(v).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\+/g, " plus ").replace(/promax/g, "pro max")
  .replace(/([a-z])(\d)/g, "$1 $2").replace(/(\d)([a-z])/g, "$1 $2").replace(/[^a-z0-9]+/g, " ").trim();
const M_BRANDW = new Set(["apple", "iphone", "samsung", "galaxy", "motorola", "moto", "xiaomi", "redmi"]);
const M_STOP = new Set(["celular", "funda", "para", "de", "el", "mi", "modelo"]);
const tokEq = (q, t) => /^\d+$/.test(q) ? /^\d+$/.test(t) && +q === +t : q === t || (q.length >= 3 && /^[a-z]+$/.test(t) && t.startsWith(q));
function mAlts(m) { // "Moto G04 / G24" → ["Moto G04", "Moto G24"]
  const parts = m.name.split(" / "); const pre = parts[0].split(" ").slice(0, -1).join(" ");
  return parts.map((p, k) => k ? (pre + " " + p).trim() : p);
}
function mScore(m, qt) { // null = no coincide; 0 = exacta; >0 = palabras de más
  const bn = (BRANDS.find(b => b[0] === m.brand) || [0, ""])[1];
  let best = null;
  mAlts(m).forEach(alt => {
    const tt = mNorm(`${m.brand} ${bn} ${alt}`).split(" "); const used = new Set();
    for (const q of qt) { const k = tt.findIndex((t, x) => !used.has(x) && tokEq(q, t)); if (k < 0) return; used.add(k); }
    const extra = tt.filter((t, x) => !used.has(x) && !M_BRANDW.has(t)).length; if (best === null || extra < best) best = extra;
  });
  return best;
}
function mSeries(m) {
  const n = m.name; let k, o;
  if (m.brand === "apple") { const x = n.match(/iPhone (\d+)/); const v = x ? +x[1] : 17; k = `iPhone ${v}`; o = -v; }
  else if (m.brand === "samsung") { const x = n.match(/Galaxy ([A-Z])/); k = `Galaxy ${x[1]}`; o = x[1] === "S" ? 0 : 1; }
  else if (m.brand === "motorola") { k = /Edge/.test(n) ? "Moto Edge" : `Moto ${n.match(/Moto ([A-Z])/)[1]}`; o = { "Moto G": 0, "Moto Edge": 1, "Moto E": 2 }[k]; }
  else { k = /Note/.test(n) ? "Redmi Note" : "Redmi"; o = k === "Redmi Note" ? 0 : 1; }
  return { k, o, label: k === "iPhone 17" ? "iPhone 17 y Air" : k };
}
const mNum = m => { const x = m.name.match(/(\d+)/); return x ? +x[1] : 0; };
const mCard = m => `<button type="button" class="model${S.model === m.id ? " sel" : ""}" data-m="${m.id}"${S.model === m.id ? ' aria-current="true"' : ""}><span class="mn">${m.name}</span>${miniSVG(m)}</button>`;
function renderModels() {
  const raw = ($("#q").value || "").slice(0, 60), qt = mNorm(raw).split(" ").filter(t => t && !M_STOP.has(t)), grid = $("#models");
  $("#qClear").hidden = !raw;
  if (qt.length) { // búsqueda universal, en todas las marcas
    const r = M.map((m, k) => ({ m, k, sc: mScore(m, qt) })).filter(x => x.sc !== null).sort((a, b) => a.sc - b.sc || BRANDS.findIndex(x => x[0] === a.m.brand) - BRANDS.findIndex(x => x[0] === b.m.brand) || (a.m.brand === "apple" ? a.k - b.k : mNum(b.m) - mNum(a.m) || a.m.name.length - b.m.name.length));
    const ex = r.filter(x => x.sc === 0), rest = r.filter(x => x.sc > 0);
    grid.innerHTML = !r.length ? `<div class="m-empty"><b>No encontramos «${esc(raw.trim())}» en la lista.</b><span>Puede que lo hagamos igual: consultanos con el botón de abajo.</span></div>`
      : (ex.length ? `<section class="ser"><h4>${ex.length === 1 ? "Coincidencia exacta" : "Coincidencias exactas"}</h4><div class="ser-g">${ex.map(x => mCard(x.m)).join("")}</div></section>` : "")
      + (rest.length ? `<section class="ser"><h4>${ex.length ? "También coinciden" : "Modelos que coinciden"}</h4><div class="ser-g">${rest.map(x => mCard(x.m)).join("")}</div></section>` : "");
    renderModels.top = ex.length === 1 ? ex[0].m.id : r.length === 1 ? r[0].m.id : null;
    $$("#brands [data-b]").forEach(b => b.setAttribute("aria-selected", "false"));
    return;
  }
  renderModels.top = null; renderBrands();
  const groups = {}; M.filter(m => m.brand === S.brand).forEach((m, k) => { const se = mSeries(m); (groups[se.k] = groups[se.k] || { ...se, list: [] }).list.push(m); });
  let G = Object.values(groups).sort((a, b) => a.o - b.o);
  if (S.brand !== "apple") G.forEach(g => g.list.sort((a, b) => mNum(b) - mNum(a) || a.name.length - b.name.length));
  const LIM = 4, more = S.brand === "apple" && !renderModels.all && G.length > LIM, hiddenN = more ? G.slice(LIM).reduce((t, g) => t + g.list.length, 0) : 0;
  if (more) G = G.slice(0, LIM);
  grid.innerHTML = G.map(g => `<section class="ser"><h4>${g.label}</h4><div class="ser-g">${g.list.map(mCard).join("")}</div></section>`).join("")
    + (more ? `<button type="button" class="more" data-all="1">Ver modelos anteriores (${hiddenN}) ↓</button>` : "");
}
const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// consulta si no está el modelo: en la web abre WhatsApp con el texto listo (sin enviar); en el kiosco, ayuda en pantalla + QR al celu
function mConsultText() {
  const q = ($("#q").value || "").replace(/[^\p{L}\p{N} +.\-\/]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40);
  return `Hola Team! Quiero una funda personalizada y no encuentro mi celular en la lista.${q ? ` Busqué: ${q}.` : ""} Mi modelo es: `;
}
function mConsult() {
  const url = `https://wa.me/${CFG.wa}?text=${encodeURIComponent(mConsultText())}`;
  if (!KIOSK) { window.open(url, "_blank", "noopener"); return; }
  ask(`<h3>Consultá por tu modelo</h3><p>Pedile ayuda a un vendedor del local, o escaneá con tu celu para escribirnos por WhatsApp desde tu teléfono.</p>${qrSVG(url)}<p class="fine">Se abre en tu celu con el mensaje listo. Desde esta pantalla no se envía nada.</p>`, [["Listo", "alt", () => { $("#askBody").innerHTML = ""; }]]);
}
/* ---------- Paso 2: editor ---------- */
const cv = () => $("#cv");
let V = { k: 4, ox: 0, oy: 0 }; // px por mm en pantalla y origen
const model = () => M.find(m => m.id === S.model);
function fitCanvas() {
  const m = model(); if (!m) return; const box = $("#stage"); const c = cv();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = box.clientWidth, H = box.clientHeight;
  c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px";
  const k = Math.min((W - 24) / m.w, (H - 24) / m.h);
  V = { k: k * dpr, ox: (W * dpr - m.w * k * dpr) / 2, oy: (H * dpr - m.h * k * dpr) / 2, dpr };
}
function fillBg(ctx, m, bg) {
  if (bg === "none") return;
  if (bg.startsWith("lg:")) { const [, a, b] = bg.split(":"); const g = ctx.createLinearGradient(0, 0, m.w, m.h); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; }
  else ctx.fillStyle = bg;
  ctx.fillRect(0, 0, m.w, m.h);
}
const fontWait = new Set();
function fontSpec(l) { return `${l.w || 800} 20px "${l.font}"`; }
function ensureFont(l) { if (!document.fonts || l.type !== "text") return; const f = fontSpec(l); if (fontWait.has(f)) return; try { if (document.fonts.check(f)) return; } catch (e) { return; } fontWait.add(f); document.fonts.load(f).then(() => { if (S.step === 2) draw(); else if (S.step === 3) renderQuote(); }).catch(() => { }); }
async function fontsReady(layers) { if (!document.fonts) return; await Promise.all(layers.filter(l => l.type === "text").map(l => document.fonts.load(fontSpec(l)).catch(() => { }))); }
function drawLayer(ctx, l, mask, live) {
  ensureFont(l);
  ctx.save();
  if (l.clip) { const c = l.clip; rr(ctx, c.x, c.y, c.w, c.h, c.r || 0); ctx.clip(); }
  if (l.type === "slot") {
    if (live && !mask) { const c = l.clip; ctx.fillStyle = "rgba(79,55,139,.10)"; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.setLineDash([2, 1.5]); ctx.lineWidth = .5; ctx.strokeStyle = "#4F378B"; ctx.strokeRect(c.x + .4, c.y + .4, c.w - .8, c.h - .8); ctx.setLineDash([]); ctx.fillStyle = "#4F378B"; ctx.font = "800 9px Montserrat"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("+", c.x + c.w / 2, c.y + c.h / 2 - 3); ctx.font = "700 3.6px Nunito"; ctx.fillText("Tocá para tu foto", c.x + c.w / 2, c.y + c.h / 2 + 5); }
    ctx.restore(); return;
  }
  ctx.translate(l.x, l.y); ctx.rotate(l.rot * Math.PI / 180); if (l.flip) ctx.scale(-1, 1);
  if (l.type === "img") {
    const it = IMGS.get(l.src); if (!it) { ctx.restore(); return; }
    const src = l.cut && it.cut ? it.cut : it.img; const w = it.img.width * l.s, h = it.img.height * l.s;
    if (mask) { // silueta para capas de blanco / barniz
      if (l.cut && it.cut) { ctx.drawImage(maskOf(it.cut), -w / 2, -h / 2, w, h); }
      else if (it.alpha) ctx.drawImage(maskOf(it.img), -w / 2, -h / 2, w, h);
      else { ctx.fillStyle = "#000"; ctx.fillRect(-w / 2, -h / 2, w, h); }
    } else {
      ctx.filter = l.fx === "bn" ? "grayscale(1)" : l.fx === "vivo" ? "saturate(1.35) contrast(1.08)" : l.fx === "sepia" ? "sepia(.7)" : "none";
      ctx.drawImage(src, -w / 2, -h / 2, w, h); ctx.filter = "none";
    }
  } else {
    const fs = l.size; ctx.font = `${l.w || 800} ${fs}px "${l.font}"`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const lines = String(l.text).split("\n"); const lh = fs * 1.1;
    lines.forEach((t, i) => {
      const y = (i - (lines.length - 1) / 2) * lh;
      if (mask) { ctx.fillStyle = "#000"; ctx.strokeStyle = "#000"; ctx.lineWidth = fs * 0.16 + (l.stroke ? fs * 0.12 : 0); ctx.lineJoin = "round"; ctx.strokeText(t, 0, y); ctx.fillText(t, 0, y); return; }
      if (l.stroke) { ctx.lineJoin = "round"; ctx.lineWidth = fs * 0.12; ctx.strokeStyle = l.stroke; ctx.strokeText(t, 0, y); }
      ctx.fillStyle = l.color; ctx.fillText(t, 0, y);
    });
  }
  ctx.restore();
}
const maskCache = new WeakMap();
function maskOf(c) { if (maskCache.has(c)) return maskCache.get(c); const m = document.createElement("canvas"); m.width = c.width; m.height = c.height; const x = m.getContext("2d"); x.drawImage(c, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#000"; x.fillRect(0, 0, m.width, m.height); maskCache.set(c, m); return m; }
function layerBox(l) {
  if (l.type === "slot") return { w: l.clip.w, h: l.clip.h };
  if (l.type === "img") { const it = IMGS.get(l.src); return it ? { w: it.img.width * l.s, h: it.img.height * l.s } : { w: 10, h: 10 }; }
  const c = document.createElement("canvas").getContext("2d"); c.font = `${l.w || 800} ${l.size}px "${l.font}"`;
  const lines = String(l.text).split("\n"); return { w: Math.max(...lines.map(t => c.measureText(t).width)) + l.size * 0.3, h: lines.length * l.size * 1.1 };
}
function clipCase(ctx, m, withHoles) {
  rr(ctx, 0, 0, m.w, m.h, m.r);
  if (withHoles) holes(m).forEach(h => { ctx.roundRect ? ctx.roundRect(h.x + h.w, h.y, -h.w, h.h, h.r) : ctx.rect(h.x + h.w, h.y, -h.w, h.h); });
  ctx.clip("evenodd");
}
// Diseño (solo lo que se imprime) en un contexto ya escalado a mm
function paintDesign(ctx, m, kind, live) {
  ctx.save(); clipCase(ctx, m, true);
  if (kind === "color") { fillBg(ctx, m, S.bg); S.layers.forEach(l => drawLayer(ctx, l, false, live)); }
  else if (kind === "blanco") { if (S.bg !== "none") { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, m.w, m.h); } S.layers.forEach(l => drawLayer(ctx, l, true)); }
  else if (kind === "barniz") {
    if (S.finish === "brillo") { if (S.bg !== "none") { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, m.w, m.h); } S.layers.forEach(l => drawLayer(ctx, l, true)); }
    // sectorizada: no se fabrica máscara; la máquina define las zonas automáticamente
  }
  ctx.restore();
}
function draw(c = cv()) {
  const m = model(); if (!m) return; const ctx = c.getContext("2d"), live = c === cv();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
  ctx.setTransform(V.k, 0, 0, V.k, V.ox, V.oy);
  // sombra y cuerpo
  ctx.save(); ctx.shadowColor = "rgba(34,17,45,.28)"; ctx.shadowBlur = 14 * V.dpr / V.k * 2; ctx.shadowOffsetY = 1.5;
  rr(ctx, 0, 0, m.w, m.h, m.r);
  ctx.fillStyle = S.caseType === "color" ? S.caseColor : "#6d6a75"; ctx.fill(); ctx.restore();
  if (S.caseType === "transparente") { // celular visto a través de la funda
    ctx.save(); rr(ctx, 1.4, 1.4, m.w - 2.8, m.h - 2.8, m.r - 1.2); const g = ctx.createLinearGradient(0, 0, m.w, m.h); g.addColorStop(0, "#8c8896"); g.addColorStop(1, "#5d5a66"); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  }
  paintDesign(ctx, m, "color", live);
  // cámara
  const cam = camera(m); ctx.save();
  if (cam.w) { rr(ctx, cam.x, cam.y, cam.w, cam.h, cam.r); ctx.fillStyle = "#2c2832"; ctx.fill(); ctx.lineWidth = .5; ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.stroke(); }
  else holes(m).forEach(h => { rr(ctx, h.x, h.y, h.w, h.h, h.r); ctx.fillStyle = "#26232b"; ctx.fill(); });
  cam.lenses.forEach(([x, y, r]) => { const g = ctx.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); g.addColorStop(0, "#3d4a66"); g.addColorStop(.45, "#0b0c10"); g.addColorStop(1, "#050506"); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = r * .18; ctx.strokeStyle = "#3a3740"; ctx.stroke(); ctx.beginPath(); ctx.arc(x - r * .3, y - r * .32, r * .18, 0, 7); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fill(); });
  const f = cam.flash; ctx.beginPath(); ctx.arc(f[0], f[1], f[2], 0, 7); ctx.fillStyle = "#f3eccf"; ctx.fill();
  ctx.restore();
  // brillo / laca
  ctx.save(); clipCase(ctx, m, false);
  const gl = ctx.createLinearGradient(0, 0, m.w, m.h * .55);
  const a = S.finish === "brillo" ? .26 : S.caseType === "transparente" ? .14 : .08;
  gl.addColorStop(0, `rgba(255,255,255,${a})`); gl.addColorStop(.45, "rgba(255,255,255,0)"); gl.addColorStop(.46, "rgba(255,255,255,0)"); gl.addColorStop(1, `rgba(255,255,255,${a * .35})`);
  ctx.fillStyle = gl; ctx.fillRect(0, 0, m.w, m.h);
  ctx.restore();
  // borde de la funda
  rr(ctx, .35, .35, m.w - .7, m.h - .7, m.r); ctx.lineWidth = .7; ctx.strokeStyle = S.caseType === "color" && lightCase() ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.35)"; ctx.stroke();
  // selección
  const l = S.layers.find(x => x.id === S.sel);
  if (l && live && l.type !== "slot") { const b = layerBox(l); ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.rot * Math.PI / 180); ctx.setLineDash([2, 1.4]); ctx.lineWidth = 2 * V.dpr / V.k; ctx.strokeStyle = "#F59F49"; ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore(); }
  if (!live) return; renderQuality(); $("#emptyHint").hidden = S.layers.length > 0 || S.bg !== "none";
  $("#tplHint").hidden = !S.layers.some(l => l.type === "slot");
}

/* Calidad de impresión: DPI efectivo de cada foto */
function renderQuality() {
  const imgs = S.layers.filter(l => l.type === "img"); const q = $("#quality");
  if (!imgs.length) { q.hidden = true; S._dpi = null; return; }
  const dpi = Math.min(...imgs.map(l => 25.4 / l.s));
  const lvl = dpi >= 200 ? ["ok", "Excelente calidad para imprimir"] : dpi >= 120 ? ["mid", "Buena calidad para imprimir"] : ["low", "Tu foto podría perder nitidez en este tamaño"];
  q.hidden = false; q.className = "quality " + lvl[0];
  q.innerHTML = `<b>${lvl[1]}</b>` + (lvl[0] === "low" ? `<span>Achicala un poco, probá con otra foto o <button type="button" class="link" data-q="mejora">${S.mejora ? "✓ la mejoramos nosotros" : "pedí que la mejoremos nosotros"}</button></span>` : "");
  S._dpi = Math.round(dpi);
}

/* Capas */
let pendingSlot = null;
let pendingReplace = null;
function addImageLayer(it, id) {
  const m = model(); IMGS.set(id, it); snap();
  const rep = pendingReplace && S.layers.find(l => l.id === pendingReplace && l.type === "img"); pendingReplace = null;
  if (rep) { const old = IMGS.get(rep.src); const w = old ? old.img.width * rep.s : m.w; const h = old ? old.img.height * rep.s : m.h; rep.src = id; rep.cut = false; rep.s = Math.max(w / it.img.width, h / it.img.height); S.sel = rep.id; renderTools(); draw(); save(); return; }
  const slot = S.layers.find(l => l.id === pendingSlot && l.type === "slot") || (!pendingSlot && S.layers.find(l => l.type === "slot")); pendingSlot = null;
  if (slot) { const c = slot.clip; const s = Math.max(c.w / it.img.width, c.h / it.img.height); Object.assign(slot, { type: "img", src: id, x: c.x + c.w / 2, y: c.y + c.h / 2, s, rot: 0, fx: "none", cut: false }); S.sel = slot.id; renderTools(); draw(); save(); return; }
  const s = Math.max(m.w / it.img.width, m.h / it.img.height) * (S.layers.some(l => l.type === "img") ? .6 : 1);
  const l = { id: uid(), type: "img", src: id, x: m.w / 2, y: m.h / 2, s, rot: 0, fx: "none", cut: false };
  S.layers.push(l); S.sel = l.id; renderTools(); draw(); save();
}
function addText(text = "Tu texto") {
  const m = model(); snap(); const [font, w] = FONTS[0];
  const l = { id: uid(), type: "text", text, font, w, size: 14, color: "#ffffff", stroke: "#4F378B", x: m.w / 2, y: m.h * .72, rot: 0 };
  S.layers.push(l); S.sel = l.id; renderTools(); draw(); save(); setTimeout(() => { const i = $("#tText"); i && (i.focus(), i.select()); }, 60);
}
async function addStickerImg(n) {
  const m = model(); try {
    const blob = await (await fetch(`/fundas/img/stk-${n}.webp`)).blob(); const it = await normalize(blob); const id = uid(); IMGS.set(id, it); snap();
    const l = { id: uid(), type: "img", src: id, x: m.w / 2 + (Math.random() - .5) * 20, y: m.h / 2 + (Math.random() - .5) * 30, s: 22 / it.img.width, rot: 0, fx: "none", cut: false, sticker: true };
    S.layers.push(l); S.sel = l.id; renderTools(); draw(); save();
  } catch (e) { toast("No pudimos cargar ese sticker."); }
}
function addSticker(e) {
  const m = model(); snap(); const l = { id: uid(), type: "text", text: e, font: "Montserrat", w: 800, size: 22, color: "#000", stroke: null, x: m.w / 2 + (Math.random() - .5) * 20, y: m.h / 2 + (Math.random() - .5) * 30, rot: 0, sticker: true };
  S.layers.push(l); S.sel = l.id; renderTools(); draw(); save();
}
/* Deshacer / rehacer */
const HIST = [], REDO = [];
function snap() { HIST.push(JSON.stringify({ layers: S.layers, bg: S.bg, cat: S.cat })); if (HIST.length > 60) HIST.shift(); REDO.length = 0; updUndo(); }
function restoreSnap(j) { const o = JSON.parse(j); S.layers = o.layers; S.bg = o.bg; S.cat = o.cat || null; S.sel = null; renderTools(); renderOptions(); draw(); save(); updUndo(); }
function undo() { if (!HIST.length) return; REDO.push(JSON.stringify({ layers: S.layers, bg: S.bg, cat: S.cat })); restoreSnap(HIST.pop()); }
function redo() { if (!REDO.length) return; HIST.push(JSON.stringify({ layers: S.layers, bg: S.bg, cat: S.cat })); restoreSnap(REDO.pop()); }
function updUndo() { const u = $("#undo"), r = $("#redo"); if (u) u.disabled = !HIST.length; if (r) r.disabled = !REDO.length; }

async function loadDesign(f) {
  const blob = await (await fetch(`/fundas/img/${f}.webp`)).blob(); const it = await normalize(blob, true); const m = model(); const id = uid(); IMGS.set(id, it);
  const l = { id: uid(), type: "img", src: id, x: m.w / 2, y: m.h / 2, s: Math.max(m.w / it.img.width, m.h / it.img.height), rot: 0, fx: "none", cut: false, design: true };
  S.layers = [l].concat(S.layers.filter(x => !x.design)); return l;
}
async function applyCombo(c) {
  const m = model(); snap(); S.cat = INTENTS.includes(c) ? c.id : null; // categoría de ESTE diseño (no viaja a otra funda ni a otro cliente) toast("Armando tu funda…", 1200);
  S.layers = []; S.bg = "none"; S.sel = null;
  try {
    if (c.tpl) { applyTemplate(c.tpl, true); }
    if (c.bg) S.bg = c.bg;
    if (c.dis) await loadDesign(c.dis);
    if (c.slot) { const [x, y, w, h, r] = c.slot; S.layers.push({ id: uid(), type: "slot", clip: { x: x * m.w, y: y * m.h, w: w * m.w, h: h * m.h, r }, x: 0, y: 0, rot: 0 }); }
    const tx = c.texts.map(t => ({ id: uid(), type: "text", text: NAME_SAMPLES.has(t.text) ? nameText(t.text, S.myName) : t.text, nm: NAME_SAMPLES.has(t.text) ? t.text : undefined, font: t.font, w: t.w, size: t.size, color: t.color, stroke: t.stroke, x: m.w / 2, y: m.h * t.y, rot: t.rot }));
    S.layers.push(...tx); if (c.pick !== undefined && tx[c.pick]) S.sel = tx[c.pick].id; await fitNames(tx, m);
    track("CustomizeProduct", { content_name: "combo_" + c.id });
  } catch (e) { toast("No pudimos cargar ese diseño."); }
  renderTools(); renderOptions(); draw(); save();
  if (c.designs) { const d = $("#designs"); d && d.scrollIntoView({ behavior: "smooth", block: "center" }); toast("Elegí un diseño de fondo y sumale tu nombre o stickers", 3500); return; }
  toast(S.layers.some(l => l.type === "slot") ? (KIOSK ? "Para poner tus fotos, tocá «Usar mis fotos» y seguí en tu celular" : "Tocá el recuadro con + para poner tu foto, y tocá el texto para cambiarlo") : "Tocá el texto para poner tu nombre", 3500);
}
/* Plantillas (collage, nombre, iniciales) */
function applyTemplate(t, quiet) {
  const m = model(); if (!quiet) snap(); const g = 2.5, top = holes(m)[0], y0 = top.y + top.h + g; // debajo de la cámara
  const slot = (x, y, w, h) => ({ id: uid(), type: "slot", clip: { x, y, w, h, r: 3 }, x: 0, y: 0, rot: 0 });
  const W = m.w, H = m.h; let L = [];
  if (t === "full") L = [slot(0, 0, W, H)];
  if (t === "dos") L = [slot(0, 0, W, H / 2 - g / 2), slot(0, H / 2 + g / 2, W, H / 2 - g / 2)];
  if (t === "tres") L = [slot(0, 0, W, H * .45), slot(0, H * .45 + g, W / 2 - g / 2, H * .55 - g), slot(W / 2 + g / 2, H * .45 + g, W / 2 - g / 2, H * .55 - g)];
  if (t === "grilla") { const cw = (W - g) / 2, ch = (H - y0 - g * 2) / 2; L = [slot(0, y0, cw, ch), slot(cw + g, y0, cw, ch), slot(0, y0 + ch + g, cw, ch), slot(cw + g, y0 + ch + g, cw, ch)]; }
  if (t === "polaroid") L = [slot(8, y0 + 4, W - 16, (W - 16) * 1.05)];
  if (L.length) S.layers = S.layers.filter(l => l.type !== "slot" && l.type !== "img").concat(L);
  if (t === "polaroid") { S.bg = "#ffffff"; S.layers.push({ id: uid(), type: "text", text: "Nuestro momento", font: "Permanent Marker", w: "400", size: 8, color: "#22112D", stroke: null, x: W / 2, y: y0 + 4 + (W - 16) * 1.05 + 9, rot: -2 }); }
  if (t === "nombre") { S.layers.push({ id: uid(), type: "text", text: "TU NOMBRE", font: "Bebas Neue", w: "400", size: 26, color: "#ffffff", stroke: "#4F378B", x: W / 2, y: H * .62, rot: -90 }); }
  if (t === "iniciales") { S.layers.push({ id: uid(), type: "text", text: "M.B.", font: "Playfair Display", w: "700", size: 16, color: "#F3E1C7", stroke: null, x: W / 2, y: H * .78, rot: 0 }); if (S.caseType === "transparente" && S.bg === "none") { S.caseType = "color"; S.caseColor = "#141217"; } }
  S.sel = null; renderTools(); renderOptions(); draw(); save();
  if (L.length && !quiet) toast("Tocá cada recuadro para poner tu foto", 3000);
}

function sel() { return S.layers.find(l => l.id === S.sel); }
function delSel() { snap(); S.layers = S.layers.filter(l => l.id !== S.sel); S.sel = null; renderTools(); draw(); save(); }

/* Panel de herramientas de la capa elegida */
function renderTools() {
  const l = sel(), p = $("#layerTools");
  if (!l) { p.hidden = true; return; }
  p.hidden = false;
  let h = `<div class="lt-head"><b>${l.sticker ? "Sticker" : l.type === "img" ? "Foto" : "Texto"}</b><span>
    <button data-a="back" aria-label="Enviar atrás" title="Atrás">▼</button><button data-a="front" aria-label="Traer adelante" title="Adelante">▲</button>
    <button data-a="dup" aria-label="Duplicar" title="Duplicar">⧉</button><button data-a="del" class="del" aria-label="Eliminar">Eliminar</button></span></div>`;
  if (l.type === "img" && l.sticker) {
    h += `<label>Tamaño <input type="range" min="5" max="90" value="${Math.round(IMGS.get(l.src).img.width * l.s)}" data-k="ssize"></label>`;
  } else if (l.type === "img") {
    const sz = Math.round(l.s / (Math.max(model().w / IMGS.get(l.src).img.width, model().h / IMGS.get(l.src).img.height)) * 100);
    h += `<div class="pt"><button data-a="replace">🔁 Cambiar foto</button><button data-a="fill">⤢ Rellenar</button><button data-a="fit">⊡ Encajar</button><button data-a="center">⊕ Centrar</button><button data-a="flip">⇋ Espejo</button><button data-a="r90">↻ 90°</button></div>`;
    h += `<label>Tamaño <input type="range" min="10" max="400" value="${sz}" data-k="size"></label>`;
    h += `<div class="chips">${[["none", "Original"], ["vivo", "Vivo"], ["bn", "B/N"], ["sepia", "Retro"]].map(([v, n]) => `<button class="${l.fx === v ? "on" : ""}" data-fx="${v}">${n}</button>`).join("")}</div>`;
    h += `<button class="ai" data-a="cut">${l.cut ? "↩ Volver a poner el fondo" : "✂ Quitar fondo (personas)"}</button>`;
    if (CFG.ia) h += `<div class="ai2"><button class="ai alt" data-a="mejorar">✨ Mejorar foto (HD)</button><button class="ai alt" data-a="estilo">🎨 Pasar a ${STYLE_N[S.aiStyle] || "estilo"}</button></div>`;
  } else {
    if (!l.sticker) {
      h += `<label>Texto <textarea id="tText" rows="2" maxlength="80">${l.text.replace(/</g, "&lt;")}</textarea></label>`;
      const sample = String(l.text).split("\n")[0].slice(0, 12).replace(/</g, "&lt;") || "Aa";
      h += `<p class="sub mini">Estilos listos</p><div class="ns">${NAME_STYLES.map((n, i) => `<button data-ns="${i}" style="font-family:'${n[1]}';font-weight:${n[2]};color:${n[3] === "#ffffff" || n[3] === "#F3E1C7" || n[3] === "#FFD32A" ? "#22112D" : n[3]}"><span>${sample}</span><small>${n[0]}</small></button>`).join("")}</div>`;
      h += `<p class="sub mini">Tipografía</p><div class="chips fonts">${FONTS.map(([f, w]) => `<button class="${l.font === f ? "on" : ""}" data-font="${f}" data-w="${w}" style="font-family:'${f}';font-weight:${w}">Aa</button>`).join("")}</div>`;
      h += `<div class="sw">Color ${["#ffffff", "#000000", "#22112D", "#4F378B", "#9C5CE7", "#F59F49", "#E8445A", "#F6B8C8", "#2E86DE", "#FFD32A", "#1DD1A1", "#F3E1C7"].map(c => `<button style="background:${c}" data-color="${c}" class="${l.color === c ? "on" : ""}" aria-label="Color ${c}"></button>`).join("")}<label class="pick" title="Otro color"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(l.color) ? l.color : "#ffffff"}" data-k="color">🎨</label></div>`;
      h += `<div class="sw">Borde <button data-stroke="" class="nostroke ${!l.stroke ? "on" : ""}" aria-label="Sin borde">∅</button>${["#ffffff", "#000000", "#4F378B", "#F59F49"].map(c => `<button style="background:${c}" data-stroke="${c}" class="${l.stroke === c ? "on" : ""}" aria-label="Borde ${c}"></button>`).join("")}</div>`;
    }
    h += `<label>Tamaño <input type="range" min="4" max="60" value="${Math.round(l.size)}" data-k="tsize"></label>`;
    if (!l.sticker) h += `<div class="pt"><button data-a="tcenter">⊕ Centrar</button><button data-a="r90">↻ 90°</button><button data-a="flip">⇋ Espejo</button></div>`;
  }
  h += `<label>Girar <input type="range" min="-180" max="180" value="${Math.round(l.rot)}" data-k="rot"></label>`;
  p.innerHTML = h;
}
function onTools(e) {
  const l = sel(); if (!l) return; const t = e.target.closest("button,input,textarea"); if (!t) return;
  const m = model();
  if (e.type === "input") {
    if (t.id === "tText") { l.text = t.value || " "; if (l.nm) { delete l.nm; } }
    else if (t.dataset.k === "size") { const it = IMGS.get(l.src); l.s = Math.max(m.w / it.img.width, m.h / it.img.height) * t.value / 100; }
    else if (t.dataset.k === "tsize") { l.size = +t.value; l.size0 = l.size; }
    else if (t.dataset.k === "ssize") l.s = +t.value / IMGS.get(l.src).img.width;
    else if (t.dataset.k === "rot") l.rot = +t.value;
    else if (t.dataset.k === "color") l.color = t.value;
    draw(); save(); return;
  }
  if (e.type !== "click" || t.tagName !== "BUTTON") return;
  const a = t.dataset.a; if (a === "del") return delSel();
  if (a === "replace") { if (KIOSK) { pendingReplace = l.id; return kPhoneAsk(); } pendingReplace = l.id; $("#file").click(); return; }
  snap();
  const box = l.clip ? { w: l.clip.w, h: l.clip.h, x: l.clip.x + l.clip.w / 2, y: l.clip.y + l.clip.h / 2 } : { w: m.w, h: m.h, x: m.w / 2, y: m.h / 2 };
  if (a === "center") { l.x = box.x; l.y = box.y; }
  if (a === "fill" || a === "fit") { const it = IMGS.get(l.src); const f = a === "fill" ? Math.max : Math.min; const r90 = Math.abs(Math.round(l.rot / 90)) % 2 === 1; const iw = r90 ? it.img.height : it.img.width, ih = r90 ? it.img.width : it.img.height; l.s = f(box.w / iw, box.h / ih); l.x = box.x; l.y = box.y; l.rot = Math.round(l.rot / 90) * 90; }
  if (a === "flip") l.flip = !l.flip;
  if (a === "r90") l.rot = ((Math.round(l.rot / 90) * 90 + 90 + 180) % 360) - 180;
  if (a === "tcenter") { l.x = m.w / 2; }
  if (t.dataset.ns) { const n = NAME_STYLES[+t.dataset.ns]; Object.assign(l, { font: n[1], w: n[2], color: n[3], stroke: n[4], rot: n[5] }); if (n[5] === -90) { l.x = m.w / 2; l.y = m.h * .6; } }
  if (a === "dup") { const c = Object.assign({}, l, { id: uid(), x: l.x + 4, y: l.y + 4 }); S.layers.push(c); S.sel = c.id; }
  if (a === "front") { S.layers = S.layers.filter(x => x !== l).concat(l); }
  if (a === "back") { S.layers = [l].concat(S.layers.filter(x => x !== l)); }
  if (a === "cut") return toggleCut(l);
  if (a === "mejorar" || a === "estilo") return aiEdit(l, a, t);
  if (t.dataset.fx) l.fx = t.dataset.fx;
  if (t.dataset.font) { l.font = t.dataset.font; l.w = t.dataset.w; }
  if (t.dataset.color) l.color = t.dataset.color;
  if ("stroke" in t.dataset) l.stroke = t.dataset.stroke || null;
  renderTools(); draw(); save();
}

/* Quitar fondo en el navegador (MODNet, Apache-2.0, solo personas) */
let segmenter = null;
async function toggleCut(l) {
  const it = IMGS.get(l.src);
  if (l.cut) { l.cut = false; renderTools(); draw(); save(); return; }
  if (it.cut) { l.cut = true; renderTools(); draw(); save(); return; }
  const btn = $('#layerTools [data-a="cut"]'); btn.disabled = true; btn.textContent = "Preparando la IA… (la primera vez tarda unos segundos)";
  try {
    if (!segmenter) {
      const T = await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.1");
      segmenter = await T.pipeline("background-removal", "Xenova/modnet", { dtype: "q8" });
    }
    btn.textContent = "Recortando…";
    const src = document.createElement("canvas"); const k = Math.min(1, 1600 / Math.max(it.img.width, it.img.height));
    src.width = Math.round(it.img.width * k); src.height = Math.round(it.img.height * k); src.getContext("2d").drawImage(it.img, 0, 0, src.width, src.height);
    const out = await segmenter(src.toDataURL("image/jpeg", .92));
    const raw = Array.isArray(out) ? out[0] : out; const mc = raw.toCanvas();
    // aplicar la máscara a la imagen a resolución completa
    const full = document.createElement("canvas"); full.width = it.img.width; full.height = it.img.height; const fx = full.getContext("2d");
    fx.drawImage(mc, 0, 0, full.width, full.height); fx.globalCompositeOperation = "source-in"; fx.drawImage(it.img, 0, 0);
    it.cut = full; l.cut = true; full.toBlob(b => { it.cutBlob = b; save(); }, "image/png"); track("CustomizeProduct", { content_name: "quitar_fondo" });
  } catch (err) { console.error(err); toast("No pudimos quitar el fondo en este celular. Lo hacemos nosotros: dejalo anotado en el pedido."); }
  renderTools(); draw(); save();
}

/* Gestos sobre el lienzo: mover, pellizcar para agrandar y girar */
const P = new Map(); let G = null;
function toMM(e) { const r = cv().getBoundingClientRect(); return { x: ((e.clientX - r.left) * V.dpr - V.ox) / V.k, y: ((e.clientY - r.top) * V.dpr - V.oy) / V.k }; }
function hit(pt) {
  for (let i = S.layers.length - 1; i >= 0; i--) { const l = S.layers[i]; if (l.type === "slot") { const c = l.clip; if (pt.x >= c.x && pt.x <= c.x + c.w && pt.y >= c.y && pt.y <= c.y + c.h) return l; continue; } const b = layerBox(l), a = -l.rot * Math.PI / 180, dx = pt.x - l.x, dy = pt.y - l.y; const x = dx * Math.cos(a) - dy * Math.sin(a), y = dx * Math.sin(a) + dy * Math.cos(a); if (Math.abs(x) <= b.w / 2 && Math.abs(y) <= b.h / 2) return l; }
  return null;
}
function pdown(e) {
  const h0 = hit(toMM(e)); if (h0 && h0.type === "slot") return;
  cv().setPointerCapture(e.pointerId); P.set(e.pointerId, toMM(e));
  if (P.size === 1) { const l = hit(P.get(e.pointerId)) || (S.sel && sel()); if (l && hit(P.get(e.pointerId)) !== l && !hit(P.get(e.pointerId))) { S.sel = null; renderTools(); draw(); G = null; return; } if (l) { snap(); S.sel = l.id; renderTools(); G = { l, start: P.get(e.pointerId), x: l.x, y: l.y }; } draw(); }
  else if (P.size === 2 && sel()) { const [a, b] = [...P.values()]; const l = sel(); G = { l, pinch: true, d: Math.hypot(b.x - a.x, b.y - a.y), ang: Math.atan2(b.y - a.y, b.x - a.x), s: l.type === "img" ? l.s : l.size, rot: l.rot }; }
}
function pmove(e) {
  if (!P.has(e.pointerId)) return; P.set(e.pointerId, toMM(e)); if (!G) return; const l = G.l;
  if (G.pinch && P.size >= 2) { const [a, b] = [...P.values()]; const f = Math.hypot(b.x - a.x, b.y - a.y) / G.d; if (l.type === "img") l.s = G.s * f; else l.size = Math.max(3, G.s * f); l.rot = G.rot + (Math.atan2(b.y - a.y, b.x - a.x) - G.ang) * 180 / Math.PI; }
  else if (!G.pinch) { const p = P.get(e.pointerId); l.x = G.x + p.x - G.start.x; l.y = G.y + p.y - G.start.y; }
  draw();
}
function pup(e) { P.delete(e.pointerId); if (P.size < 2 && G && G.pinch) G = null; if (!P.size) { if (G) { renderTools(); save(); } G = null; } }
function wheel(e) { const l = sel(); if (!l) return; e.preventDefault(); const f = e.deltaY < 0 ? 1.05 : 0.95; if (e.shiftKey) l.rot += e.deltaY < 0 ? 3 : -3; else if (l.type === "img") l.s *= f; else l.size *= f; draw(); save(); }

/* ---------- Archivos de salida ---------- */
function renderFile(kind, k = CFG.pxmm) {
  const m = model(); const c = document.createElement("canvas"); c.width = Math.round(m.w * k); c.height = Math.round(m.h * k);
  const ctx = c.getContext("2d"); ctx.scale(k, k); paintDesign(ctx, m, kind); return c;
}
function previewFile() { // vista de la funda para mandar por WhatsApp
  const m = model(), k = 8, pad = 14; const c = document.createElement("canvas"); c.width = Math.round((m.w + pad * 2) * k); c.height = Math.round((m.h + pad * 2 + 16) * k);
  const ctx = c.getContext("2d"); ctx.fillStyle = "#f4f1f8"; ctx.fillRect(0, 0, c.width, c.height);
  const saveV = V; V = { k, ox: pad * k, oy: pad * k, dpr: 1 }; const selSave = S.sel; S.sel = null;
  const tmp = document.createElement("canvas"); tmp.width = c.width; tmp.height = c.height;
  draw(tmp); V = saveV; S.sel = selSave;
  ctx.drawImage(tmp, 0, 0);
  ctx.fillStyle = "#4F378B"; ctx.font = `800 ${5 * k}px Montserrat`; ctx.textAlign = "center"; ctx.fillText(`${m.name} · ${caseName()} · ${finName()}`, c.width / 2, c.height - 8 * k);
  return c;
}
const lightCase = () => { const h = S.caseColor.slice(1); const [r, g, b] = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); return r * .3 + g * .59 + b * .11 > 170; };
const caseName = () => S.caseType === "color" ? (CASE_COLORS.find(c => c[0] === S.caseColor) || [0, "de color"])[1] : "Transparente";
const finName = () => FIN.find(c => c[0] === S.finish)[1];
const toBlob = (c, type = "image/png", q) => new Promise(r => c.toBlob(r, type, q));

/* ---------- Paso 3: cotizador ---------- */
const ITEM_KEYS = ["model", "caseType", "caseColor", "finish", "bg", "layers", "qty", "_dpi", "cat"];
const totalQty = () => S.qty + S.cart.reduce((a, it) => a + it.qty, 0);
function currentItem() { const o = { id: uid() }; ITEM_KEYS.forEach(k => o[k] = JSON.parse(JSON.stringify(S[k] === undefined ? null : S[k]))); return o; }
function loadItem(it) { ITEM_KEYS.forEach(k => S[k] = it[k]); S.sel = null; HIST.length = 0; REDO.length = 0; updUndo(); if (S.model) $("#modelName").textContent = model().name; renderOptions(); renderTools(); }
function withItem(it, fn) { const bk = {}; ITEM_KEYS.forEach(k => bk[k] = S[k]); const sv = S.sel; ITEM_KEYS.forEach(k => S[k] = it[k]); S.sel = null; try { return fn(); } finally { ITEM_KEYS.forEach(k => S[k] = bk[k]); S.sel = sv; } }
function itemLabel(it) { return withItem(it, () => `${model().name} · ${caseName()} · ${finName()}`); }
function newDesign(keepModel) { S.cart.push(currentItem()); S.cat = null; S.intent = null; S.layers = []; S.bg = "none"; S.qty = 1; S._dpi = null; S.sel = null; HIST.length = 0; REDO.length = 0; updUndo(); if (!keepModel) S.model = null; save(); }
const listaDe = ef => Math.ceil(ef / (1 - CFG.descEfectivo) / 1000) * 1000; // sobre el total: 1 = $36.000, 2 = $59.000
function unitPrice(q = totalQty()) {
  const ef = CFG.escalas.filter(e => q >= e[0]).pop()[1];
  const lista = listaDe(ef);
  return { lista, ef, regular: ef * 2, esc: ef < CFG.escalas[0][1] };
}
function renderPrices() {
  const N = totalQty(), u = unitPrice(), base = CFG.escalas[0][1];
  $("#qty").value = S.qty; $("#qtyLbl").textContent = S.cart.length ? "Cantidad de esta funda" : "Cantidad";
  $("#pRegular").textContent = money(u.regular * N);
  $("#pLista").textContent = money(listaDe(u.ef * N));
  $("#pEf").textContent = money(u.ef * N);
  $("#pUnit").textContent = N > 1 ? `${N} fundas · ${money(u.ef)} c/u en efectivo` : "";
  const ahorro = (base - u.ef) * N;
  $("#pNext").textContent = ahorro > 0 ? `🔥 Promo aplicada: ahorrás ${money(ahorro)}` : "";
  const up = $("#upsell"); up.hidden = N !== 1;
  if (N === 1) $("#upPrice").textContent = money(unitPrice(2).ef * 2 - base);
  // otras fundas del pedido
  $("#cartList").innerHTML = S.cart.map((it, i) => `<li><canvas data-ci="${i}"></canvas><div><b>Funda ${i + 1}</b><small>${itemLabel(it)}${it.qty > 1 ? " · x" + it.qty : ""}</small></div><span><button type="button" class="link" data-cedit="${i}">Editar</button><button type="button" class="link del" data-cdel="${i}">Quitar</button></span></li>`).join("");
  $$("#cartList canvas").forEach(c => { const it = S.cart[+c.dataset.ci]; const pv = withItem(it, () => previewFile()); c.width = pv.width; c.height = pv.height; c.getContext("2d").drawImage(pv, 0, 0); });
  $("#curTitle").textContent = S.cart.length ? `Funda ${S.cart.length + 1}` : "Tu funda";
}
function renderQuote() {
  $("#qModel").textContent = `${model().name} · Funda ${caseName().toLowerCase()} · ${finName()}`;
  renderPrices();
  $$("#envio input").forEach(i => i.checked = i.value === S.envio);
  $("#fName").value = S.name; $("#fPhone").value = S.phone; $("#fNote").value = S.note; $("#fMejora").checked = S.mejora;
  const pc = $("#qThumb"); const pv = previewFile(); pc.width = pv.width; pc.height = pv.height; pc.getContext("2d").drawImage(pv, 0, 0);
  $("#qWarn").hidden = !(S._dpi && S._dpi < 120);
  const photo = allLayers().some(l => l.type === "img" && !l.sticker && !l.design && IMGS.has(l.src));
  $("#mejoraBox").hidden = !photo; if (!photo && S.mejora) { S.mejora = false; $("#fMejora").checked = false; }
}
function orderCode() { const d = new Date(); return "TF-" + String(d.getDate()).padStart(2, "0") + String(d.getMonth() + 1).padStart(2, "0") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(); }
function itemLines(n) {
  const texts = S.layers.filter(l => l.type === "text" && !l.sticker).map(l => `"${l.text.replace(/\n/g, " ")}" (${l.font})`).join(", ");
  return [`${n ? `*Funda ${n}*: ` : "Celular: "}${model().name}`, `Funda: ${caseName()}${S.bg !== "none" ? " con fondo impreso" : ""} · ${finName()}`, `Cantidad: ${S.qty}`, texts ? `Textos: ${texts}` : "", S._dpi ? `Calidad de foto: ${S._dpi} DPI` : ""];
}
function itemTech(n, pre) { // datos para el taller (van en el .txt del pedido, no en el WhatsApp): solo archivos generados
  const m = model(), lf = layerFiles();
  const arch = [`${pre}-impresion-${m.id}.png (color)`, lf.blanco ? `${pre}-capa-blanco.png (blanco)` : "", lf.barniz ? `${pre}-capa-barniz.png (laca)` : ""].filter(Boolean).join(", ");
  return [`${n ? `Funda ${n}` : "Funda"}: ${m.name} (${m.id})`, `  Archivos: ${arch} + ${pre}-vista.jpg (referencia, no se imprime)`, `  Tamaño de impresión: ${m.w} × ${m.h} mm a ${CFG.pxmm} px/mm (${Math.round(CFG.pxmm * 25.4)} dpi)`,
    `  Funda: ${caseName()} · Terminación: ${S.finish === "brillo" ? "Laca full (capa-barniz = máscara de toda la impresión)" : S.finish === "sector" ? "Laca sectorizada automática en máquina (sin archivo de barniz: la máquina define las zonas)" : "Mate (sin laca, sin archivo de barniz)"}`,
    `  Blanco: ${lf.blanco ? "capa-blanco = máscara negra donde va blanco" : "no lleva (funda blanca)"}`, `  Cantidad: ${S.qty}`].join("\n");
}
function orderText(code, subido) {
  const u = unitPrice(), N = totalQty(), all = S.cart.concat([currentItem()]);
  const lines = all.length > 1 ? all.flatMap((it, i) => withItem(it, () => itemLines(i + 1))) : itemLines(0);
  return [
    `Hola Team! Quiero ${N > 1 ? "estas fundas personalizadas" : "esta funda personalizada"} 👇`,
    `Pedido: ${code}`,
    ...lines,
    `Total: ${N} ${N > 1 ? "fundas" : "funda"} · Precio efectivo ${money(u.ef * N)} (lista ${money(listaDe(u.ef * N))})`,
    `Entrega: ${S.envio === "retiro" ? "Retiro en el local" : "Envío a domicilio o sucursal"}`,
    S.mejora ? `🛠 Pido retoque de foto: mándenme la versión retocada para aprobarla de nuevo antes de imprimir.` : "",
    `Nombre: ${S.name}`, S.phone ? `Teléfono: ${S.phone}` : "", S.note ? `Nota: ${S.note}` : "",
    `✅ Revisé y aprobé el diseño para imprimir.`,
    subido ? `📁 Los archivos ya están cargados en el sistema de Team con el código ${code}.` : `Te mando el diseño en este chat.`,
  ].filter(Boolean).join("\n");
}
async function sendOrder(e) {
  e.preventDefault();
  S.name = $("#fName").value.trim(); S.phone = $("#fPhone").value.trim(); S.note = $("#fNote").value.trim(); S.mejora = $("#fMejora").checked;
  if (S.name.length < 2) { toast("Escribí tu nombre"); $("#fName").focus(); return; }
  if (!$("#ok1").checked || !$("#ok2").checked) { toast("Antes de enviar, marcá las dos casillas de aprobación"); $(".approve").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  save(); const btn = $("#send"); btn.disabled = true; btn.textContent = "Preparando tu diseño…";
  await fontsReady(allLayers());
  const sig = JSON.stringify(S.cart.concat([currentItem()]).map(it => { const o = { ...it }; delete o.id; return o; })) + "|" + [S.name, S.phone, S.note, S.mejora, S.envio].join("|");
  let tk = null; // ticket del servidor: mismo código en cada reintento del mismo pedido
  if (CFG.drive) {
    if (PEND && PEND.sig === sig) tk = PEND; else { PEND = null; tk = await pedidoOpen(sig, S.cart.concat([currentItem()]).map(it => withItem(it, () => ({ m: model().id, b: layerFiles().blanco, z: layerFiles().barniz })))); }
    if (!tk) { // sin código del servidor no se inventa uno ni se usa la carga vieja
      toast(KIOSK ? "No pudimos registrar tu pedido. Pedile ayuda a un vendedor." : "No pudimos registrar tu pedido. Probá de nuevo en un momento.", 8000);
      btn.disabled = false; btn.textContent = "Reintentar envío"; return;
    }
  }
  const code = tk ? tk.code : orderCode(); const txt = orderText(code);
  try {
    const all = S.cart.concat([currentItem()]), files = [];
    for (let i = 0; i < all.length; i++) {
      const pre = all.length > 1 ? `${code}-funda${i + 1}` : code;
      const cs = withItem(all[i], () => ({ v: previewFile(), c: renderFile("color"), b: layerFiles().blanco ? renderFile("blanco") : null, z: layerFiles().barniz ? renderFile("barniz") : null, id: model().id }));
      files.push(new File([await toBlob(cs.v, "image/jpeg", .9)], `${pre}-vista.jpg`, { type: "image/jpeg" }));
      files.push(new File([await toBlob(cs.c)], `${pre}-impresion-${cs.id}.png`, { type: "image/png" }));
      if (cs.b) files.push(new File([await toBlob(cs.b)], `${pre}-capa-blanco.png`, { type: "image/png" }));
      if (cs.z) files.push(new File([await toBlob(cs.z)], `${pre}-capa-barniz.png`, { type: "image/png" }));
    }
    track("InitiateCheckout", { value: unitPrice().ef * totalQty(), currency: "ARS", num_items: totalQty() });
    if (CFG.drive) {
      let ok = 0; const all2 = S.cart.concat([currentItem()]);
      const tech = all2.map((it, i) => withItem(it, () => itemTech(all2.length > 1 ? i + 1 : 0, all2.length > 1 ? `${code}-funda${i + 1}` : code))).join("\n");
      let todo;
      { // pedido retenido: el taller no recibe datos personales; el cliente va en un archivo aparte
        const taller = `Pedido ${code} · ${KIOSK ? "kiosco del local" : "web"} · ${all2.length > 1 ? all2.length + " fundas" : "1 funda"}\nEntrega: ${S.envio === "retiro" ? "retiro en el local" : "envío"}${S.mejora ? "\nPidió retoque de foto: no imprimir hasta que apruebe la versión retocada." : ""}\n\n${tech}\n\nRetenido: imprimir solo cuando el operador mueva esta carpeta a "Para imprimir", después de confirmar con el cliente.`;
        todo = files.concat([new File([taller], `${code}-pedido.txt`, { type: "text/plain" }), new File([txt], `${code}-cliente.txt`, { type: "text/plain" })]);
      }
      for (const f of todo) {
        btn.textContent = `Enviando tu diseño a Team… ${ok + 1}/${todo.length}`;
        if (tk.sent.has(f.name)) { ok++; continue; } // ya llegó en un intento anterior
        if (await driveUpload(code, f, tk)) { ok++; tk.sent.add(f.name); } else break;
      }
      if (ok === todo.length && !(await pedidoDone(tk, todo.map(f => f.name)))) ok = -1;
      if (ok === todo.length) {
        PEND = null;
        const t2 = orderText(code, true);
        $("#done").hidden = false; $("#doneShare").hidden = true; $("#doneCode").textContent = code;
        $("#doneMsg").textContent = "¡Tu diseño ya llegó a Team en máxima calidad! Último paso: avisanos por WhatsApp para confirmar el pedido y coordinar la entrega.";
        $("#doneWa").textContent = "Confirmar por WhatsApp"; $("#doneWa").href = `https://wa.me/${CFG.wa}?text=${encodeURIComponent(t2)}`;
        $("#doneDl").onclick = () => files.forEach(downloadFile); $("#doneDl").textContent = "Descargar una copia de mi diseño";
        if (KIOSK) { $("#doneWa").hidden = true; $("#doneDl").hidden = true; $("#doneQr").hidden = false; $("#doneQr").innerHTML = `<b>Escaneá con tu celular para confirmar por WhatsApp</b>${qrSVG(`https://wa.me/${CFG.wa}?text=${encodeURIComponent(`Hola Team! Confirmo mi pedido de fundas ${code} (lo diseñé en el kiosco del local). Mi nombre: ${S.name}`)}`)}<span>O mostrale el código <b>${code}</b> a un vendedor.</span>`; setTimeout(() => kAsk(`<h3>¡Listo! Pedido ${code}</h3><p>Por tu privacidad, la pantalla se borra en <b>{t}</b> segundos.</p>`, "done", 30), K_DONE * 1000); }
        $("#done").scrollIntoView({ behavior: "smooth" }); btn.disabled = false; btn.textContent = "Aprobar y seguir por WhatsApp"; return;
      }
      if (KIOSK) { toast(`No pudimos enviar tu diseño. Pedile ayuda a un vendedor con el código ${code}.`, 8000); btn.disabled = false; btn.textContent = "Reintentar envío"; return; }
    }
    let copied = false; try { await navigator.clipboard.writeText(txt); copied = true; } catch (_) { }
    $("#doneMsg").textContent = copied ? "Falta un paso: mandanos el diseño por WhatsApp para confirmar el pedido. El mensaje ya está copiado, pegalo si no aparece." : "Falta un paso: mandanos el diseño por WhatsApp para confirmar el pedido.";
    const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    if (mobile && navigator.canShare && navigator.canShare({ files })) {
      $("#done").hidden = false; $("#doneShare").hidden = false; $("#doneCode").textContent = code;
      $("#doneWa").href = `https://wa.me/${CFG.wa}?text=${encodeURIComponent(txt)}`;
      $("#doneShare").onclick = async () => { try { await navigator.share({ files, text: txt, title: "Mi funda " + code }); } catch (_) { } };
      $("#doneDl").onclick = () => files.forEach(downloadFile);
    } else {
      files.forEach(downloadFile);
      $("#done").hidden = false; $("#doneCode").textContent = code; $("#doneShare").hidden = true;
      $("#doneWa").href = `https://wa.me/${CFG.wa}?text=${encodeURIComponent(txt)}`;
      $("#doneDl").onclick = () => files.forEach(downloadFile);
    }
    $("#done").scrollIntoView({ behavior: "smooth" });
  } catch (err) { console.error(err); toast("No pudimos preparar el diseño. Probá de nuevo."); }
  btn.disabled = false; btn.textContent = "Aprobar y seguir por WhatsApp";
}
// Pedido retenido (Apps Script v3): el servidor da el código y un ticket; reintentar el mismo pedido reutiliza ambos.
let PEND = null;
const driveCall = o => fetch(CFG.drive, { method: "POST", body: JSON.stringify(o), credentials: "omit", referrerPolicy: "no-referrer" }).then(r => r.json()); // text/plain: sin preflight
async function pedidoOpen(sig, fundas) { // fundas: [{m: id del modelo, b: lleva capa blanco, z: lleva capa barniz}]
  try { const j = await driveCall({ op: "p_open", fundas }); if (j.ok && /^TF-\d{4}-[A-Z0-9]{4}$/.test(j.code) && /^[A-Z0-9]{32}$/.test(j.t)) return (PEND = { sig, code: j.code, t: j.t, sent: new Set() }); } catch (_) { }
  return null; // sin servidor v3 o sin red: no hay pedido (nunca un código inventado ni la carga vieja)
}
async function pedidoDone(tk, names) {
  for (let i = 0; i < 3; i++) {
    try {
      const j = await driveCall({ op: "p_done", code: tk.code, t: tk.t, names });
      if (j.ok) return true;
      if (j.faltan) { j.faltan.forEach(n => tk.sent.delete(n)); return false; }
      if (["ticket", "lista", "autorizado"].includes(j.error)) { PEND = null; return false; } // pedido inválido: el próximo intento abre uno nuevo
    } catch (_) { } // respuesta perdida: el cierre es idempotente, se puede repetir
  }
  return false;
}
async function driveUpload(code, f, tk) {
  try {
    const data = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = ko; r.readAsDataURL(f); });
    const body = { op: "p_put", code, t: tk.t, name: f.name, mime: f.type, data };
    for (let i = 0; i < 2; i++) {
      try { const j = await driveCall(body); if (j.ok) return true; if (["ticket", "cerrado", "autorizado", "nombre"].includes(j.error)) { PEND = null; return false; } } catch (_) { }
    }
  } catch (_) { }
  return false;
}
function downloadFile(f) { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }


/* ---------- IA paga (Vercel AI Gateway, ver api/fundas-ia.js) ---------- */
const AI_URL = "/fundas/api/ia";
async function aiCall(body) {
  const r = await fetch(AI_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch (e) { }
  if (!r.ok || !j.image) throw new Error(j.error || "La IA no respondió. Probá de nuevo.");
  const blob = await (await fetch(j.image)).blob(); return normalize(blob, true);
}
function busy(btn, on, txt) { if (!btn) return; if (on) { btn._t = btn.textContent; btn.disabled = true; btn.textContent = txt; } else { btn.disabled = false; btn.textContent = btn._t; } }
async function aiCreate() {
  const p = $("#aiPrompt").value.trim(); if (p.length < 3) { toast("Escribí qué querés ver en tu funda"); $("#aiPrompt").focus(); return; }
  const btn = $("#aiGo"); busy(btn, true, "Creando tu diseño… (unos 15 segundos)");
  try { const it = await aiCall({ mode: "crear", prompt: p, style: S.aiStyle }); addImageLayer(it, uid()); track("CustomizeProduct", { content_name: "ia_crear" }); toast("¡Listo! Movelo o agrandalo a gusto."); }
  catch (e) { toast(e.message, 4000); }
  busy(btn, false);
}
async function aiEdit(l, mode, btn) {
  const it = IMGS.get(l.src); busy(btn, true, mode === "mejorar" ? "Mejorando… (unos 20 segundos)" : "Dibujando… (unos 20 segundos)");
  try {
    const c = document.createElement("canvas"), k = Math.min(1, 1536 / Math.max(it.img.width, it.img.height));
    c.width = Math.round(it.img.width * k); c.height = Math.round(it.img.height * k); c.getContext("2d").drawImage(it.img, 0, 0, c.width, c.height);
    const out = await aiCall({ mode, style: S.aiStyle, image: c.toDataURL("image/jpeg", .9) });
    const id = uid(); IMGS.set(id, out);
    const w = it.img.width * l.s; l.src = id; l.cut = false; l.s = w / out.img.width; // misma medida en la funda
    track("CustomizeProduct", { content_name: "ia_" + mode }); toast(mode === "mejorar" ? "Foto mejorada" : "¡Listo!");
  } catch (e) { toast(e.message, 4000); }
  renderTools(); draw(); save();
}
function renderAI() {
  $("#aiStyles").innerHTML = Object.entries(STYLE_N).map(([k, n]) => `<button class="sty ${S.aiStyle === k ? "on" : ""}" data-sty="${k}"><img src="/fundas/img/sty-${k}.webp" alt="" loading="lazy" onerror="this.remove()"><span>${n}</span></button>`).join("");
}

/* ---------- Opciones de funda y acabado ---------- */
function renderOptions() {
  $("#caseOpts").innerHTML = CASES.map(([v, n, d]) => `<button class="opt ${S.caseType === v ? "on" : ""}" data-case="${v}"><b>${n}</b><small>${d}</small></button>`).join("");
  $("#caseColors").hidden = S.caseType !== "color";
  $("#caseColors").innerHTML = CASE_COLORS.map(([c, n]) => `<button class="${S.caseColor === c ? "on" : ""}" data-cc="${c}" style="background:${c}" aria-label="Funda ${n}" title="${n}"></button>`).join("") + `<small>Según stock del modelo; te confirmamos por WhatsApp.</small>`;
  $("#finOpts").innerHTML = FIN.map(([v, n, d]) => `<button class="opt fin ${S.finish === v ? "on" : ""}" data-fin="${v}" aria-pressed="${S.finish === v}"><span class="acb-img">${acbImg(v)}<span class="acb-zoom" data-acb-zoom="${v}" role="button" tabindex="0" aria-label="Ver ${n} más grande">${svgI('<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5M10.5 8v5M8 10.5h5"/>')}</span></span><span class="acb-t"><b>${n}</b><small>${d}</small><em>${FIN_TXT[v]}</em></span></button>`).join("");
  $("#bgs").innerHTML = BGS.map(b => `<button class="${S.bg === b ? "on" : ""} ${b === "none" ? "nobg" : ""}" data-bg="${b}" aria-label="Fondo ${b === "none" ? "sin color" : b}" style="background:${b === "none" ? "" : b.startsWith("lg:") ? `linear-gradient(135deg,${b.split(":")[1]},${b.split(":")[2]})` : b}">${b === "none" ? "∅" : ""}</button>`).join("");
  $("#combos").innerHTML = COMBOS.map((c, i) => `<button data-combo="${i}"><img src="/fundas/img/combo-${c.id}.webp" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('i'),{className:'noimg'}))"><span>${c.n}</span></button>`).join("");
  $("#designs").innerHTML = DESIGNS.map(([f, n]) => `<button data-dis="${f}"><img src="/fundas/img/${f}-t.webp" alt="" loading="lazy" onerror="this.closest('button').remove()"><span>${n}</span></button>`).join("");
  $("#stickers").innerHTML = STK.map(n => `<button data-sti="${n}" aria-label="Sticker ${n}"><img src="/fundas/img/stk-${n}.webp" alt="" loading="lazy"></button>`).join("") + STICKERS.map(s => `<button data-st="${s}">${s}</button>`).join("");
}

const FIN_TXT = { mate: "Terminación lisa, sin reflejos.", sector: "Algunos detalles brillan y el resto queda mate.", brillo: "Brillo parejo sobre todo el diseño." };
const FIN_ALT = { mate: "Primer plano de la funda con terminación mate, sin brillo", sector: "Primer plano con laca sectorizada: brillo solo en algunos detalles", brillo: "Primer plano con laca full: brillo en toda la imagen" };
const FIN_SRC = { mate: "mate", sector: "sector", brillo: "full" };
const acbImg = v => `<img src="/fundas/img/acabado-${FIN_SRC[v]}.webp" width="1024" height="512" alt="${FIN_ALT[v]}" loading="lazy" decoding="async">`;
function acbZoom(v) { // ampliar en pantalla completa, con pestañas para alternar al mismo encuadre
  let z = $("#acbZoom"); if (!z) { z = document.createElement("div"); z.id = "acbZoom"; z.className = "acb-lb"; z.setAttribute("role", "dialog"); z.setAttribute("aria-modal", "true"); z.setAttribute("aria-label", "Comparar terminaciones"); document.body.appendChild(z);
    z.addEventListener("click", e => { const t = e.target.closest("[data-acb-v]"); if (t) return acbZoom(t.dataset.acbV); if (e.target === z || e.target.closest("[data-acb-x]")) { z.hidden = true; document.body.classList.remove("lb-open"); } });
    addEventListener("keydown", e => { if (!z.hidden && e.key === "Escape") { z.hidden = true; document.body.classList.remove("lb-open"); } }); }
  const [, n, d] = FIN.find(f => f[0] === v);
  z.innerHTML = `<div class="acb-lb-in"><button type="button" class="acb-x" data-acb-x aria-label="Cerrar">×</button>
    <div class="acb-tabs" role="tablist">${FIN.map(([k, nn]) => `<button type="button" role="tab" data-acb-v="${k}" aria-selected="${k === v}">${nn}</button>`).join("")}</div>
    <div class="acb-lb-img">${acbImg(v).replace(' loading="lazy"', "")}</div><p class="acb-lb-t"><b>${n}</b> · ${d}. ${FIN_TXT[v]}</p><p class="fin-note">${FIN_NOTE}</p></div>`;
  z.hidden = false; document.body.classList.add("lb-open"); const sel = z.querySelector('[aria-selected="true"]'); if (sel) sel.focus();
}
const FIN_NOTE = "Simulación ilustrativa. En la sectorizada, la máquina decide qué detalles brillan.";

/* ---------- Intenciones (portada) ---------- */
/* Carrusel 3D de categorías: la del centro adelante, dos a cada lado atrás */
const CF = { i: 0, built: false };
const CF_ICON = { // íconos lineales propios (24×24, trazo)
  pareja: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  familia: '<circle cx="8" cy="7" r="2.6"/><circle cx="16" cy="7" r="2.6"/><circle cx="12" cy="13.2" r="1.9"/><path d="M3.5 20v-2.5A4 4 0 0 1 7.5 13.5h1M20.5 20v-2.5a4 4 0 0 0-4-4h-1M8.8 20v-.8a3.2 3.2 0 0 1 6.4 0v.8"/>',
  mascotas: '<ellipse cx="12" cy="16" rx="4.2" ry="3.4"/><circle cx="6.2" cy="11" r="1.8"/><circle cx="17.8" cy="11" r="1.8"/><circle cx="9.4" cy="6.6" r="1.8"/><circle cx="14.6" cy="6.6" r="1.8"/>',
  futbol: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.6l3.6 2.6-1.4 4.2H9.8L8.4 10.2z"/><path d="M12 3.5v4.1M15.6 10.2l4.4-1.4M14.2 14.4l2.7 3.7M9.8 14.4l-2.7 3.7M8.4 10.2 4 8.8"/>',
  nombre: '<path d="M3 18.5 7.6 6h.8l4.6 12.5M4.8 14h6.4"/><path d="M20.5 11.6v6.9M20.5 13.8a2.9 2.9 0 1 0 0 2.5"/>',
  arte: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.9-.9 1.9-1.8 0-1.4-1.2-1.6-1.2-2.8 0-1 .8-1.7 1.9-1.7h2.2a3.7 3.7 0 0 0 3.7-3.7C20.5 6.6 16.7 3.5 12 3.5z"/><circle cx="7.6" cy="11.2" r="1.1"/><circle cx="10.2" cy="7.4" r="1.1"/><circle cx="14.8" cy="7.6" r="1.1"/>'
};
const svgI = (p, c) => `<svg class="${c || "ic"}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const CF_PERKS = [["Funda incluida", "El precio ya la incluye", '<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.6"/><rect x="9" y="5.2" width="3.6" height="4.6" rx="1.2"/><path d="M15.5 16.5l1.2 1.2 2.6-2.6" stroke-width="1.9"/>'],
  ["Vista previa", "Ves tu diseño en la funda", '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'],
  ["3 acabados UV", "Mate, sectorizada o full", '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>']];
const CF_ACC = { pareja: "#ffb38a", familia: "#ffd08a", mascotas: "#7fd6bd", futbol: "#8db6ff", nombre: "#f6a8c8", arte: "#c6a6ff" };
// Grupos: cada pasión es una pestaña; una entrada con g:"arte" se suma como variante de esa pestaña (hasta 10 en el carrusel)
const cfHead = it => it.g || it.id;
function cfBuild() {
  const box = $("#intents"); if (S.intent) CF.i = Math.max(0, INTENTS.findIndex(x => x.id === S.intent));
  const tabs = INTENTS.map((it, k) => [it, k]).filter(([it]) => !it.g);
  box.innerHTML = `<div class="cf-wrap"><div class="cf-glow" aria-hidden="true"></div><div class="cf-stage" aria-roledescription="carrusel" aria-label="Ideas de funda">${INTENTS.map((it, k) => `<button type="button" class="cf-card" data-intent="${it.id}" data-k="${k}" aria-label="${it.n}: ${it.d}"><span class="cf-in" style="animation-delay:${-k * .9}s"><img src="/fundas/img/flota-${it.id}.webp" alt="" draggable="false" ${k < 3 ? "" : 'loading="lazy"'} onerror="this.closest('.cf-card').hidden=true"></span></button>`).join("")}</div>
  <button type="button" class="cf-arr cf-prev" data-cf-step="-1" aria-label="Anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button><button type="button" class="cf-arr cf-next" data-cf-step="1" aria-label="Siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg></button></div>
  <div class="cf-dots" aria-label="Posición en el carrusel">${INTENTS.map((it, k) => `<button type="button" data-cf="${k}" data-dot aria-label="${k + 1} de ${INTENTS.length}: ${it.n}"></button>`).join("")}</div>
  <div class="cf-tabs" role="tablist" aria-label="Tipo de funda">${tabs.map(([it, k]) => `<button type="button" role="tab" data-cf="${k}" data-tab-g="${it.id}">${svgI(CF_ICON[it.id] || CF_ICON.arte)}<span>${it.n}</span></button>`).join("")}</div>
  <div class="cf-vars" hidden></div>
  <div class="cf-copy" aria-live="polite"><h3 class="cf-h"></h3><p class="cf-x"></p>
  <button type="button" class="btn cf-go" data-cf-go></button><p class="cf-next-step">Después elegís tu celular.</p></div>
  <ul class="cf-perks">${CF_PERKS.map(([t, d, p]) => `<li>${svgI(p)}<span><b>${t}</b><small>${d}</small></span></li>`).join("")}</ul>`;
  const st = box.querySelector(".cf-stage"), wrap = box.querySelector(".cf-wrap");
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const step = () => { const c = st.querySelector(".cf-card.cf-on") || st.querySelector(".cf-card"); return (c ? c.offsetWidth : 200) * 1.12; };
  // arrastre con dedo o mouse: sigue al puntero y encaja en la más cercana
  let drag = null;
  const supClick = () => { st.dataset.swiped = "1"; setTimeout(() => delete st.dataset.swiped, 80); };
  st.addEventListener("pointerdown", e => { if (e.button > 0) return; drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), dx: 0, moved: false, type: e.pointerType }; });
  st.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return; drag.dx = e.clientX - drag.x0;
    if (!drag.moved && Math.abs(drag.dx) > 8 && Math.abs(drag.dx) > Math.abs(e.clientY - drag.y0)) { drag.moved = true; st.classList.add("dragging"); try { st.setPointerCapture(e.pointerId); } catch (_) { } }
    if (drag.moved) cfLayout(CF.i - drag.dx / step());
  });
  const end = (e, cancel) => {
    if (!drag || (e && e.pointerId !== drag.id)) return; const d0 = drag; drag = null; st.classList.remove("dragging");
    if (!d0.moved) return; supClick();
    if (cancel) return cfLayout();
    const v = d0.dx / Math.max(1, performance.now() - d0.t0); // px/ms: un gesto rápido corto también avanza
    let off = Math.round(d0.dx / step()); if (!off && Math.abs(d0.dx) > 30 && Math.abs(v) > .35) off = d0.dx < 0 ? -1 : 1;
    cfGo(CF.i - Math.max(-3, Math.min(3, off)));
  };
  st.addEventListener("pointerup", e => end(e)); st.addEventListener("pointercancel", e => end(e, true)); st.addEventListener("lostpointercapture", e => { if (drag && drag.moved) end(e); });
  // mouse por arriba: un barrido horizontal mueve una posición (con umbral y pausa); quedarse a un costado avanza despacio
  const H = { x: null, acc: 0, cool: 0, side: 0, t: null, since: 0 };
  const stopSide = () => { clearInterval(H.t); H.t = null; H.side = 0; };
  st.addEventListener("pointerdown", () => { H.x = null; H.acc = 0; stopSide(); }, true);
  wrap.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || drag || e.buttons || reduce() || !matchMedia("(hover: hover)").matches) return;
    if (e.target.closest(".cf-arr")) { H.x = null; stopSide(); return; } // sobre las flechas manda el clic
    const r = st.getBoundingClientRect(), now = performance.now();
    if (H.x !== null && now > H.cool) { H.acc += e.clientX - H.x; const th = Math.max(110, r.width * .16); if (Math.abs(H.acc) > th) { cfGo(CF.i + (H.acc > 0 ? 1 : -1)); H.acc = 0; H.cool = now + 450; } }
    H.x = e.clientX; const rel = (e.clientX - r.left) / r.width, side = rel < .2 ? -1 : rel > .8 ? 1 : 0;
    if (side !== H.side) { stopSide(); H.side = side; if (side) { H.since = now; H.t = setInterval(() => { if (performance.now() - H.since > 900) cfGo(CF.i + H.side); }, 1300); } }
  });
  wrap.addEventListener("pointerleave", () => { H.x = null; H.acc = 0; stopSide(); });
  box.addEventListener("keydown", e => { if (e.target.closest("input,textarea")) return; const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); cfGo(CF.i + k); } if (e.key === "Home") cfGo(0); if (e.key === "End") cfGo(INTENTS.length - 1); });
  CF.built = true; addEventListener("resize", () => cfLayout());
}
function cfGo(k) { const n = INTENTS.length; CF.i = ((k % n) + n) % n; cfLayout(); }
function cfLayout(pos) {
  const n = INTENTS.length, p = pos === undefined ? CF.i : pos, nar = innerWidth < 600;
  const vis = innerWidth >= 1200 || document.documentElement.classList.contains("kiosk") ? 2 : 1; // 5 visibles en anchos grandes, 3 en el resto
  $$("#intents .cf-card").forEach(b => {
    let d = +b.dataset.k - p; d = ((d % n) + n) % n; if (d > n / 2) d -= n; const a = Math.abs(d), sg = Math.sign(d);
    const tx = a <= 1 ? a * 112 : a <= 2 ? 112 + (a - 1) * 108 : 220 + (a - 2) * 60;
    const ry = Math.min(a, 1) * 38 + Math.max(0, Math.min(a, 2) - 1) * 8, sc = 1 - Math.min(a, 2) * .1, tz = Math.min(a, 2.5) * (nar ? 110 : 150);
    b.style.transform = `translate(-50%,-50%) translateX(${sg * tx}%) translateZ(${-tz}px) rotateY(${-sg * ry}deg) scale(${sc})`;
    b.style.zIndex = String(100 - Math.round(a * 10)); b.style.opacity = String(a <= vis ? 1 : Math.max(0, 1 - (a - vis) * 2));
    b.style.filter = a > .05 ? `brightness(${1 - Math.min(a, 2) * .09}) saturate(${1 - Math.min(a, 2) * .1})` : "";
    const on = Math.round(a * 100) === 0 || (pos === undefined && a === 0);
    b.classList.toggle("cf-on", on); b.classList.toggle("on", S.intent === b.dataset.intent); b.tabIndex = +b.dataset.k === CF.i ? 0 : -1; b.style.pointerEvents = a > vis + .2 ? "none" : "";
    b.setAttribute("aria-hidden", String(a > vis + .2));
  });
  if (pos !== undefined) return; // durante el arrastre solo se mueve
  const it = INTENTS[CF.i], head = cfHead(it), grp = INTENTS.map((x, k) => [x, k]).filter(([x]) => cfHead(x) === head);
  $$("#intents [data-tab-g]").forEach(c => { const on = c.dataset.tabG === head; c.setAttribute("aria-selected", String(on)); c.setAttribute("aria-pressed", String(on)); c.tabIndex = on ? 0 : -1; });
  $$("#intents [data-dot]").forEach(c => c.setAttribute("aria-current", String(+c.dataset.cf === CF.i)));
  const vars = $("#intents .cf-vars"); if (vars) { vars.hidden = grp.length < 2; vars.innerHTML = grp.length < 2 ? "" : grp.map(([x, k]) => `<button type="button" data-cf="${k}" aria-pressed="${k === CF.i}">${!x.g && x.id === "arte" ? "Galería" : x.n}</button>`).join(""); }
  const go = $("#intents [data-cf-go]"); if (go) go.innerHTML = `${it.c} <span aria-hidden="true">→</span>`;
  const h = $("#intents .cf-h"), x = $("#intents .cf-x"); if (h) { h.textContent = it.h; x.textContent = it.x; }
  const w = $("#intents .cf-wrap"); if (w) w.style.setProperty("--acc", it.acc || CF_ACC[head] || "#c6a6ff");
}
function renderIntents() {
  if (!CF.built) cfBuild(); cfLayout();
  const it = INTENTS.find(i => i.id === S.intent), bar = $("#intentBar");
  bar.hidden = !it; if (it) bar.innerHTML = `Elegiste <b>${it.n}</b>. Ahora elegí tu celular y te abrimos esa plantilla. <button type="button" class="link" data-intent-clear>Quitar</button>`;
  if (!$("#finCompare").children.length) $("#finCompare").innerHTML = `<div class="acb-tabs" role="tablist" aria-label="Terminación">${FIN.map(([v, n], k) => `<button type="button" role="tab" data-acb-tab="${v}" aria-selected="${k === 0}">${n}</button>`).join("")}</div>
    <div class="acb-grid">${FIN.map(([v, n, d], k) => `<figure class="acb-item${k === 0 ? " on" : ""}" data-acb="${v}"><button type="button" class="acb-img" data-acb-zoom="${v}" aria-label="Ver ${n} más grande">${acbImg(v)}<span class="acb-zoom" aria-hidden="true">${svgI('<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5M10.5 8v5M8 10.5h5"/>')}</span></button><figcaption><b>${n}</b><span>${d}</span><small>${FIN_TXT[v]}</small></figcaption></figure>`).join("")}</div>`;
}
const designEmpty = () => !S.layers.length && S.bg === "none";
// capas que realmente se generan para la funda actual
function layerFiles() { return { blanco: !(S.caseType === "color" && S.caseColor === "#fbfbfb"), barniz: S.finish === "brillo" }; } // solo la laca full lleva capa; la sectorizada es automática en máquina
function ask(html, btns) {
  const md = $("#askModal"); $("#askBody").innerHTML = html; const acts = $("#askActs"); acts.innerHTML = "";
  btns.forEach(([t, cls, fn]) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn big " + (cls || ""); b.textContent = t; b.onclick = () => { md.hidden = true; fn && fn(); }; acts.appendChild(b); });
  md.hidden = false;
}
function intentAfterModel() {
  const it = INTENTS.find(i => i.id === S.intent); const box = $("#intentApply"); if (!it) { box.hidden = true; return; }
  if (designEmpty()) { S.intent = null; applyCombo(it); box.hidden = true; return; }
  // ya hay un diseño: no lo pisamos, ofrecemos aplicar la plantilla
  box.hidden = false; box.innerHTML = `<span>Tenés un diseño en curso. ¿Querés usar la plantilla <b>${it.n}</b>?</span><button type="button" class="btn" data-ia-yes>Usar ${it.n}</button><button type="button" class="link" data-ia-no>Seguir con mi diseño</button>`;
  $$("#tabs button").forEach(x => x.setAttribute("aria-selected", x.dataset.tab === "plantillas")); $$(".tab").forEach(t => t.hidden = t.id !== "tab-plantillas");
}

/* ---------- Tu nombre en varios diseños ---------- */
const PROPS = () => COMBOS.filter(c => c.dis && c.texts.some(t => NAME_SAMPLES.has(t.text))).concat(INTENTS.filter(i => i.id === "futbol"));
const DIS_IDS = new Map();
async function disLayer(f, m) {
  let id = DIS_IDS.get(f); if (!id || !IMGS.has(id)) { const blob = await (await fetch(`/fundas/img/${f}.webp`)).blob(); const it = await normalize(blob, true); id = uid(); IMGS.set(id, it); DIS_IDS.set(f, id); }
  const it = IMGS.get(id); return { id: uid(), type: "img", src: id, x: m.w / 2, y: m.h / 2, s: Math.max(m.w / it.img.width, m.h / it.img.height), rot: 0, fx: "none", cut: false, design: true };
}
let propsT, propsN = 0;
function renderProps() { clearTimeout(propsT); propsT = setTimeout(renderPropsNow, 250); }
async function renderPropsNow() {
  const m = model(), box = $("#props"); if (!m || !box) return; const n = ++propsN; const list = PROPS();
  const items = [];
  for (const c of list) {
    const L = []; try { if (c.dis) L.push(await disLayer(c.dis, m)); } catch (e) { }
    c.texts.forEach(t => L.push({ id: uid(), type: "text", text: NAME_SAMPLES.has(t.text) ? nameText(t.text, S.myName) : t.text, nm: NAME_SAMPLES.has(t.text) ? t.text : undefined, font: t.font, w: t.w, size: t.size, color: t.color, stroke: t.stroke, x: m.w / 2, y: m.h * t.y, rot: t.rot }));
    items.push({ c, L });
  }
  await fontsReady(items.flatMap(i => i.L)); items.forEach(i => i.L.forEach(l => l.nm && fitText(l, m)));
  if (n !== propsN) return;
  box.innerHTML = ""; const H = 150, k = H / (m.h + 8);
  items.forEach(({ c, L }, i) => {
    const b = document.createElement("button"); b.type = "button"; b.dataset.prop = i; const cv2 = document.createElement("canvas"); cv2.width = Math.round((m.w + 8) * k * 2); cv2.height = H * 2;
    const it = Object.assign(currentItem(), { layers: L, bg: c.bg || "none", finish: S.finish });
    const sv = V; V = { k: k * 2, ox: 4 * k * 2, oy: 4 * k * 2, dpr: 1 }; try { withItem(it, () => draw(cv2)); } finally { V = sv; }
    b.appendChild(cv2); const sp = document.createElement("span"); sp.textContent = c.n; b.appendChild(sp); box.appendChild(b);
  });
  box.onclick = e => { const b = e.target.closest("[data-prop]"); if (b) applyCombo(items[+b.dataset.prop].c); };
}
// achica los nombres largos para que entren en la funda (nunca agranda por encima del tamaño del diseño)
const MEAS = document.createElement("canvas").getContext("2d");
function fitText(l, m) {
  if (l.size0 === undefined) l.size0 = l.size;
  const lines = String(l.text).split("\n"); MEAS.font = `${l.w || 800} ${l.size0}px "${l.font}"`;
  const wMax = Math.max(...lines.map(t => MEAS.measureText(t).width)) || 1;
  const vertical = Math.abs(Math.round((l.rot || 0) / 90)) % 2 === 1, lim = (vertical ? m.h * .78 : m.w * .86);
  l.size = Math.min(l.size0, l.size0 * lim / wMax);
}
async function fitNames(layers, m) { const L = layers.filter(l => l.type === "text" && l.nm); if (!L.length) return; await fontsReady(L); L.forEach(l => fitText(l, m)); }
function setMyName(v) {
  S.myName = v; let ch = false;
  S.layers.forEach(l => { if (l.type === "text" && l.nm) { l.text = nameText(l.nm, v); ch = true; } });
  if (ch) { const m = model(); fitNames(S.layers, m).then(() => draw()); draw(); } renderProps(); save();
}

/* ---------- Modo kiosco táctil (sesión privada) ---------- */
const KIOSK = (() => { try { const q = new URLSearchParams(location.search).get("modo"); if (q === "kiosco") sessionStorage.setItem("te-kiosco", "1"); if (q === "casa") sessionStorage.removeItem("te-kiosco"); return sessionStorage.getItem("te-kiosco") === "1"; } catch (e) { return false; } })();
const K_IDLE = 120, K_WARN = 25, K_DONE = 60;
let kIdle = 0, kTimer = null, kMode = null;
function kReset() { PEND = null; try { if (KX) fetch(CFG.drive, { method: "POST", body: JSON.stringify({ op: "k_del", s: KX.s, kt: KX.kt }), keepalive: true, credentials: "omit" }); } catch (e) { } location.replace(location.pathname + "?modo=kiosco"); }
function kAsk(html, mode, secs) {
  kMode = mode; const md = $("#kModal"); md.hidden = false; let t = secs;
  const paint = () => { $("#kBody").innerHTML = html.replace("{t}", t); }; paint();
  clearInterval(kAsk.iv); kAsk.iv = setInterval(() => { t--; if (t <= 0) { clearInterval(kAsk.iv); kReset(); } else paint(); }, 1000);
}
function kClose() { clearInterval(kAsk.iv); $("#kModal").hidden = true; kMode = null; kIdle = 0; }
function kInit() {
  document.documentElement.classList.add("kiosk");
  const logo = $(".logo"); if (logo) { logo.removeAttribute("href"); logo.setAttribute("aria-disabled", "true"); }
  ["pointerdown", "keydown", "input", "wheel"].forEach(ev => addEventListener(ev, () => { if (!kMode) kIdle = 0; }, { passive: true, capture: true }));
  kTimer = setInterval(() => { if (kMode) return; kIdle++; const busy = S.step > 1 || S.layers.length || S.cart.length; if (kIdle >= (busy ? K_IDLE : K_IDLE * 2)) kAsk(`<h3>¿Seguís ahí?</h3><p>Por tu privacidad, en <b>{t}</b> segundos borramos el diseño y la pantalla vuelve a empezar.</p>`, "idle", K_WARN); }, 1000);
  $("#kNo").onclick = kClose; $("#kYes").onclick = kReset;
  $("#kReset").onclick = () => kAsk(`<h3>¿Empezar de nuevo?</h3><p>Se borra el diseño de esta pantalla. Se reinicia sola en <b>{t}</b> segundos.</p>`, "reset", 15);
  const f = $("#file"); f.disabled = true; f.removeAttribute("accept"); const fl = f.closest("label"); if (fl) { fl.hidden = true; fl.setAttribute("aria-hidden", "true"); fl.onclick = e => { e.preventDefault(); kPhoneAsk(); }; }
  $("#kPhone").onclick = kPhoneAsk;
  $("#fPhoneLbl").textContent = "Tu WhatsApp (para avisarte)"; $("#fPhone").required = true;
}
function kHandoff() {
  const u = new URL(location.origin + location.pathname); u.searchParams.set("modo", "casa");
  const m = model(), it = INTENTS.find(i => i.id === (S.intent || S.cat));
  if (m) u.searchParams.set("m", m.id); if (it) u.searchParams.set("i", it.id);
  const lleva = [m ? `tu <b>${m.name}</b>` : "", it ? `la idea <b>${it.n}</b>` : ""].filter(Boolean).join(" y ");
  const hay = !designEmpty() || S.cart.length;
  kAsk(`<h3>Seguí en tu celular</h3><p>Escaneá el código con la cámara. <b>En tu celu empezás un diseño nuevo</b> y subís tus fotos desde ahí${lleva ? `; ya te dejamos elegido ${lleva}` : ""}.</p>${hay ? `<p class="fine">Por tu privacidad, lo que diseñaste en esta pantalla no se pasa al celu.</p>` : ""}${qrSVG(u.href)}<p class="fine">Si querés seguir acá, tocá <b>Seguir</b>. Si no tocás nada, en <b>{t}</b> segundos esta pantalla ${hay ? "borra el diseño y " : ""}vuelve a empezar.</p>`, "phone", 90);
}
/* ---------- Pasar fotos del celu a la pantalla (buzón efímero cifrado) ----------
   La pantalla crea una sesión aleatoria y una clave AES-256-GCM que solo viaja en el QR (fragmento #, nunca al servidor).
   El celu sube las fotos ya cifradas al Apps Script (CacheService, 10 min); la pantalla las baja, se borran del buzón
   y recién se muestran si el cliente acepta. Nada va al Drive de pedidos hasta aprobar el pedido. */
const b64u = buf => { let s = ""; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const ub64u = t => { t = t.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; const b = atob(t), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const kxCall = o => fetch(CFG.drive, { method: "POST", body: JSON.stringify(o), credentials: "omit", referrerPolicy: "no-referrer" }).then(r => r.json());
let KX = null; const KTRAY = [];
function kPhoneAsk() { if (!CFG.drive) return kHandoff(); kxOpen(); }
async function kxOpen() {
  kxClose(true); const s = b64u(crypto.getRandomValues(new Uint8Array(16))), kt = b64u(crypto.getRandomValues(new Uint8Array(32)));
  const x = KX = { s, kt, st: "init", got: new Map(), blobs: [], born: Date.now(), since: Date.now(), exp: Date.now() + 600e3, timer: null, slot: pendingSlot, rep: pendingReplace };
  kxAct = Date.now(); x.wd = setInterval(kxWatch, 1000);
  pendingSlot = pendingReplace = null; kMode = "xfer"; $("#xModal").hidden = false; kxPaint("Generando un código privado…");
  try {
    x.key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
    const raw = b64u(await crypto.subtle.exportKey("raw", x.key));
    const r = await kxCall({ op: "k_open", s, kt }); if (KX !== x) return; if (!r.ok) throw new Error(r.error);
    x.exp = Date.now() + (r.ttl || 600) * 1000; x.url = `${location.origin}/fundas/subir.html#s=${s}&k=${raw}`; x.st = "open"; x.since = Date.now(); // ruta absoluta: sirve con /fundas, /fundas/ o /fundas/index.html
    kxPaint(); x.timer = setInterval(() => kxPoll(x), 1500); x.tick = setInterval(() => kxPaint(), 1000);
  } catch (e) { if (KX === x) { kxSet("error"); kxPaint("No pudimos crear el código. Probá de nuevo o seguí en tu celu.", true); } }
}
/* Vigilancia independiente: nada queda abierto si la persona se va.
   Máximo absoluto 10 min desde el QR; 60 s sin tocar en consentimiento, error o aviso de cancelación. */
const KX_MAX = 600e3, KX_QUIET = 60e3; let kxAct = 0;
function kxSet(st) { const x = KX; if (x) { x.st = st; x.since = Date.now(); } }
function kxExpired(x) { const now = Date.now(); if (now - x.born >= KX_MAX) return "max"; if ((x.st === "consent" || x.st === "init" || x.st === "error" || x.st === "done") && now - Math.max(x.since, kxAct) >= KX_QUIET) return "quiet"; return ""; }
function kxWatch() {
  const x = KX; if (!x) return; const why = kxExpired(x); if (!why) return;
  if (x.got.size || x.st === "consent" || x.st === "claimed") { kxClose(); kReset(); return; } // hubo fotos o un celu conectado: se borra todo
  kxClose(); toast(why === "max" ? "El código para pasar fotos venció (dura 10 minutos). Tocá «Usar mis fotos» para generar otro." : "Cerramos el pase de fotos por inactividad.", 4500);
}
["pointerdown", "keydown"].forEach(ev => addEventListener(ev, () => { if (KX) kxAct = Date.now(); }, { passive: true, capture: true }));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") kxWatch(); });
function kxPaint(msg, err) {
  const x = KX; if (!x || x.st === "consent") return; const t = Math.max(0, Math.round((x.exp - Date.now()) / 1000));
  if (t <= 0 && x.st !== "done" && x.st !== "init" && x.st !== "error") { kxClose(); return toast("El código para pasar fotos venció (dura 10 minutos). Tocá «Usar mis fotos» para generar otro.", 4500); }
  const n = x.got.size, pend = x.total ? x.total - n : 0;
  const estado = msg || (x.st === "open" ? "Esperando que escanees el código…" : x.st === "claimed" ? (n || pend ? `Recibiendo tus fotos… ${n} lista${n === 1 ? "" : "s"}${pend > 0 ? `, faltan ${pend}` : ""}` : "Celu conectado ✓ Elegí tus fotos en el celu.") : "");
  const tt = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, key = [x.st, !!x.url, n > 0, !!err].join("|");
  if (x.painted === key) { $("#xBody .x-st").textContent = estado; $("#xT").textContent = tt; const vb = $("#xActs [data-ver]"); if (vb) vb.textContent = `Ver mis fotos (${n})`; return; }
  x.painted = key; // se redibuja solo al cambiar de etapa (el QR no parpadea)
  $("#xBody").innerHTML = `<h3>Pasá tus fotos desde tu celu</h3><p>Escaneá con la cámara, elegí una o varias fotos y aparecen acá, en tu diseño. Sin cuenta ni app.</p>
    ${x.url && x.st !== "claimed" ? qrSVG(x.url) : x.st === "claimed" ? `<div class="x-ok">📱 ✓</div>` : `<div class="qr x-wait"></div>`}
    <p class="x-st${err ? " bad" : ""}" aria-live="polite"></p>
    <p class="fine">Código privado de un solo uso · vence en <b id="xT">${tt}</b> · las fotos viajan cifradas y se borran al terminar.</p>`;
  $("#xBody .x-st").textContent = estado;
  $("#xActs").innerHTML = ""; const acts = [];
  if (n) acts.push([`Ver mis fotos (${n})`, "", kxConsent, 1]);
  acts.push(["Cancelar", "alt", () => kxClose()]);
  acts.push(["Prefiero seguir todo en mi celu", "link", () => { kxClose(); kHandoff(); }]);
  acts.forEach(([t2, cls, fn, ver]) => { const b = document.createElement("button"); b.type = "button"; b.className = cls === "link" ? "link" : "btn big " + cls; b.textContent = t2; b.onclick = fn; if (ver) b.dataset.ver = 1; $("#xActs").appendChild(b); });
}
function kxMsg(h, p, btns) { $("#xBody").innerHTML = `<h3>${h}</h3><p>${p}</p>`; $("#xActs").innerHTML = ""; btns.forEach(([t, cls, fn]) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn big " + cls; b.textContent = t; b.onclick = fn; $("#xActs").appendChild(b); }); }
async function kxPoll(x) {
  if (KX !== x || x.busy || x.st === "consent") return; x.busy = true;
  try {
    const r = await kxCall({ op: "k_poll", s: x.s, kt: x.kt }); if (KX !== x) return;
    if (!r.ok) { if (r.error === "vencida") { x.exp = 0; kxPaint(); } return; }
    if (r.st === "closed") { x.got.clear(); kxEnd(); kxSet("done"); return kxMsg("Se canceló desde el celu", "Borramos las fotos. No se muestra nada en esta pantalla.", [["Cerrar", "", () => kxClose()]]); }
    if (r.st === "claimed" && x.st === "open") kxSet("claimed");
    x.total = r.fotos.length + x.got.size - r.fotos.filter(f => x.got.has(f.i)).length;
    for (const f of r.fotos) { // bajar y descifrar ya (se borra del buzón), pero NO mostrar hasta el consentimiento
      if (x.got.has(f.i) || KX !== x) continue;
      const g = await kxCall({ op: "k_get", s: x.s, kt: x.kt, i: f.i }); if (KX !== x) return; if (!g.ok) continue;
      const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: ub64u(g.iv) }, x.key, ub64u(g.d)));
      const type = plain[0] === 80 ? "image/png" : "image/jpeg"; x.got.set(f.i, new Blob([plain.subarray(1)], { type }));
    }
    kxPaint(); if (r.fin && x.got.size && x.got.size >= r.fotos.length) kxConsent();
  } catch (e) { } finally { x.busy = false; }
}
function kxConsent() {
  const x = KX; if (!x || !x.got.size) return; kxSet("consent"); kxAct = 0; const n = x.got.size;
  kxMsg(`Llegaron ${n} foto${n === 1 ? "" : "s"} de tu celu`, "¿Las mostramos en esta pantalla para seguir diseñando?", [[`Sí, mostrar`, "", kxAccept], ["No, descartar", "alt", () => { kxClose(); toast("Descartamos las fotos."); }]]);
}
async function kxAccept() {
  const x = KX; if (!x) return; if (kxExpired(x)) return kxWatch(); // controla la hora también al aceptar
  const blobs = [...x.got.values()]; const slot0 = x.slot, rep0 = x.rep; kxClose(); toast("Sumando tus fotos…", 1500);
  const its = []; for (const b of blobs) { try { its.push(await normalize(b)); } catch (e) { } }
  if (!its.length) return toast("No pudimos abrir esas fotos.");
  let k = 0; const slots = () => S.layers.filter(l => l.type === "slot").length;
  if (rep0 && S.layers.some(l => l.id === rep0 && l.type === "img")) { pendingReplace = rep0; addImageLayer(its[k++], uid()); }
  if (k < its.length && slot0 && S.layers.some(l => l.id === slot0 && l.type === "slot")) { pendingSlot = slot0; addImageLayer(its[k++], uid()); }
  while (k < its.length && slots()) addImageLayer(its[k++], uid()); // rellena los recuadros vacíos en orden
  if (k === 0 && its.length === 1) addImageLayer(its[k++], uid()); // sin recuadros: una sola foto va directo a la funda
  for (; k < its.length; k++) { const id = uid(); IMGS.set(id, its[k]); KTRAY.push(id); } // el resto queda en la bandeja
  renderTray(); draw();
  toast(KTRAY.length ? "Listo. Tus otras fotos quedaron en «Tus fotos»: tocá una para sumarla." : "¡Listo! Ya están en tu funda.", 3800);
}
function renderTray() {
  const box = $("#kTray"); if (!box) return; box.hidden = !KTRAY.length;
  box.innerHTML = KTRAY.length ? `<b>Tus fotos</b> <span class="fine">tocá para sumarla a la funda</span><div class="k-tray">${KTRAY.map(id => `<button type="button" data-tray="${id}"><img alt="Foto" src="${URL.createObjectURL(IMGS.get(id).blob)}"></button>`).join("")}</div>` : "";
}
function kxEnd() { const x = KX; if (!x) return; clearInterval(x.timer); clearInterval(x.tick); kxSet("done"); kxCall({ op: "k_del", s: x.s, kt: x.kt }).catch(() => { }); }
function kxClose(silent) { const x = KX; if (x) { clearInterval(x.wd); kxEnd(); x.got.clear(); KX = null; } if (!silent) { $("#xModal").hidden = true; kMode = null; kIdle = 0; } }
function qrSVG(text) { try { const q = qrcode(0, "M"); q.addData(text); q.make(); return `<div class="qr">${q.createSvgTag({ cellSize: 6, margin: 2, scalable: true })}</div>`; } catch (e) { return `<p>${text}</p>`; } }

/* ---------- Arranque ---------- */
async function init() {
  const had = await restore();
  const p1 = unitPrice(1), p2 = unitPrice(2);
  $("#hReg").textContent = money(p1.regular); $("#hLista").textContent = money(p1.lista); $("#hEf").textContent = money(p1.ef); $("#hPromo").textContent = money(p2.ef * 2);
  const save2 = p1.ef * 2 - p2.ef * 2; // valores reales desde CFG.escalas
  $("#hSave").textContent = money(save2); $("#pSave").textContent = money(save2); $("#pTot").textContent = money(p2.ef * 2); $("#pEach").textContent = money(p2.ef); $("#pReg").textContent = money(p1.ef * 2);
  $$(".ctaPrice").forEach(e => e.textContent = money(p1.ef));
  if (KIOSK) kInit();
  if (!CFG.ia) { const t = $('[data-tab="ia"]'); if (t) t.remove(); const p = $("#tab-ia"); if (p) p.remove(); }
  renderBrands(); renderModels(); renderOptions(); renderIntents(); if (CFG.ia) renderAI();
  $("#myName").value = S.myName || ""; $("#myName").addEventListener("input", e => setMyName(e.target.value));
  $("#intents").addEventListener("click", e => {
    const st = e.target.closest("[data-cf-step]"); if (st) return cfGo(CF.i + +st.dataset.cfStep);
    const ch = e.target.closest("[data-cf]"); if (ch) return cfGo(+ch.dataset.cf);
    if (e.target.closest(".cf-stage[data-swiped]")) return;
    const goB = e.target.closest("[data-cf-go]"), b = e.target.closest("[data-intent]"); if (!b && !goB) return;
    const k = goB ? CF.i : +b.dataset.k, centro = k === CF.i;
    S.intent = INTENTS[k].id; CF.i = k; save(); renderIntents(); track("CustomizeProduct", { content_name: "intent_" + S.intent });
    if (centro) $("#elegir").scrollIntoView({ behavior: "smooth" }); // la de costado viene al frente; la del frente (o el botón) sigue al celular
  });
  $("#intentBar").addEventListener("click", e => { if (e.target.closest("[data-intent-clear]")) { S.intent = null; save(); renderIntents(); } });
  $("#intentApply").addEventListener("click", e => { const it = INTENTS.find(i => i.id === S.intent); if (e.target.closest("[data-ia-yes]") && it) { S.intent = null; $("#intentApply").hidden = true; applyCombo(it); toast("Si querés volver a tu diseño anterior, tocá ↶", 3000); } if (e.target.closest("[data-ia-no]")) { S.intent = null; $("#intentApply").hidden = true; save(); renderIntents(); } });
  if (CFG.ia) {
    $("#aiStyles").addEventListener("click", e => { const b = e.target.closest("[data-sty]"); if (!b) return; S.aiStyle = b.dataset.sty; renderAI(); renderTools(); save(); });
    $("#aiGo").onclick = aiCreate;
    $$("#aiIdeas button").forEach(b => b.onclick = () => { $("#aiPrompt").value = b.textContent; });
  }
  if (S.qty < 1) S.qty = 1;
  // Paso 1
  $("#brands").addEventListener("click", e => { const b = e.target.closest("[data-b]"); if (!b) return; S.brand = b.dataset.b; $("#q").value = ""; renderModels.all = false; renderBrands(); renderModels(); });
  $("#q").addEventListener("input", renderModels);
  $("#q").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); if (renderModels.top) { const b = $(`#models [data-m="${renderModels.top}"]`); if (b) b.click(); } else { const f = $("#models [data-m]"); if (f) f.focus(); } } if (e.key === "Escape") { $("#q").value = ""; renderModels(); } });
  $("#qClear").addEventListener("click", () => { $("#q").value = ""; renderModels(); $("#q").focus(); });
  $("#msHint").addEventListener("click", e => { const b = e.target.closest("[data-qex]"); if (!b) return; $("#q").value = b.dataset.qex; renderModels(); $("#q").focus(); });
  $(".m-help [data-consult]").addEventListener("click", mConsult);
  $("#models").addEventListener("click", e => { if (e.target.closest("[data-all]")) { renderModels.all = true; renderModels(); return; } const b = e.target.closest("[data-m]"); if (!b) return; const prev = S.model; S.model = b.dataset.m; if (prev && prev !== S.model) S.layers.forEach(l => { const m = model(); l.x = Math.min(l.x, m.w); l.y = Math.min(l.y, m.h); }); track("ViewContent", { content_name: model().name }); $("#modelName").textContent = model().name; go(2); intentAfterModel(); renderProps(); });
  // Paso 2
  const c = cv();
  c.addEventListener("pointerdown", pdown); c.addEventListener("pointermove", pmove); c.addEventListener("pointerup", pup); c.addEventListener("pointercancel", pup); c.addEventListener("wheel", wheel, { passive: false });
  c.addEventListener("click", e => { const h = hit(toMM(e)); if (h && h.type === "slot") { if (KIOSK) { pendingSlot = h.id; return kPhoneAsk(); } pendingSlot = h.id; $("#file").click(); } });
  $("#file").addEventListener("change", async e => {
    const f = e.target.files[0]; e.target.value = ""; if (!f || KIOSK) return;
    if (f.size > 30e6) return toast("La foto pesa más de 30 MB. Elegí una más liviana.");
    toast("Preparando tu foto…", 1500);
    try { addImageLayer(await normalize(f), uid()); } catch (err) { toast("No pudimos abrir esa imagen. Probá con otra (JPG o PNG)."); }
  });
  $("#addText").onclick = () => addText();
  $("#kTray").addEventListener("click", e => { const b = e.target.closest("[data-tray]"); if (!b) return; const id = b.dataset.tray, i = KTRAY.indexOf(id); if (i < 0) return; KTRAY.splice(i, 1); addImageLayer(IMGS.get(id), id); renderTray(); });
  $("#undo").onclick = undo; $("#redo").onclick = redo; updUndo();
  $("#tpls").addEventListener("click", e => { const b = e.target.closest("[data-tpl]"); if (b) applyTemplate(b.dataset.tpl); });
  $("#tabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (!b) return; $$("#tabs button").forEach(x => x.setAttribute("aria-selected", x === b)); $$(".tab").forEach(t => t.hidden = t.id !== "tab-" + b.dataset.tab); });
  $("#bgs").addEventListener("click", e => { const b = e.target.closest("[data-bg]"); if (!b) return; snap(); S.bg = b.dataset.bg; renderOptions(); draw(); save(); });
  $("#designs").addEventListener("click", async e => {
    const b = e.target.closest("[data-dis]"); if (!b) return; toast("Cargando diseño…", 1200);
    try { snap(); pendingSlot = null; const l = await loadDesign(b.dataset.dis); S.sel = l.id; renderTools(); draw(); save(); }
    catch (err) { toast("No pudimos cargar ese diseño."); }
  });
  $("#combos").addEventListener("click", e => { const b = e.target.closest("[data-combo]"); if (b) applyCombo(COMBOS[+b.dataset.combo]); });
  $("#stickers").addEventListener("click", e => { const b = e.target.closest("[data-st]"); if (b) addSticker(b.dataset.st); const bi = e.target.closest("[data-sti]"); if (bi) addStickerImg(bi.dataset.sti); });
  $("#caseOpts").addEventListener("click", e => { const b = e.target.closest("[data-case]"); if (!b) return; S.caseType = b.dataset.case; renderOptions(); draw(); save(); });
  $("#caseColors").addEventListener("click", e => { const b = e.target.closest("[data-cc]"); if (!b) return; S.caseColor = b.dataset.cc; renderOptions(); draw(); save(); });
  document.addEventListener("click", e => {
    const z = e.target.closest("[data-acb-zoom]"); if (z) { e.preventDefault(); e.stopPropagation(); return acbZoom(z.dataset.acbZoom); }
    const t = e.target.closest("[data-acb-tab]"); if (t) { const v = t.dataset.acbTab, box = t.closest("#finCompare"); box.querySelectorAll("[data-acb-tab]").forEach(x => x.setAttribute("aria-selected", String(x === t))); box.querySelectorAll(".acb-item").forEach(x => x.classList.toggle("on", x.dataset.acb === v)); }
  }, true);
  document.addEventListener("keydown", e => { const z = e.target.closest && e.target.closest(".acb-zoom[data-acb-zoom]"); if (z && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); acbZoom(z.dataset.acbZoom); } });
  $("#finOpts").addEventListener("click", e => { const b = e.target.closest("[data-fin]"); if (!b) return; S.finish = b.dataset.fin; renderOptions(); draw(); save(); renderProps(); });
  $("#layerTools").addEventListener("click", onTools); $("#layerTools").addEventListener("input", onTools);
  $$(".toQuote").forEach(b => b.onclick = () => go(3));
  $("#quality").addEventListener("click", e => { if (e.target.closest("[data-q=mejora]")) { S.mejora = true; renderQuality(); save(); toast("Listo: la mejoramos en Team antes de imprimir"); } });
  $("#upMore").onclick = () => { newDesign(true); toast("¡Bien! Diseñá tu segunda funda. Si es para otro celular, cambiá el modelo arriba.", 3800); go(2); };
  $("#upSame").onclick = () => { S.qty += 1; renderPrices(); save(); toast("Sumamos otra igual: 2 fundas por " + money(unitPrice().ef * totalQty())); };
  $("#cartList").addEventListener("click", e => { const d = e.target.closest("[data-cdel]"), ed = e.target.closest("[data-cedit]"); if (d) { S.cart.splice(+d.dataset.cdel, 1); renderPrices(); save(); } if (ed) { const i = +ed.dataset.cedit; const it = S.cart[i]; S.cart[i] = currentItem(); loadItem(it); save(); go(2); } });
  $("#order").addEventListener("input", () => { S.name = $("#fName").value; S.phone = $("#fPhone").value; S.note = $("#fNote").value; S.mejora = $("#fMejora").checked; save(); });
  addEventListener("popstate", () => { const w = new URLSearchParams(location.search).get("paso"); go({ diseno: 2, pedido: 3 }[w] || 1, true); });
  $("#changeModel").onclick = () => go(1);
  $$(".steps li").forEach(li => li.addEventListener("click", () => go(+li.dataset.step)));
  addEventListener("resize", () => { if (S.step === 2) { fitCanvas(); draw(); } });
  document.fonts && document.fonts.ready.then(() => S.step === 2 && draw());
  addEventListener("keydown", e => { if (S.step === 2 && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; } if (S.step !== 2 || !S.sel || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; const l = sel(); const d = e.shiftKey ? 5 : 1; if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); delSel(); } else if (e.key.startsWith("Arrow")) { e.preventDefault(); if (e.key === "ArrowLeft") l.x -= d; if (e.key === "ArrowRight") l.x += d; if (e.key === "ArrowUp") l.y -= d; if (e.key === "ArrowDown") l.y += d; draw(); save(); } });
  // Paso 3
  $("#qMinus").onclick = () => { S.qty = Math.max(1, S.qty - 1); renderPrices(); save(); };
  $("#qPlus").onclick = () => { S.qty = Math.min(50, S.qty + 1); renderPrices(); save(); };
  $("#qty").addEventListener("change", e => { S.qty = Math.min(50, Math.max(1, parseInt(e.target.value) || 1)); renderPrices(); save(); });
  $("#envio").addEventListener("change", e => { S.envio = e.target.value; save(); });
  $("#order").addEventListener("submit", sendOrder);
  const okUpd = () => { $("#send").disabled = !($("#ok1").checked && $("#ok2").checked); }; $("#ok1").onchange = okUpd; $("#ok2").onchange = okUpd;
  $("#editAgain").onclick = () => { $("#ok1").checked = $("#ok2").checked = false; $("#send").disabled = true; go(2); };
  $("#newCase").onclick = () => { Object.assign(S, { cart: [], model: null, layers: [], bg: "none", sel: null, qty: 1, caseType: "transparente", caseColor: "#141217", finish: "brillo", mejora: false, note: "", _dpi: null, intent: null, cat: null }); HIST.length = 0; REDO.length = 0; pendingSlot = null; updUndo(); renderOptions(); renderModels(); go(1); };
  const want = new URLSearchParams(location.search).get("paso");
  // Pase desde el kiosco: solo modelo e intención validados (sin datos personales)
  let hand = null;
  if (!KIOSK) { const q = new URLSearchParams(location.search), qm = q.get("m"), qi = q.get("i");
    const vm = qm && M.find(x => x.id === qm) ? qm : null, vi = qi && INTENTS.some(x => x.id === qi) ? qi : null;
    if (qm || qi) { const u = new URL(location.href); ["m", "i", "modo"].forEach(k => u.searchParams.delete(k)); history.replaceState(null, "", u.href); }
    if (vm || vi) { hand = { kept: had && !designEmpty() }; if (vi) S.intent = vi; if (vm && !hand.kept) S.model = vm; } }
  if (S.model) $("#modelName").textContent = model().name;
  go(had && S.model && want ? { diseno: 2, pedido: 3 }[want] || 1 : 1);
  if (hand) { renderIntents(); if (S.model) { $("#modelName").textContent = model().name; go(2); intentAfterModel(); toast(hand.kept ? "Tenés un diseño guardado en este celu: lo dejamos como estaba." : "Listo: seguí acá con tus fotos. Tocá el recuadro o «Subir foto».", 4200); } }
  else if (had && S.model && S.layers.length && !want) toast("Recuperamos tu diseño guardado. Tocá Diseño para seguir.", 3500);
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();
