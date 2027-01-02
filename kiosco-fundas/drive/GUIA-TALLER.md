# Guía del taller: pedidos retenidos de fundas (TF)

Estado al 01/01/2027. Diseño propuesto y probado solo en simulación: sin POST real, sin conexión a la máquina ni al proveedor, sin publicar.

## 1. Cómo llega un pedido (Apps Script v3, `drive/Code.gs`)

1. El cliente aprueba el diseño. El servidor crea el código `TF-DDMM-XXXX` y un ticket que dura 45 minutos.
2. Los archivos se guardan en `Pedidos fundas/Pendientes/<TF>/`:
   - `vista.jpg`
   - `impresion-<modelo>.png`
   - `capa-blanco.png`
   - `capa-barniz.png` (solo con laca full)
   - `pedido.txt` (técnico, **sin datos personales**)
3. Los datos del cliente (nombre, teléfono, nota) van aparte, a `Pedidos fundas/Clientes/<TF>-cliente.txt`.
4. Cuando llegaron todos los archivos, el servidor escribe `completo.txt`. Una carpeta sin `completo.txt` es un pedido a medias: no se usa.
5. Si el cliente reintenta, se reutiliza el mismo código y solo se mandan los archivos que faltan. No se crean carpetas nuevas ni duplicados.

**Completar el pedido o reintentar NUNCA lo autoriza.** El script no escribe jamás en `Para imprimir` y ningún paso automático mueve carpetas.

## 2. Autorizar (solo el operador, a mano)

1. **Revisión completa del TF, fuera de toda carpeta vigilada.** Abrí `Pendientes/<TF>` en Drive web, no en la PC de la máquina, y revisá:
   - que exista `completo.txt`
   - `vista.jpg` contra lo que confirmó el cliente por WhatsApp (ver `Clientes/<TF>-cliente.txt`)
   - modelo, terminación y cantidad en `pedido.txt`
   - que el modelo coincida con la funda física que vas a usar
2. Confirmado con el cliente, mové la carpeta `<TF>` a `Pedidos fundas/Para imprimir/`. Ese movimiento es la autorización y queda registrado en el historial de Drive.
3. Solo `Para imprimir` puede sincronizarse a la PC de la máquina (Drive para escritorio, sincronización selectiva). `Pendientes` y `Clientes` no se sincronizan nunca.

## 3. En la máquina (hallazgos del local, 01/01)

- En Windows, **DIY > Subir** abre el selector de archivos, y existe un botón **Enviar** separado.
- Los QR de **Compartir img** del iPhone 16 y del 17 Pro son **idénticos** (comparados offline).
- Llegó una imagen a Compartir img con 17 Pro y la cola vacía. **No hay prueba de retención.**
- El iPhone 16 tiene **varias plantillas**.
- El **título azul** debe coincidir con el TF y con la funda física antes de seguir.

**Regla hasta verificar el modo manual y la compatibilidad:**
- frenar **antes de Open**
- no cargar capas por separado
- no tocar **Enviar**
- no accionar **YK**

## 4. Qué queda sin verificar

- **Retención real en la máquina.** Compartir img recibió una imagen con la cola vacía. No sabemos si retiene, si imprime sola ni qué hace Enviar.
- **QR de Compartir img.** Al ser idénticos para 16 y 17 Pro, no identifican modelo ni plantilla. No sabemos si el QR es fijo por equipo, ni a dónde sube.
- **Plantilla correcta por modelo.** El 16 tiene varias y no sabemos cuál corresponde a nuestras medidas en mm ni al soporte físico.
- **Formato aceptado por DIY > Subir.** La ficha pública lista TIFF/BMP/PDF/EPS/JPG y no PNG. Nuestros PNG salen sin DPI ni perfil de color, así que el tamaño puede leerse mal.
- **Capas blanco y laca.** No sabemos cómo las espera el software (canal, tinta especial o archivo aparte). Nuestra máscara negra sobre transparente es una suposición.
- **Relación título azul ↔ TF.** No sabemos si el título azul se puede escribir con el TF o si lo genera el software.
- **Apps Script v3.** Está sin publicar. Hasta que se publique la nueva versión, el kiosco sigue con el flujo anterior (carpeta por código, sin Pendientes), que funciona como hoy.
- **Ticket de subida.** La URL /exec es pública. El ticket limita abusos (máximo 40 pedidos por hora, 40 archivos por pedido) pero no es secreto. La barrera real es el movimiento manual a `Para imprimir`.

## 5. Próxima prueba sugerida (sin accionar la máquina)

En la PC del taller, sin conexión:
1. Con DIY > Subir, abrí un `impresion-*.png` de prueba y frená antes de Open.
2. Anotá qué formatos muestra el selector y, si deja previsualizar, qué tamaño en mm toma.
3. Anotá qué plantilla ofrece para el 16 y cuál coincide con la funda física.

Sin Open, sin Enviar, sin YK.
