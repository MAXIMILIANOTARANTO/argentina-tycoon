export const CITIES = [
  { id: "ba", name: "Buenos Aires", lat: -34.6, lon: -58.38, pop: 180000, port: true, industries: ["puerto", "mercado"], region: "pampa" },
  { id: "rosario", name: "Rosario", lat: -32.95, lon: -60.65, pop: 25000, port: true, industries: ["puerto", "trigo", "ganado"], region: "pampa" },
  { id: "cordoba", name: "Córdoba", lat: -31.42, lon: -64.18, pop: 35000, industries: ["trigo", "ganado"], region: "pampa" },
  { id: "mendoza", name: "Mendoza", lat: -32.89, lon: -68.84, pop: 12000, industries: ["vino", "ganado"], region: "cuyo" },
  { id: "tucuman", name: "Tucumán", lat: -26.82, lon: -65.22, pop: 15000, industries: ["azucar"], region: "norte" },
  { id: "santafe", name: "Santa Fe", lat: -31.63, lon: -60.7, pop: 18000, port: true, industries: ["puerto", "trigo"], region: "pampa" },
  { id: "bahia", name: "Bahía Blanca", lat: -38.72, lon: -62.27, pop: 8000, port: true, industries: ["puerto", "trigo", "ganado"], region: "pampa" },
  { id: "comodoro", name: "Comodoro Rivadavia", lat: -45.87, lon: -67.5, pop: 1500, port: true, industries: ["petroleo", "puerto"], region: "patagonia" },
  { id: "montevideo", name: "Montevideo", lat: -34.9, lon: -56.16, pop: 90000, port: true, industries: ["puerto", "mercado"], region: "uruguay" },
  { id: "santiago cl", name: "Santiago de Chile", lat: -33.45, lon: -70.67, pop: 120000, industries: ["mercado"], region: "chile" },
  { id: "valparaiso", name: "Valparaíso", lat: -33.05, lon: -71.62, pop: 80000, port: true, industries: ["puerto"], region: "chile" },
  { id: "junin", name: "Junín", lat: -34.58, lon: -60.95, pop: 5000, industries: ["trigo", "ganado"], region: "pampa" },
  { id: "tandil", name: "Tandil", lat: -37.32, lon: -59.13, pop: 4000, industries: ["ganado"], region: "pampa" },
  { id: "rio cuarto", name: "Río Cuarto", lat: -33.13, lon: -64.35, pop: 6000, industries: ["trigo", "ganado"], region: "pampa" },
  { id: "neuquen", name: "Neuquén", lat: -38.95, lon: -68.06, pop: 2000, industries: ["ganado"], region: "patagonia" },
  { id: "salta", name: "Salta", lat: -24.79, lon: -65.41, pop: 11000, industries: ["ganado"], region: "norte" },
  { id: "la plata", name: "La Plata", lat: -34.92, lon: -57.95, pop: 10000, industries: ["mercado"], region: "pampa" },
  { id: "parana", name: "Paraná", lat: -31.73, lon: -60.53, pop: 12000, port: true, industries: ["puerto"], region: "pampa" },
  { id: "corrientes", name: "Corrientes", lat: -27.47, lon: -58.83, pop: 14000, port: true, industries: ["puerto", "ganado"], region: "norte" },
  { id: "mar del plata", name: "Mar del Plata", lat: -38.0, lon: -57.55, pop: 5000, port: true, industries: ["puerto"], region: "pampa" },
];

export const VEHICLES = [
  { id: "portena", name: "La Porteña", era: 1857, speed: 28, capacity: 40, cost: 12000, kind: "steam", cargo: ["ganado", "trigo", "lana", "pasajeros", "auto"] },
  { id: "rauches", name: "Rauch 0-6-0", era: 1866, speed: 35, capacity: 55, cost: 18000, kind: "steam", cargo: ["ganado", "trigo", "carne", "auto"] },
  { id: "andina", name: "4-6-0 Andina", era: 1890, speed: 55, capacity: 80, cost: 35000, kind: "steam", cargo: ["ganado", "trigo", "carne", "carbon", "pasajeros", "auto"] },
  { id: "fordaa", name: "Ford AA", era: 1928, speed: 45, capacity: 25, cost: 8000, kind: "truck", cargo: ["trigo", "carne", "pasajeros", "auto"] },
  { id: "gaia", name: "GAIA diésel", era: 1950, speed: 70, capacity: 120, cost: 65000, kind: "diesel", cargo: ["ganado", "trigo", "carne", "petroleo", "pasajeros", "auto"] },
  { id: "electrico", name: "Eléctrico AMV", era: 1995, speed: 90, capacity: 150, cost: 120000, kind: "electric", cargo: ["pasajeros", "maquinaria", "auto"] },
  { id: "bitren", name: "Bitrén", era: 2010, speed: 80, capacity: 200, cost: 180000, kind: "truck", cargo: ["trigo", "carne", "petroleo", "auto"] },
];

export const CARGO_VALUE = {
  auto: 0, ganado: 18, trigo: 12, carne: 28, lana: 22, madera: 10,
  carbon: 14, petroleo: 35, pasajeros: 8, maquinaria: 40,
};

export const LIVERY = { oeste: "#2d5a3d", central: "#8b1e1e", sud: "#1a3a6b", plata: "#4a4a4a" };

export const cityById = (id) => CITIES.find((c) => c.id === id);
export const vehicleById = (id) => VEHICLES.find((v) => v.id === id);
export const unlockedVehicles = (year) => VEHICLES.filter((v) => v.era <= year);

export function pickCargo(stock, isPort) {
  const entries = Object.entries(stock || {}).filter(([, n]) => n > 0);
  if (!entries.length) return isPort ? "pasajeros" : "trigo";
  entries.sort((a, b) => (CARGO_VALUE[b[0]] || 0) - (CARGO_VALUE[a[0]] || 0));
  return entries[0][0];
}
