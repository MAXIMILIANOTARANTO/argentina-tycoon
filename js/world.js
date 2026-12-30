import { CITIES, CARGO_VALUE, cityById, vehicleById, pickCargo } from "./catalog.js";
import { lonLatToXY, haversineKm } from "./geo.js";

let _id = 1;
const uid = (p) => `${p}${_id++}`;

export class World {
  constructor() {
    this.year = 1860;
    this.month = 1;
    this.money = 50000;
    this.company = "Ferrocarril del Plata";
    this.livery = "plata";
    this.stations = [];
    this.tracks = [];
    this.vehicles = [];
    this.tutorialStep = 0;
    this.objectives = [
      { id: "o1", text: "Fundá una estación en Buenos Aires", done: false },
      { id: "o2", text: "Fundá una estación en Rosario", done: false },
      { id: "o3", text: "Tendé vía BA ↔ Rosario", done: false },
      { id: "o4", text: "Comprá La Porteña y asignala", done: false },
      { id: "o5", text: "Entregá carga y cobrá el flete", done: false },
    ];
    this.news = ["1860 — El país espera los rieles."];
    this.prestige = 0;
    this.paused = false;
    this.tool = "select";
    this.trackFrom = null;
    this.floaters = [];
    const ba = cityById("ba");
    const p = lonLatToXY(ba.lon, ba.lat);
    this.cam = { x: p.x, y: p.y, zoom: 1.6 };
  }

  static newGame(company, livery) {
    const w = new World();
    w.company = company || "Ferrocarril del Plata";
    w.livery = livery || "plata";
    w.news = [`${w.year} — ${w.company} inicia operaciones.`];
    return w;
  }

  hasStationIn(cityId) {
    return this.stations.some((s) => s.cityId === cityId);
  }

  stationCity(stationId) {
    return this.stations.find((s) => s.id === stationId)?.cityId ?? null;
  }

  seedStock(c) {
    const s = {};
    if (c.industries.includes("ganado")) s.ganado = 40;
    if (c.industries.includes("trigo")) s.trigo = 35;
    if (c.industries.includes("petroleo")) s.petroleo = 20;
    if (c.port) s.pasajeros = 15;
    if (!Object.keys(s).length) s.trigo = 20;
    return s;
  }

  placeStation(cityId) {
    if (this.hasStationIn(cityId)) return null;
    const c = cityById(cityId);
    if (!c) return null;
    const cost = 5000 + Math.floor(c.pop / 20);
    if (this.money < cost) {
      this.pushNews("Fondos insuficientes para la estación.");
      return null;
    }
    this.money -= cost;
    const { x, y } = lonLatToXY(c.lon, c.lat);
    const st = { id: uid("st"), cityId, x, y, stock: this.seedStock(c) };
    this.stations.push(st);
    this.pushNews(`Estación inaugurada en ${c.name}.`);
    this.prestige += 5;
    this.checkObjectives();
    if (this.tutorialStep === 0 && cityId === "ba") this.tutorialStep = 1;
    if (this.tutorialStep === 1 && cityId === "rosario") this.tutorialStep = 2;
    return st;
  }

  placeTrack(fromId, toId) {
    if (fromId === toId) return null;
    const a = this.stations.find((s) => s.id === fromId);
    const b = this.stations.find((s) => s.id === toId);
    if (!a || !b) return null;
    const exists = this.tracks.some(
      (t) => (t.fromId === fromId && t.toId === toId) || (t.fromId === toId && t.toId === fromId)
    );
    if (exists) return null;
    const dist = haversineKm(
      cityById(a.cityId).lon,
      cityById(a.cityId).lat,
      cityById(b.cityId).lon,
      cityById(b.cityId).lat
    );
    const cost = Math.max(2000, Math.floor(dist * 80));
    if (this.money < cost) {
      this.pushNews("Fondos insuficientes para la vía.");
      return null;
    }
    this.money -= cost;
    const t = { id: uid("tr"), fromId, toId, dist };
    this.tracks.push(t);
    this.pushNews(`Vía tendida: ${cityById(a.cityId).name} ↔ ${cityById(b.cityId).name} (${dist.toFixed(0)} km).`);
    this.prestige += 3;
    this.checkObjectives();
    if (this.tutorialStep === 2) this.tutorialStep = 3;
    return t;
  }

  buyVehicle(defId) {
    const def = vehicleById(defId);
    if (!def) return null;
    if (this.year < def.year) {
      this.pushNews(`${def.name} aún no está disponible (${def.year}).`);
      return null;
    }
    if (this.money < def.cost) {
      this.pushNews("Fondos insuficientes para el vehículo.");
      return null;
    }
    this.money -= def.cost;
    const v = {
      id: uid("vh"),
      defId,
      fromId: null,
      toId: null,
      progress: 0,
      cargo: null,
      cargoAmt: 0,
      state: "idle",
    };
    this.vehicles.push(v);
    this.pushNews(`Comprado: ${def.name}.`);
    this.prestige += 2;
    if (this.tutorialStep === 3 && defId === "portena") this.tutorialStep = 4;
    return v;
  }

  assignVehicle(vehicleId, fromId, toId) {
    const v = this.vehicles.find((x) => x.id === vehicleId);
    if (!v) return false;
    const linked = this.tracks.some(
      (t) => (t.fromId === fromId && t.toId === toId) || (t.fromId === toId && t.toId === fromId)
    );
    if (!linked) {
      this.pushNews("No hay vía entre esas estaciones.");
      return false;
    }
    v.fromId = fromId;
    v.toId = toId;
    v.progress = 0;
    v.state = "load";
    this.checkObjectives();
    return true;
  }

