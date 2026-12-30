# Argentina Tycoon

Simulación web de **transporte e industria** ambientada en el Cono Sur, inspirada en Transport Tycoon Deluxe / OpenTTD.

**Jugá en el navegador** — sin instalar nada. Desde 1860 hasta el presente, con proyección al futuro.

## Cómo jugar

1. Abrí el sitio (GitHub Pages o local).
2. **Nueva compañía** — nombre y librea (Oeste, Central, Sud, Del Plata).
3. Tutorial: **Buenos Aires → Rosario**.
   - Herramienta **Estación** → tocá Buenos Aires.
   - Fundá estación en Rosario.
   - Herramienta **Vía** → uní las dos estaciones.
   - **Flota** → comprá **La Porteña** y asignala.
   - Esperá el flete y cobrá.
4. Arrastrá el mapa, rueda = zoom, WASD = pan, Espacio = pausa.

## Stack

- Vanilla JS (ES modules)
- Canvas 2D
- PWA (manifest)
- localStorage para partidas

Sin frameworks pesados. Modular: `catalog.js` (ciudades, vehículos, cargos), `geo.js`, `world.js` (simulación), `render.js`, `main.js`.

## Desarrollo local

```bash
npx serve .
# o python -m http.server 8080
```

Abrí `http://localhost:8080`.

## Repo

https://github.com/MAXIMILIANOTARANTO/argentina-tycoon

Proyecto vivo del ecosistema soberano. Contribuciones y forks bienvenidos.

---

*El país se construye sobre rieles.*
