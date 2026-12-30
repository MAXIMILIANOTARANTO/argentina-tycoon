import { CITIES, LIVERY, vehicleById } from "./catalog.js";
import { CONO_SUR, ANDES, PARANA, lonLatToXY } from "./geo.js";

const MAJOR = new Set(["ba", "rosario", "cordoba", "mendoza", "comodoro", "montevideo", "santiago cl", "bahia", "tucuman"]);

export function renderWorld(ctx, w, wdt, hgt, hoverCity) {
  const { cam } = w;
  ctx.clearRect(0, 0, wdt, hgt);
  const g = ctx.createLinearGradient(0, 0, 0, hgt);
  g.addColorStop(0, "#0a1620");
  g.addColorStop(1, "#132a38");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, wdt, hgt);

  ctx.save();
  ctx.translate(wdt / 2, hgt / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  drawPoly(ctx, CONO_SUR, "#1a3d2f", "#0f2820");
  ctx.strokeStyle = "rgba(80,90,70,0.5)";
  ctx.lineWidth = 3 / cam.zoom;
  ctx.beginPath();
  ANDES.forEach(([lon, lat], i) => {
    const p = lonLatToXY(lon, lat);
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.strokeStyle = "rgba(70,140,180,0.45)";
  ctx.lineWidth = 2.5 / cam.zoom;
  ctx.beginPath();
  PARANA.forEach(([lon, lat], i) => {
    const p = lonLatToXY(lon, lat);
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  for (const t of w.tracks) {
    const a = w.stations.find((s) => s.id === t.fromId);
    const b = w.stations.find((s) => s.id === t.toId);
    if (!a || !b) continue;
    ctx.strokeStyle = "#c4a35a";
    ctx.lineWidth = 2.2 / cam.zoom;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  for (const c of CITIES) {
    const p = lonLatToXY(c.lon, c.lat);
    const has = w.hasStationIn(c.id);
    const hover = hoverCity === c.id;
    const r = (has ? 5 : 3.2) / Math.sqrt(cam.zoom);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = has ? "#74c0e8" : hover ? "#e8f4fc" : "rgba(200,220,230,0.55)";
    ctx.fill();
    if (has) {
      ctx.strokeStyle = LIVERY[w.livery] || "#74c0e8";
      ctx.lineWidth = 2 / cam.zoom;
      ctx.stroke();
    }
    const show = hover || (MAJOR.has(c.id) && cam.zoom >= 1) || cam.zoom > 2.8 || has;
    if (show) {
      ctx.font = `${11 / cam.zoom}px system-ui,sans-serif`;
      ctx.fillStyle = "rgba(230,240,245,0.92)";
      ctx.textAlign = "center";
      ctx.fillText(c.name, p.x, p.y - 8 / cam.zoom);
    }
  }

  for (const v of w.vehicles) {
    if (!v.toId) continue;
    const a = w.stations.find((s) => s.id === v.fromId);
    const b = w.stations.find((s) => s.id === v.toId);
    if (!a || !b) continue;
    const t = v.heading === 1 ? v.progress : 1 - v.progress;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const def = vehicleById(v.defId);
    const s = 1 / cam.zoom;
    ctx.fillStyle = LIVERY[w.livery] || "#8b1e1e";
    ctx.fillRect(x - 6 * s, y - 3 * s, 12 * s, 6 * s);
    ctx.strokeStyle = "#e8f4fc";
    ctx.lineWidth = 1 * s;
    ctx.strokeRect(x - 6 * s, y - 3 * s, 12 * s, 6 * s);
    if (def?.kind === "steam") {
      ctx.fillStyle = "rgba(200,200,200,0.4)";
      ctx.beginPath();
      ctx.arc(x - 4 * s, y - 8 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    if (v.load > 0) {
      ctx.font = `${9 / cam.zoom}px system-ui`;
      ctx.fillStyle = "#c4a35a";
      ctx.textAlign = "center";
      ctx.fillText(`${v.load}t`, x, y - 10 / cam.zoom);
    }
  }

  for (const f of w.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / 2);
    ctx.font = `bold ${13 / cam.zoom}px system-ui`;
    ctx.fillStyle = "#7dcea0";
    ctx.textAlign = "center";
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawPoly(ctx, pts, fill, stroke) {
  if (pts.length < 3) return;
  ctx.beginPath();
  pts.forEach(([lon, lat], i) => {
    const p = lonLatToXY(lon, lat);
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function screenToWorld(sx, sy, wdt, hgt, cam) {
  return { x: (sx - wdt / 2) / cam.zoom + cam.x, y: (sy - hgt / 2) / cam.zoom + cam.y };
}

export function nearestCity(wx, wy, maxDist = 12) {
  let best = null, bestD = maxDist;
  for (const c of CITIES) {
    const p = lonLatToXY(c.lon, c.lat);
    const d = Math.hypot(p.x - wx, p.y - wy);
    if (d < bestD) { bestD = d; best = c.id; }
  }
  return best;
}
