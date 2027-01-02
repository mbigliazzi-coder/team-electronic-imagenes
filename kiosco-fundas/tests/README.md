# Pruebas locales del kiosco de fundas

Todo corre sin red real: el Apps Script `drive/Code.gs` se ejecuta en Node con Drive, CacheService y LockService simulados (`gas-sim.js`). No toca Drive, la máquina ni servicios externos.

- `node kiosco-fundas/tests/pedidos.test.js`: servidor de pedidos retenidos (v3). Cubre el cierre idempotente, la lista exacta por ficha, los reenvíos sin duplicar, los códigos que no se reutilizan y el bloqueo de carpetas ya autorizadas.
- `node kiosco-fundas/tests/kiosco-pedido.e2e.js`: kiosco de punta a punta con Playwright contra `dist/index.html` (correr antes `python3 kiosco-fundas/build.py --produccion`). Cubre:
  - pedido web
  - reintento del kiosco con el mismo código
  - respuesta de cierre perdida
  - servidor viejo o sin red: no inventa código ni usa la carga vieja
  - reinicio del kiosco, que borra el ticket

La v3 y este frontend se prueban juntos y aislados. No reemplazan la implementación publicada: la v3 solo sirve con el kiosco nuevo, y se publican juntos.
