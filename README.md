# Argentina Tycoon

Simulación web de **transporte e industria** ambientada en el Cono Sur, inspirada en Transport Tycoon Deluxe / OpenTTD.

**Jugá en el navegador** — sin instalar nada. Desde 1860 hasta el presente, con proyección al futuro.

## Cómo jugar

1. Abrí el sitio (GitHub Pages o local).
2. **Nueva compañía** — nombre y librea (Oeste, Central, Sud, Del Plata).
3. Tutorial: **Buenos Aires → Rosario** — estación, vía, La Porteña, flete.
4. Controles: arrastrar mapa · rueda zoom · WASD · herramientas abajo.

## Arquitectura

| Capa | Archivo | Rol |
|------|---------|-----|
| Catálogo | `js/catalog.js` | Ciudades, vehículos, cargos, eras |
| Geo | `js/geo.js` | Proyección Cono Sur, distancias |
| **Simulación** | `js/world.js` | Motor puro (sin gráficos) |
| Render | `js/render.js` | Canvas 2D |
| UI / loop | `js/main.js` | Menú, HUD, tutorial, input |

- Progreso en `localStorage` (continuar partida).
- PWA: `manifest.webmanifest`.
- Sin framework, módulos ES nativos.

## Desarrollo local

```bash
cd argentina-tycoon
python3 -m http.server 8080
# → http://127.0.0.1:8080
```

## Visión

Desarrollar el proceso **industrial, económico, social, cultural, tecnológico y urbanístico** de la Argentina a través de redes de transporte (ferrocarril, carretera, puertos), desde 1860 hasta la actualidad, con proyección futura.

## Licencia

Código del proyecto: uso libre para el ecosistema del autor.
Inspirado en mecánicas de Transport Tycoon / OpenTTD (concepto, no código del motor original).
