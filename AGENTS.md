# Team Electronic: imágenes con Codex

Este repositorio sirve para que Codex genere imágenes para Martin: principalmente
Team Electronic (tienda de tecnología y accesorios de celular) y otras marcas suyas. Los pedidos llegan como issues
o comentarios que mencionan a @codex.

## Cómo trabajar un pedido

1. Generá cada imagen con tu herramienta de generación de imágenes (image generation),
   no con código ni librerías de dibujo.
2. Guardá cada imagen en `imagenes/AAAA-MM-DD-<nombre-corto>.png`
   (nombre en minúsculas, con guiones). Si el pedido pide varias medidas, sumá
   el sufijo `-d` (desktop) o `-m` (mobile).
3. Al lado de cada imagen, guardá `imagenes/<mismo-nombre>.md` con el prompt exacto
   que usaste, el tamaño y el número de issue.
4. Abrí un pull request con las imágenes. El título empieza con "Imagen:".
5. No toques otros archivos ni borres imágenes existentes.

## Reglas de marca

El issue indica la marca o proyecto. Las reglas de abajo valen solo para Team Electronic;
para otra marca, seguí las reglas que traiga el issue.


- Violeta Team #4F378B como color principal; fondos claros y limpios.
- Tipografía Montserrat o Nunito si la imagen lleva texto; poco texto, en español de Argentina.
- No mostrar ciudades ni provincias (ni Venado Tuerto, ni Santa Fe, ni Buenos Aires).
- No inventar productos con marca o modelo reales: si el pedido trae una foto de
  producto, respetala tal cual.
- Etiquetas de precio, si aparecen: "Precio efectivo" y "Precio de lista".

## Fotos de Marketplace (Team Electronic)

- La primera foto (01, la portada) es SIEMPRE una foto limpia y explícita del producto:
  el producto solo, centrado y bien ubicado en el cuadrado, que llame la atención.
  Sin título, sin precios y sin placas de texto; como mucho el logo chico de Team.
  Si es un kit, que se vean todas las piezas del kit.
- La placa con título, los precios, los íconos con detalles, el uso y el retiro en el
  local van de la foto 02 en adelante.
