import { World, saveWorld, loadWorld, hasSave } from "./world.js";
import { unlockedVehicles, vehicleById, cityById } from "./catalog.js";
import { renderWorld, screenToWorld, nearestCity } from "./render.js";

const app = document.querySelector("#app");
let mode = "title";
let world = null;
let hoverCity = null;
let raf = 0;
let last = performance.now();
let dragging = false;
let lastPan = { x: 0, y: 0 };
const keys = new Set();

function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
}

function showTitle() {
  mode = "title";
  cancelAnimationFrame(raf);
  app.innerHTML = "";
  const wrap = el("div", "title-screen");
  wrap.innerHTML = `<h1>Argentina Tycoon</h1>
    <p class="tag">Transporte, industria y territorio desde 1860.<br/>El país se construye sobre rieles.</p>`;
  const form = el("form");
  form.innerHTML = `
    <label>Nombre de la compañía</label>
    <input name="company" maxlength="40" value="Ferrocarril del Plata" required />
    <label>Librea</label>
    <select name="livery">
      <option value="oeste">Oeste</option>
      <option value="central">Central</option>
      <option value="sud">Sud</option>
      <option value="plata" selected>Del Plata</option>
    </select>`;
  const start = el("button", "btn btn-primary", "Nueva compañía");
  start.type = "submit";
  form.appendChild(start);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    world = World.newGame(String(fd.get("company") || "Ferrocarril del Plata"), String(fd.get("livery") || "plata"));
    saveWorld(world);
    showGame();
  });
  wrap.appendChild(form);
  if (hasSave()) {
    const cont = el("button", "btn", "Continuar partida");
    cont.type = "button";
    cont.onclick = () => {
      const w = loadWorld();
      if (w) { world = w; showGame(); }
    };
    wrap.appendChild(cont);
  }
  wrap.appendChild(el("p", "hint", "Tutorial: Buenos Aires → Rosario. Estación, vía, La Porteña, flete. Arrastrá el mapa · rueda zoom · WASD."));
  app.appendChild(wrap);
}

