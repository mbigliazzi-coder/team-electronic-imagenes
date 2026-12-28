/**
 * Team Electronic · Kiosco de fundas → Google Drive
 * Recibe los archivos originales (sin compresión) de cada pedido y los guarda en
 * "Pedidos fundas/<código>/" del Drive de Team. En la PC de la máquina, Google Drive
 * para escritorio sincroniza esa carpeta y el operador la abre desde el software de impresión.
 *
 * Instalación: script.google.com > Nuevo proyecto > pegar este archivo > Implementar >
 * Nueva implementación > Tipo: Aplicación web > Ejecutar como: Yo > Quién tiene acceso: Cualquier usuario.
 * Copiar la URL /exec y pasársela a Claude (va en CFG.drive del kiosco).
 */
const CARPETA = 'Pedidos fundas';
const PERMITIDOS = /^TF-[0-9]{4}-[A-Z0-9]{4}(-funda[0-9]{1,2})?-(vista\.jpg|impresion-[a-z0-9-]+\.png|capa-blanco\.png|capa-barniz\.png|pedido\.txt)$/;
const MAX_BYTES = 25 * 1024 * 1024;

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (!/^TF-[0-9]{4}-[A-Z0-9]{4}$/.test(b.code) || !PERMITIDOS.test(b.name) || b.name.indexOf(b.code) !== 0) return res({ ok: false, error: 'nombre' });
    const bytes = Utilities.base64Decode(b.data);
    if (bytes.length > MAX_BYTES) return res({ ok: false, error: 'tamaño' });
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    let dir;
    try { dir = sub(sub(DriveApp.getRootFolder(), CARPETA), b.code); } finally { lock.releaseLock(); }
    const viejos = dir.getFilesByName(b.name); while (viejos.hasNext()) viejos.next().setTrashed(true);
    dir.createFile(Utilities.newBlob(bytes, b.mime || 'application/octet-stream', b.name));
    return res({ ok: true });
  } catch (err) { return res({ ok: false, error: String(err) }); }
}
function doGet() { return res({ ok: true, servicio: 'kiosco-fundas' }); }
function sub(padre, nombre) { const it = padre.getFoldersByName(nombre); return it.hasNext() ? it.next() : padre.createFolder(nombre); }
function res(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
