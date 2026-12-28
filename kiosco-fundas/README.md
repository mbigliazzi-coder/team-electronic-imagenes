# Kiosco de fundas personalizadas (teamelectronic.com.ar/fundas)

Editor + cotizador + pedido por WhatsApp. Fuente en `src/` (index.html, style.css, app.js, logo.svg).
`python3 build.py` arma `dist/index.html` (agregá `--produccion` para quitar el noindex).
El proyecto Vercel `te-redirect` baja `dist/index.html` de este repo por sha de commit durante el build (`fundas-fetch.mjs`).
