/* Kiosco de fundas Team Electronic · editor, cotizador y pedido */
(() => {
"use strict";

/* ---------- Configuración comercial ---------- */
const CFG = {
  wa: "5493462591003",
  descEfectivo: 0.10,      // lista = efectivo / (1 - 10%)
  // Martin 28/12: precios EN EFECTIVO por funda (incluye la funda): 1 = $30.000; promo 2 por $50.000 ($25.000 c/u, también desde 3)
  escalas: [[1, 30000], [2, 25000]], // [desde cantidad, precio efectivo c/u]
  pxmm: 12,                // archivo de impresión: 12 px por mm (~305 DPI)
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
const FONTS = [["Montserrat", "800"], ["Pacifico", "400"], ["Bebas Neue", "400"], ["Permanent Marker", "400"], ["Playfair Display", "700"], ["Nunito", "800"]];
const DESIGNS = [["dis-marmol", "Mármol"], ["dis-flores", "Flores"], ["dis-galaxia", "Galaxia"], ["dis-mariposas", "Mariposas"], ["dis-ondas", "Ondas"], ["dis-tropical", "Tropical"], ["dis-cuadros", "Retro 70"], ["dis-acuarela", "Acuarela"]];
const BGS = ["none", "#ffffff", "#000000", "#4F378B", "#CABFD9", "#F59F49", "#E8445A", "#2E86DE", "#1DD1A1", "#FFD32A", "lg:#4F378B:#F59F49", "lg:#22112D:#9C5CE7", "lg:#FF9A9E:#FAD0C4", "lg:#00C6FF:#0072FF"];
const STICKERS = ["❤️", "⭐", "✨", "🔥", "🌸", "🦋", "⚽", "🎮", "🐶", "🐱", "🌈", "👑", "💜", "😎", "🍀", "🎵"];
const CASES = [["transparente", "Transparente", "Combina con el color de tu celu. Imprimimos blanco debajo para que los colores no se laven."], ["color", "De color", "Elegí el color de la funda para combinar, o cubrila con un fondo impreso."]];
const CASE_COLORS = [["#141217", "Negra"], ["#fbfbfb", "Blanca"], ["#4F378B", "Violeta"], ["#CABFD9", "Lila"], ["#F6B8C8", "Rosa"], ["#E8445A", "Roja"], ["#9CC9E8", "Celeste"], ["#1F3A68", "Azul"], ["#A7D7B5", "Verde agua"], ["#2F5D45", "Verde"], ["#F3E1C7", "Arena"]];
const FIN = [["mate", "Sin barniz", "Terminación lisa."], ["brillo", "Brillo total", "Laca brillante sobre todo el diseño."], ["sector", "Brillo en detalles", "Laca solo en textos y stickers: efecto relieve al tacto."]];

const STYLE_N = { acuarela: "acuarela", anime: "anime", cartoon3d: "dibujo 3D", popart: "pop art", minimal: "minimalista", foto: "foto realista", floral: "floral", graffiti: "graffiti", retro: "retro 80s" };
let S = { aiStyle: "acuarela", step: 1, brand: "apple", model: null, caseType: "transparente", caseColor: "#141217", finish: "brillo", bg: "none", layers: [], sel: null, qty: 1, envio: "retiro", name: "", phone: "", note: "", mejora: false };
const IMGS = new Map(); // id -> {img: HTMLImageElement|Canvas, blob}

/* ---------- Persistencia (IndexedDB) ---------- */
const DB = { db: null };
function idb() { return new Promise(res => { if (DB.db) return res(DB.db); try { const r = indexedDB.open("te-fundas", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(DB.db = r.result); r.onerror = () => res(null); } catch (e) { res(null); } }); }
async function kvSet(k, v) { const d = await idb(); if (!d) return; return new Promise(r => { const t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = r; t.onerror = r; }); }
async function kvGet(k) { const d = await idb(); if (!d) return null; return new Promise(r => { const q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); }
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { const st = JSON.parse(JSON.stringify(S)); const blobs = {}; S.layers.forEach(l => { if (l.type === "img" && IMGS.get(l.src)) blobs[l.src] = IMGS.get(l.src).blob; }); kvSet("state", { st, blobs, t: Date.now() }); }, 400); }
async function restore() {
  const d = await kvGet("state"); if (!d || !d.st) return false;
  for (const [id, blob] of Object.entries(d.blobs || {})) { try { IMGS.set(id, { img: await blobToImg(blob), blob }); } catch (e) { } }
  S = Object.assign(S, d.st); S.layers = S.layers.filter(l => l.type !== "img" || IMGS.has(l.src)); S.sel = null;
  if (S.model && !M.find(m => m.id === S.model)) S.model = null;
  return true;
}

/* ---------- Imágenes ---------- */
function blobToImg(blob) { return new Promise((res, rej) => { const u = URL.createObjectURL(blob); const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; }); }
async function normalize(file) {
  // decodifica respetando la rotación EXIF y limita a 16 MP
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { bmp = await blobToImg(file); }
  const w = bmp.width, h = bmp.height, k = Math.min(1, Math.sqrt(16e6 / (w * h)));
  const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.92));
  return { img: await blobToImg(blob), blob };
}

/* ---------- Pasos ---------- */
function go(step) {
  if (step > 1 && !S.model) { toast("Primero elegí tu celular"); step = 1; }
  S.step = step; $$(".pane").forEach(p => p.hidden = +p.dataset.step !== step);
  $$(".steps li").forEach(li => { const n = +li.dataset.step; li.classList.toggle("on", n === step); li.classList.toggle("done", n < step); });
  history.replaceState(null, "", step === 1 ? location.pathname : "?paso=" + ["", "modelo", "diseno", "pedido"][step]);
  if (step === 2) { track("CustomizeProduct"); requestAnimationFrame(() => { fitCanvas(); draw(); }); }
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
  $("#brands").innerHTML = BRANDS.map(([id, n]) => `<button role="tab" aria-selected="${S.brand === id}" data-b="${id}">${n}</button>`).join("");
}
function renderModels() {
  const q = ($("#q").value || "").toLowerCase().trim();
  const list = M.filter(m => q ? (m.name + " " + m.brand).toLowerCase().includes(q) : m.brand === S.brand);
  const grid = $("#models");
  grid.innerHTML = list.length ? list.map(m => `<button class="model${S.model === m.id ? " sel" : ""}" data-m="${m.id}">${miniSVG(m)}<span>${m.name}</span></button>`).join("")
    : `<p class="empty">No lo encontramos en la lista. Escribinos y te confirmamos si lo hacemos.</p>`;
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
function drawLayer(ctx, l, mask, live) {
  ctx.save();
  if (l.clip) { const c = l.clip; rr(ctx, c.x, c.y, c.w, c.h, c.r || 0); ctx.clip(); }
  if (l.type === "slot") {
    if (live && !mask) { const c = l.clip; ctx.fillStyle = "rgba(79,55,139,.10)"; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.setLineDash([2, 1.5]); ctx.lineWidth = .5; ctx.strokeStyle = "#4F378B"; ctx.strokeRect(c.x + .4, c.y + .4, c.w - .8, c.h - .8); ctx.setLineDash([]); ctx.fillStyle = "#4F378B"; ctx.font = "800 9px Montserrat"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("+", c.x + c.w / 2, c.y + c.h / 2 - 3); ctx.font = "700 3.6px Nunito"; ctx.fillText("Tocá para tu foto", c.x + c.w / 2, c.y + c.h / 2 + 5); }
    ctx.restore(); return;
  }
  ctx.translate(l.x, l.y); ctx.rotate(l.rot * Math.PI / 180);
  if (l.type === "img") {
    const it = IMGS.get(l.src); if (!it) { ctx.restore(); return; }
    const src = l.cut && it.cut ? it.cut : it.img; const w = it.img.width * l.s, h = it.img.height * l.s;
    if (mask) { // silueta para capas de blanco / barniz
      if (l.cut && it.cut) { ctx.drawImage(maskOf(it.cut), -w / 2, -h / 2, w, h); }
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
    else if (S.finish === "sector") S.layers.filter(l => l.type === "text").forEach(l => drawLayer(ctx, l, true));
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
  if (S.finish === "sector") { ctx.globalAlpha = .35; ctx.globalCompositeOperation = "screen"; S.layers.filter(l => l.type === "text").forEach(l => { ctx.save(); ctx.translate(-.25, -.25); drawLayer(ctx, Object.assign({}, l, { color: "#fff", stroke: null }), false); ctx.restore(); }); }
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
  if (!imgs.length) { q.hidden = true; return; }
  const dpi = Math.min(...imgs.map(l => 25.4 / l.s));
  const lvl = dpi >= 200 ? ["ok", "Excelente para imprimir"] : dpi >= 120 ? ["mid", "Calidad aceptable"] : ["low", "La foto va a salir pixelada"];
  q.hidden = false; q.className = "quality " + lvl[0];
  q.innerHTML = `<b>${lvl[1]}</b><span>${Math.round(dpi)} DPI${lvl[0] === "low" ? " · achicala, usá una foto más grande o pedí que la mejoremos" : ""}</span>`;
  S._dpi = Math.round(dpi);
}

/* Capas */
let pendingSlot = null;
function addImageLayer(it, id) {
  const m = model(); IMGS.set(id, it); snap();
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
function addSticker(e) {
  const m = model(); snap(); const l = { id: uid(), type: "text", text: e, font: "Montserrat", w: 800, size: 22, color: "#000", stroke: null, x: m.w / 2 + (Math.random() - .5) * 20, y: m.h / 2 + (Math.random() - .5) * 30, rot: 0, sticker: true };
  S.layers.push(l); S.sel = l.id; renderTools(); draw(); save();
}
/* Deshacer / rehacer */
const HIST = [], REDO = [];
function snap() { HIST.push(JSON.stringify({ layers: S.layers, bg: S.bg })); if (HIST.length > 60) HIST.shift(); REDO.length = 0; updUndo(); }
function restoreSnap(j) { const o = JSON.parse(j); S.layers = o.layers; S.bg = o.bg; S.sel = null; renderTools(); renderOptions(); draw(); save(); updUndo(); }
function undo() { if (!HIST.length) return; REDO.push(JSON.stringify({ layers: S.layers, bg: S.bg })); restoreSnap(HIST.pop()); }
function redo() { if (!REDO.length) return; HIST.push(JSON.stringify({ layers: S.layers, bg: S.bg })); restoreSnap(REDO.pop()); }
function updUndo() { const u = $("#undo"), r = $("#redo"); if (u) u.disabled = !HIST.length; if (r) r.disabled = !REDO.length; }

/* Plantillas (collage, nombre, iniciales) */
function applyTemplate(t) {
  const m = model(); snap(); const g = 2.5, top = holes(m)[0], y0 = top.y + top.h + g; // debajo de la cámara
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
  if (L.length) toast("Tocá cada recuadro para poner tu foto", 3000);
}

function sel() { return S.layers.find(l => l.id === S.sel); }
function delSel() { snap(); S.layers = S.layers.filter(l => l.id !== S.sel); S.sel = null; renderTools(); draw(); save(); }

/* Panel de herramientas de la capa elegida */
function renderTools() {
  const l = sel(), p = $("#layerTools");
  if (!l) { p.hidden = true; return; }
  p.hidden = false;
  let h = `<div class="lt-head"><b>${l.type === "img" ? "Foto" : l.sticker ? "Sticker" : "Texto"}</b><span>
    <button data-a="back" aria-label="Enviar atrás" title="Atrás">▼</button><button data-a="front" aria-label="Traer adelante" title="Adelante">▲</button>
    <button data-a="dup" aria-label="Duplicar" title="Duplicar">⧉</button><button data-a="del" class="del" aria-label="Eliminar">Eliminar</button></span></div>`;
  if (l.type === "img") {
    const sz = Math.round(l.s / (Math.max(model().w / IMGS.get(l.src).img.width, model().h / IMGS.get(l.src).img.height)) * 100);
    h += `<label>Tamaño <input type="range" min="10" max="400" value="${sz}" data-k="size"></label>`;
    h += `<div class="chips">${[["none", "Original"], ["vivo", "Vivo"], ["bn", "B/N"], ["sepia", "Retro"]].map(([v, n]) => `<button class="${l.fx === v ? "on" : ""}" data-fx="${v}">${n}</button>`).join("")}</div>`;
    h += `<button class="ai" data-a="cut">${l.cut ? "↩ Volver a poner el fondo" : "✂ Quitar fondo con IA (personas)"}</button>`;
    h += `<div class="ai2"><button class="ai alt" data-a="mejorar">✨ Mejorar foto (HD)</button><button class="ai alt" data-a="estilo">🎨 Pasar a ${STYLE_N[S.aiStyle] || "estilo"}</button></div>`;
  } else {
    if (!l.sticker) {
      h += `<label>Texto <textarea id="tText" rows="2" maxlength="80">${l.text.replace(/</g, "&lt;")}</textarea></label>`;
      h += `<div class="chips fonts">${FONTS.map(([f, w]) => `<button class="${l.font === f ? "on" : ""}" data-font="${f}" data-w="${w}" style="font-family:'${f}';font-weight:${w}">Aa</button>`).join("")}</div>`;
      h += `<div class="sw">Color ${["#ffffff", "#000000", "#4F378B", "#F59F49", "#E8445A", "#2E86DE", "#FFD32A", "#1DD1A1"].map(c => `<button style="background:${c}" data-color="${c}" class="${l.color === c ? "on" : ""}" aria-label="Color ${c}"></button>`).join("")}</div>`;
      h += `<div class="sw">Borde <button data-stroke="" class="nostroke ${!l.stroke ? "on" : ""}" aria-label="Sin borde">∅</button>${["#ffffff", "#000000", "#4F378B", "#F59F49"].map(c => `<button style="background:${c}" data-stroke="${c}" class="${l.stroke === c ? "on" : ""}" aria-label="Borde ${c}"></button>`).join("")}</div>`;
    }
    h += `<label>Tamaño <input type="range" min="4" max="60" value="${Math.round(l.size)}" data-k="tsize"></label>`;
  }
  h += `<label>Girar <input type="range" min="-180" max="180" value="${Math.round(l.rot)}" data-k="rot"></label>`;
  p.innerHTML = h;
}
function onTools(e) {
  const l = sel(); if (!l) return; const t = e.target.closest("button,input,textarea"); if (!t) return;
  const m = model();
  if (e.type === "input") {
    if (t.id === "tText") l.text = t.value || " ";
    else if (t.dataset.k === "size") { const it = IMGS.get(l.src); l.s = Math.max(m.w / it.img.width, m.h / it.img.height) * t.value / 100; }
    else if (t.dataset.k === "tsize") l.size = +t.value;
    else if (t.dataset.k === "rot") l.rot = +t.value;
    draw(); save(); return;
  }
  if (e.type !== "click" || t.tagName !== "BUTTON") return;
  const a = t.dataset.a; snap();
  if (a === "del") return delSel();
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
    it.cut = full; l.cut = true; track("CustomizeProduct", { content_name: "quitar_fondo" });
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
function unitPrice(q = S.qty) {
  const ef = CFG.escalas.filter(e => q >= e[0]).pop()[1];
  const lista = round100(ef / (1 - CFG.descEfectivo));
  return { lista, ef, regular: ef * 2, esc: ef < CFG.escalas[0][1] };
}
function renderQuote() {
  const m = model(); const u = unitPrice();
  $("#qModel").textContent = `${m.name} · Funda ${caseName().toLowerCase()} · ${finName()}`;
  $("#qty").value = S.qty;
  $("#pRegular").textContent = money(u.regular * S.qty);
  $("#pLista").textContent = money(u.lista * S.qty);
  $("#pEf").textContent = money(u.ef * S.qty);
  $("#pUnit").textContent = S.qty > 1 ? `${money(u.ef)} c/u en efectivo` + (u.esc ? " · Promo 2 fundas por $50.000" : "") : "";
  const next = CFG.escalas.find(e => e[0] > S.qty); $("#pNext").textContent = next ? "🔥 Promo: llevando 2 fundas pagás $50.000 en efectivo." : "Promo aplicada: $25.000 c/u en efectivo.";
  $$("#envio input").forEach(i => i.checked = i.value === S.envio);
  $("#fName").value = S.name; $("#fPhone").value = S.phone; $("#fNote").value = S.note; $("#fMejora").checked = S.mejora;
  const pc = $("#qThumb"); const pv = previewFile(); pc.width = pv.width; pc.height = pv.height; pc.getContext("2d").drawImage(pv, 0, 0);
  $("#qWarn").hidden = !(S._dpi && S._dpi < 120);
}
function orderCode() { const d = new Date(); return "TF-" + String(d.getDate()).padStart(2, "0") + String(d.getMonth() + 1).padStart(2, "0") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(); }
function orderText(code) {
  const m = model(), u = unitPrice();
  const texts = S.layers.filter(l => l.type === "text" && !l.sticker).map(l => `"${l.text.replace(/\n/g, " ")}" (${l.font})`).join(", ");
  return [
    `Hola Team! Quiero esta funda personalizada 👇`,
    `Pedido: ${code}`,
    `Celular: ${m.name}`,
    `Funda: ${caseName()}${S.bg !== "none" ? " con fondo impreso" : ""} · ${finName()}`,
    `Cantidad: ${S.qty}`,
    `Precio efectivo: ${money(u.ef * S.qty)} (lista ${money(u.lista * S.qty)})`,
    `Entrega: ${S.envio === "retiro" ? "Retiro en el local" : "Envío a domicilio o sucursal"}`,
    texts ? `Textos: ${texts}` : "",
    S._dpi ? `Calidad de foto: ${S._dpi} DPI` : "",
    S.mejora ? `Pido que mejoren/retoquen la foto antes de imprimir.` : "",
    `Nombre: ${S.name}`, S.note ? `Nota: ${S.note}` : "",
    `✅ Revisé y aprobé el diseño para imprimir.`,
    `Te mando el diseño en este chat.`,
  ].filter(Boolean).join("\n");
}
async function sendOrder(e) {
  e.preventDefault();
  S.name = $("#fName").value.trim(); S.phone = $("#fPhone").value.trim(); S.note = $("#fNote").value.trim(); S.mejora = $("#fMejora").checked;
  if (S.name.length < 2) { toast("Escribí tu nombre"); $("#fName").focus(); return; }
  if (!$("#ok1").checked || !$("#ok2").checked) { toast("Antes de enviar, marcá las dos casillas de aprobación"); $(".approve").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  save(); const btn = $("#send"); btn.disabled = true; btn.textContent = "Preparando tu diseño…";
  const code = orderCode(); const txt = orderText(code);
  try {
    const slug = model().id + "-" + code;
    const files = [
      new File([await toBlob(previewFile(), "image/jpeg", .9)], `${code}-vista.jpg`, { type: "image/jpeg" }),
      new File([await toBlob(renderFile("color"))], `${code}-impresion-${model().id}.png`, { type: "image/png" }),
    ];
    if (!(S.caseType === "color" && S.caseColor === "#fbfbfb")) files.push(new File([await toBlob(renderFile("blanco"))], `${code}-capa-blanco.png`, { type: "image/png" }));
    if (S.finish !== "mate") files.push(new File([await toBlob(renderFile("barniz"))], `${code}-capa-barniz.png`, { type: "image/png" }));
    track("InitiateCheckout", { value: unitPrice().ef * S.qty, currency: "ARS", num_items: S.qty });
    try { await navigator.clipboard.writeText(txt); } catch (_) { }
    const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    if (mobile && navigator.canShare && navigator.canShare({ files })) {
      $("#done").hidden = false; $("#doneCode").textContent = code;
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
  btn.disabled = false; btn.textContent = "Aprobar diseño y enviar pedido";
}
function downloadFile(f) { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }


/* ---------- IA paga (Vercel AI Gateway, ver api/fundas-ia.js) ---------- */
const AI_URL = "/fundas/api/ia";
async function aiCall(body) {
  const r = await fetch(AI_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch (e) { }
  if (!r.ok || !j.image) throw new Error(j.error || "La IA no respondió. Probá de nuevo.");
  const blob = await (await fetch(j.image)).blob(); return normalize(blob);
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
  $("#finOpts").innerHTML = FIN.map(([v, n, d]) => `<button class="opt ${S.finish === v ? "on" : ""}" data-fin="${v}"><b>${n}</b><small>${d}</small></button>`).join("");
  $("#bgs").innerHTML = BGS.map(b => `<button class="${S.bg === b ? "on" : ""} ${b === "none" ? "nobg" : ""}" data-bg="${b}" aria-label="Fondo ${b === "none" ? "sin color" : b}" style="background:${b === "none" ? "" : b.startsWith("lg:") ? `linear-gradient(135deg,${b.split(":")[1]},${b.split(":")[2]})` : b}">${b === "none" ? "∅" : ""}</button>`).join("");
  $("#designs").innerHTML = DESIGNS.map(([f, n]) => `<button data-dis="${f}"><img src="/fundas/img/${f}-t.webp" alt="" loading="lazy" onerror="this.closest('button').remove()"><span>${n}</span></button>`).join("");
  $("#stickers").innerHTML = STICKERS.map(s => `<button data-st="${s}">${s}</button>`).join("");
}

/* ---------- Arranque ---------- */
async function init() {
  const had = await restore();
  renderBrands(); renderModels(); renderOptions(); renderAI();
  $("#aiStyles").addEventListener("click", e => { const b = e.target.closest("[data-sty]"); if (!b) return; S.aiStyle = b.dataset.sty; renderAI(); renderTools(); save(); });
  $("#aiGo").onclick = aiCreate;
  $$("#aiIdeas button").forEach(b => b.onclick = () => { $("#aiPrompt").value = b.textContent; });
  if (S.qty < 1) S.qty = 1;
  // Paso 1
  $("#brands").addEventListener("click", e => { const b = e.target.closest("[data-b]"); if (!b) return; S.brand = b.dataset.b; $("#q").value = ""; renderBrands(); renderModels(); });
  $("#q").addEventListener("input", renderModels);
  $("#models").addEventListener("click", e => { const b = e.target.closest("[data-m]"); if (!b) return; const prev = S.model; S.model = b.dataset.m; if (prev && prev !== S.model) S.layers.forEach(l => { const m = model(); l.x = Math.min(l.x, m.w); l.y = Math.min(l.y, m.h); }); track("ViewContent", { content_name: model().name }); $("#modelName").textContent = model().name; go(2); });
  $("#noModel").href = `https://wa.me/${CFG.wa}?text=${encodeURIComponent("Hola Team! No encuentro mi celular en el kiosco de fundas. Tengo un ")}`;
  // Paso 2
  const c = cv();
  c.addEventListener("pointerdown", pdown); c.addEventListener("pointermove", pmove); c.addEventListener("pointerup", pup); c.addEventListener("pointercancel", pup); c.addEventListener("wheel", wheel, { passive: false });
  c.addEventListener("click", e => { const h = hit(toMM(e)); if (h && h.type === "slot") { pendingSlot = h.id; $("#file").click(); } });
  $("#file").addEventListener("change", async e => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    if (f.size > 30e6) return toast("La foto pesa más de 30 MB. Elegí una más liviana.");
    toast("Preparando tu foto…", 1500);
    try { addImageLayer(await normalize(f), uid()); } catch (err) { toast("No pudimos abrir esa imagen. Probá con otra (JPG o PNG)."); }
  });
  $("#addText").onclick = () => addText();
  $("#undo").onclick = undo; $("#redo").onclick = redo; updUndo();
  $("#tpls").addEventListener("click", e => { const b = e.target.closest("[data-tpl]"); if (b) applyTemplate(b.dataset.tpl); });
  $("#tabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (!b) return; $$("#tabs button").forEach(x => x.setAttribute("aria-selected", x === b)); $$(".tab").forEach(t => t.hidden = t.id !== "tab-" + b.dataset.tab); });
  $("#bgs").addEventListener("click", e => { const b = e.target.closest("[data-bg]"); if (!b) return; snap(); S.bg = b.dataset.bg; renderOptions(); draw(); save(); });
  $("#designs").addEventListener("click", async e => {
    const b = e.target.closest("[data-dis]"); if (!b) return; toast("Cargando diseño…", 1200);
    try { const blob = await (await fetch(`/fundas/img/${b.dataset.dis}.webp`)).blob(); pendingSlot = null; const it = await normalize(blob); S.layers = S.layers.filter(l => !l.design); addImageLayer(it, uid()); const l = sel(); if (l) { l.design = true; S.layers = [l].concat(S.layers.filter(x => x !== l)); draw(); save(); } }
    catch (err) { toast("No pudimos cargar ese diseño."); }
  });
  $("#stickers").addEventListener("click", e => { const b = e.target.closest("[data-st]"); if (b) addSticker(b.dataset.st); });
  $("#caseOpts").addEventListener("click", e => { const b = e.target.closest("[data-case]"); if (!b) return; S.caseType = b.dataset.case; renderOptions(); draw(); save(); });
  $("#caseColors").addEventListener("click", e => { const b = e.target.closest("[data-cc]"); if (!b) return; S.caseColor = b.dataset.cc; renderOptions(); draw(); save(); });
  $("#finOpts").addEventListener("click", e => { const b = e.target.closest("[data-fin]"); if (!b) return; S.finish = b.dataset.fin; renderOptions(); draw(); save(); });
  $("#layerTools").addEventListener("click", onTools); $("#layerTools").addEventListener("input", onTools);
  $("#toQuote").onclick = () => { if (!S.layers.length && S.bg === "none") return toast("Agregá una foto, un texto o un fondo"); go(3); };
  $("#changeModel").onclick = () => go(1);
  $$(".steps li").forEach(li => li.addEventListener("click", () => go(+li.dataset.step)));
  addEventListener("resize", () => { if (S.step === 2) { fitCanvas(); draw(); } });
  document.fonts && document.fonts.ready.then(() => S.step === 2 && draw());
  addEventListener("keydown", e => { if (S.step === 2 && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; } if (S.step !== 2 || !S.sel || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; const l = sel(); const d = e.shiftKey ? 5 : 1; if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); delSel(); } else if (e.key.startsWith("Arrow")) { e.preventDefault(); if (e.key === "ArrowLeft") l.x -= d; if (e.key === "ArrowRight") l.x += d; if (e.key === "ArrowUp") l.y -= d; if (e.key === "ArrowDown") l.y += d; draw(); save(); } });
  // Paso 3
  $("#qMinus").onclick = () => { S.qty = Math.max(1, S.qty - 1); renderQuote(); save(); };
  $("#qPlus").onclick = () => { S.qty = Math.min(50, S.qty + 1); renderQuote(); save(); };
  $("#qty").addEventListener("change", e => { S.qty = Math.min(50, Math.max(1, parseInt(e.target.value) || 1)); renderQuote(); save(); });
  $("#envio").addEventListener("change", e => { S.envio = e.target.value; save(); });
  $("#order").addEventListener("submit", sendOrder);
  const okUpd = () => { $("#send").disabled = !($("#ok1").checked && $("#ok2").checked); }; $("#ok1").onchange = okUpd; $("#ok2").onchange = okUpd;
  $("#editAgain").onclick = () => { $("#ok1").checked = $("#ok2").checked = false; $("#send").disabled = true; go(2); };
  $("#newCase").onclick = () => { S.layers = []; S.bg = "none"; S.sel = null; $("#done").hidden = true; go(1); };
  const want = new URLSearchParams(location.search).get("paso");
  if (S.model) $("#modelName").textContent = model().name;
  go(had && S.model && want ? { diseno: 2, pedido: 3 }[want] || 1 : 1);
  if (had && S.model && S.layers.length && !want) toast("Recuperamos tu diseño guardado. Tocá Diseño para seguir.", 3500);
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();