function showGame() {
  if (!world) return;
  mode = "play";
  app.innerHTML = "";
  const root = el("div", "game");
  const canvas = document.createElement("canvas");
  root.appendChild(canvas);
  const top = el("div", "hud-top");
  top.innerHTML = `<span class="year" id="hud-year"></span><span class="money" id="hud-money"></span><span id="hud-company"></span><span id="hud-prestige"></span>`;
  root.appendChild(top);
  const tools = el("div", "hud-tools");
  tools.innerHTML = `
    <button type="button" data-tool="select" class="tool active">Seleccionar</button>
    <button type="button" data-tool="station" class="tool">Estación</button>
    <button type="button" data-tool="track" class="tool">Vía</button>
    <button type="button" data-tool="fleet" class="tool">Flota</button>
    <button type="button" id="btn-pause" class="tool">Pausa</button>`;
  root.appendChild(tools);
  const panel = el("div", "hud-panel");
  panel.id = "panel";
  root.appendChild(panel);
  const tut = el("div", "tutorial");
  tut.id = "tutorial";
  root.appendChild(tut);
  app.appendChild(root);

  const ctx = canvas.getContext("2d");
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  tools.querySelectorAll("[data-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      world.tool = btn.dataset.tool;
      tools.querySelectorAll(".tool").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      if (world.tool === "fleet") renderFleet();
      else renderPanel();
    });
  });
  document.getElementById("btn-pause")?.addEventListener("click", () => {
    world.paused = !world.paused;
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const { x, y } = screenToWorld(e.clientX, e.clientY, world.cam, window.innerWidth, window.innerHeight);
    if (world.tool === "station") {
      const city = nearestCity(x, y);
      if (city) world.placeStation(city.id);
      renderPanel();
      return;
    }
    if (world.tool === "track") {
      const st = world.stations.find((s) => Math.hypot(s.x - x, s.y - y) < 18 / world.cam.zoom);
      if (st) {
        if (!world.trackFrom) {
          world.trackFrom = st.id;
        } else {
          world.placeTrack(world.trackFrom, st.id);
          world.trackFrom = null;
          renderPanel();
        }
      }
      return;
    }
    dragging = true;
    lastPan = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    const { x, y } = screenToWorld(e.clientX, e.clientY, world.cam, window.innerWidth, window.innerHeight);
    hoverCity = nearestCity(x, y);
    if (dragging) {
      const dx = (e.clientX - lastPan.x) / world.cam.zoom;
      const dy = (e.clientY - lastPan.y) / world.cam.zoom;
      world.cam.x -= dx;
      world.cam.y -= dy;
      lastPan = { x: e.clientX, y: e.clientY };
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    world.cam.zoom = Math.max(0.4, Math.min(4, world.cam.zoom * factor));
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    keys.add(e.key.toLowerCase());
    if (e.key === " ") {
      e.preventDefault();
      world.paused = !world.paused;
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

  function renderFleet() {
    const list = unlockedVehicles(world.year);
    panel.innerHTML = `<h3>Flota</h3>` + list.map((d) => `
      <div class="fleet-item">
        <strong>${d.name}</strong> (${d.year}) — $${d.cost.toLocaleString("es-AR")}
        <button type="button" data-buy="${d.id}" class="btn btn-sm">Comprar</button>
      </div>`).join("");
    const owned = world.vehicles.map((v) => {
      const def = vehicleById(v.defId);
      return `<div class="fleet-item">${def?.name || v.defId} · ${v.state}
        <button type="button" data-assign="${v.id}" class="btn btn-sm">Asignar BA↔Rosario</button></div>`;
    }).join("");
    if (owned) panel.innerHTML += `<h3 style="margin-top:.5rem">En servicio</h3>${owned}`;
    panel.querySelectorAll("[data-buy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        world.buyVehicle(btn.dataset.buy);
        renderFleet();
      });
    });
    panel.querySelectorAll("[data-assign]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ba = world.stations.find((s) => s.cityId === "ba");
        const ro = world.stations.find((s) => s.cityId === "rosario");
        if (ba && ro) world.assignVehicle(btn.dataset.assign, ba.id, ro.id);
        renderFleet();
      });
    });
  }

  function renderPanel() {
    if (world.tool === "fleet") return renderFleet();
    const objs = world.objectives.map((o) => `<li class="${o.done ? "done" : ""}">${o.done ? "✓ " : "○ "}${o.text}</li>`).join("");
    const news = world.news.slice(0, 3).map((n) => `<div class="news">${n}</div>`).join("");
    panel.innerHTML = `<h3>Objetivos</h3><ul>${objs}</ul>
      <h3 style="margin-top:.5rem">Almanaque</h3>${news}
      <button type="button" class="btn btn-ghost" id="btn-menu" style="margin-top:.5rem">Menú</button>`;
    panel.querySelector("#btn-menu")?.addEventListener("click", () => {
      if (world) saveWorld(world);
      showTitle();
    });
  }

  function tutorialText() {
    if (!world || world.tutorialStep >= 5) return "";
    return [
      "Paso 1 — Activá <strong>Estación</strong> y tocá <strong>Buenos Aires</strong>.",
      "Paso 2 — Fundá estación en <strong>Rosario</strong>.",
      "Paso 3 — Herramienta <strong>Vía</strong>: uní BA y Rosario.",
      "Paso 4 — <strong>Flota</strong>: comprá <strong>La Porteña</strong>.",
      "Paso 5 — Esperá el flete. Espacio = pausa. El almanaque avanza solo.",
    ][world.tutorialStep] || "";
  }

  function tick(now) {
    if (mode !== "play" || !world) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const pan = (120 * dt) / world.cam.zoom;
    if (keys.has("w") || keys.has("arrowup")) world.cam.y -= pan;
    if (keys.has("s") || keys.has("arrowdown")) world.cam.y += pan;
    if (keys.has("a") || keys.has("arrowleft")) world.cam.x -= pan;
    if (keys.has("d") || keys.has("arrowright")) world.cam.x += pan;
    world.step(dt);
    renderWorld(ctx, world, window.innerWidth, window.innerHeight, hoverCity);
    const y = document.getElementById("hud-year");
    const m = document.getElementById("hud-money");
    const c = document.getElementById("hud-company");
    const p = document.getElementById("hud-prestige");
    if (y) y.textContent = `${Math.floor(world.month)}/${world.year}${world.paused ? " ⏸" : ""}`;
    if (m) m.textContent = `$${Math.floor(world.money).toLocaleString("es-AR")}`;
    if (c) c.textContent = world.company;
    if (p) p.textContent = `Prestigio ${world.prestige}`;
    const tutEl = document.getElementById("tutorial");
    if (tutEl) {
      const t = tutorialText();
      tutEl.style.display = t ? "block" : "none";
      if (t) tutEl.innerHTML = t;
    }
    if (Math.random() < dt / 15) saveWorld(world);
    raf = requestAnimationFrame(tick);
  }

  renderPanel();
  last = performance.now();
  raf = requestAnimationFrame(tick);
}

showTitle();
window.__tycoon = { World, loadWorld, hasSave };