  loadAt(v) {
    const st = this.stations.find((s) => s.id === v.fromId);
    if (!st) return;
    const cargo = pickCargo(st.stock);
    if (!cargo) {
      v.state = "wait";
      return;
    }
    const def = vehicleById(v.defId);
    const amt = Math.min(def.capacity, st.stock[cargo] || 0);
    if (amt <= 0) {
      v.state = "wait";
      return;
    }
    st.stock[cargo] -= amt;
    v.cargo = cargo;
    v.cargoAmt = amt;
    v.state = "run";
    v.progress = 0;
  }

  unloadAt(v) {
    const st = this.stations.find((s) => s.id === v.toId);
    if (!st) return;
    const value = (CARGO_VALUE[v.cargo] || 10) * v.cargoAmt;
    this.money += value;
    this.floaters.push({ x: st.x, y: st.y, text: `+$${Math.floor(value)}`, t: 1.5 });
    this.pushNews(`Flete ${v.cargo}: +$${Math.floor(value)} en ${cityById(st.cityId).name}.`);
    if (this.tutorialStep === 4) {
      this.tutorialStep = 5;
      this.mark("o5");
    }
    // reverse route
    const tmp = v.fromId;
    v.fromId = v.toId;
    v.toId = tmp;
    v.cargo = null;
    v.cargoAmt = 0;
    v.progress = 0;
    v.state = "load";
  }

  step(dt) {
    if (this.paused) return;
    this.month += dt * 2.5;
    if (this.month >= 13) {
      this.month = 1;
      this.year += 1;
      this.onNewYear();
    }
    // regenerate stock slowly
    for (const st of this.stations) {
      const c = cityById(st.cityId);
      if (!c) continue;
      for (const k of Object.keys(st.stock)) {
        st.stock[k] = Math.min(80, st.stock[k] + dt * 0.8);
      }
    }
    for (const v of this.vehicles) {
      if (v.state === "idle" || !v.fromId || !v.toId) continue;
      if (v.state === "wait") {
        this.loadAt(v);
        continue;
      }
      if (v.state === "load") {
        this.loadAt(v);
        continue;
      }
      if (v.state === "run") {
        const def = vehicleById(v.defId);
        const track = this.tracks.find(
          (t) =>
            (t.fromId === v.fromId && t.toId === v.toId) ||
            (t.fromId === v.toId && t.toId === v.fromId)
        );
        const dist = track ? track.dist : 100;
        const speed = (def.speed || 40) / 60; // km per second scaled
        v.progress += (speed * dt * 12) / dist;
        if (v.progress >= 1) {
          v.progress = 1;
          this.unloadAt(v);
        }
      }
    }
    this.floaters = this.floaters.filter((f) => {
      f.t -= dt;
      return f.t > 0;
    });
  }

  onNewYear() {
    const events = {
      1865: "1865 — Expansión de la red del Oeste.",
      1870: "1870 — Ferrocarril a Córdoba en marcha.",
      1880: "1880 — Federalización de Buenos Aires.",
      1884: "1884 — Ley de Ferrocarriles Nacionales.",
      1890: "1890 — Crisis de Baring y reorganización.",
      1901: "1901 — Ferrocarril Transandino al Pacífico.",
      1907: "1907 — Petróleo en Comodoro Rivadavia.",
      1948: "1948 — Nacionalización de los ferrocarriles.",
      1993: "1993 — Privatizaciones y reconfiguración de la red.",
      2020: "2020 — Desafíos logísticos y renovación de infraestructura.",
      2030: "2030 — Corredores eléctricos y bitrenes de largo alcance.",
    };
    if (events[this.year]) this.pushNews(events[this.year]);
  }

  checkObjectives() {
    if (this.hasStationIn("ba")) this.mark("o1");
    if (this.hasStationIn("rosario")) this.mark("o2");
    const ba = this.stations.find((s) => s.cityId === "ba");
    const ro = this.stations.find((s) => s.cityId === "rosario");
    if (ba && ro) {
      const linked = this.tracks.some(
        (t) => (t.fromId === ba.id && t.toId === ro.id) || (t.fromId === ro.id && t.toId === ba.id)
      );
      if (linked) this.mark("o3");
    }
    if (this.vehicles.some((v) => v.defId === "portena" && v.toId)) this.mark("o4");
  }

  mark(id) {
    const o = this.objectives.find((x) => x.id === id);
    if (o && !o.done) {
      o.done = true;
      this.prestige += 10;
    }
  }

  pushNews(t) {
    this.news.unshift(t);
    if (this.news.length > 12) this.news.pop();
  }

  serialize() {
    return JSON.stringify({
      v: 1, year: this.year, month: this.month, money: this.money, company: this.company,
      livery: this.livery, stations: this.stations, tracks: this.tracks, vehicles: this.vehicles,
      tutorialStep: this.tutorialStep, objectives: this.objectives, prestige: this.prestige, _id,
    });
  }

  static load(raw) {
    try {
      const d = JSON.parse(raw);
      if (d.v !== 1) return null;
      const w = new World();
      Object.assign(w, {
        year: d.year, month: d.month, money: d.money, company: d.company, livery: d.livery,
        stations: d.stations, tracks: d.tracks, vehicles: d.vehicles,
        tutorialStep: d.tutorialStep, objectives: d.objectives, prestige: d.prestige,
      });
      if (d._id) _id = d._id;
      return w;
    } catch {
      return null;
    }
  }
}

const KEY = "argentina-tycoon.v1";
export function saveWorld(w) {
  try {
    localStorage.setItem(KEY, w.serialize());
    return true;
  } catch {
    return false;
  }
}
export function loadWorld() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? World.load(raw) : null;
  } catch {
    return null;
  }
}
export function hasSave() {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}
