const fs = require('fs');
const path = require('path');

const PB_URL = process.env.PB_URL || 'http://127.0.0.1:8090';
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'tachos.json');

// Estado de telemetría para diagnóstico visual en la web
const estadoSistema = {
  ultimaLecturaESP32: null,
  ultimoTachoESP32: null,
  ultimaDistanciaCm: null,
  pbConectado: false,
  pbRegistros: 0,
  pbError: null
};

function generarBase43Tachos(nivelesPersonalizados = []) {
  const tachos = [];
  let idCounter = 1;
  const pisos = ['PB', '1P'];
  const peines = [
    { nombre: 'Peine 1', color: 'naranja', prefijoAula: 1 },
    { nombre: 'Peine 2', color: 'verde', prefijoAula: 2 },
    { nombre: 'Peine 3', color: 'amarillo', prefijoAula: 3 }
  ];

  for (const piso of pisos) {
    const pisoNum = piso === 'PB' ? '0' : '1';
    ['Hall Izquierda', 'Hall Centro', 'Hall Derecha'].forEach((sector) => {
      tachos.push({
        id: idCounter,
        color: 'neutro',
        nivel: nivelesPersonalizados[idCounter - 1] ?? 15,
        aula: sector,
        pasillo: 'Hall',
        piso
      });
      idCounter++;
    });

    if (piso === 'PB') {
      tachos.push({
        id: idCounter,
        color: 'neutro',
        nivel: nivelesPersonalizados[idCounter - 1] ?? 20,
        aula: 'Gimnasio Principal',
        pasillo: 'Gym',
        piso: 'PB'
      });
      idCounter++;
    }

    for (const peine of peines) {
      tachos.push({
        id: idCounter,
        color: peine.color,
        nivel: nivelesPersonalizados[idCounter - 1] ?? 10,
        aula: `Pasillo ${peine.nombre}`,
        pasillo: peine.nombre,
        piso
      });
      idCounter++;

      for (let numAula = 1; numAula <= 5; numAula++) {
        tachos.push({
          id: idCounter,
          color: peine.color,
          nivel: nivelesPersonalizados[idCounter - 1] ?? 15,
          aula: `Aula ${pisoNum}${peine.prefijoAula}${numAula}`,
          pasillo: peine.nombre,
          piso
        });
        idCounter++;
      }
    }
  }
  return tachos;
}

// Almacén aislado en memoria exclusivamente para la pestaña de Pruebas y Mocks
let mockTachos = generarBase43Tachos([
  85, 20, 92, 78,
  88, 30, 15, 81, 45, 95,
  10, 84, 40, 25, 90, 50,
  60, 18, 86, 33, 79, 12,
  25, 82, 30,
  40, 89, 22, 65, 91, 14,
  77, 35, 83, 19, 48, 27,
  15, 55, 20, 94, 62, 80
]);

function aplicarEscenarioMock(nombreEscenario) {
  const base = generarBase43Tachos();

  if (nombreEscenario === 'vacio') {
    mockTachos = base.map((t) => ({ ...t, nivel: Math.floor(Math.random() * 45) }));
  } else if (nombreEscenario === 'solo_peine3') {
    // Prueba si el algoritmo ignora Peine 1, Peine 2 y Gym y va directo al Peine 3
    mockTachos = base.map((t) => {
      if (t.piso === 'PB' && t.pasillo === 'Peine 3' && (t.id === 18 || t.id === 21)) {
        return { ...t, nivel: 92 };
      }
      return { ...t, nivel: 20 };
    });
  } else if (nombreEscenario === 'cruzado_pisos') {
    // Prueba subida por escalera y cruce entre extremos opuestos
    const idsLlenos = new Set([3, 10, 24, 29, 41]);
    mockTachos = base.map((t) => ({
      ...t,
      nivel: idsLlenos.has(t.id) ? 88 : 18
    }));
  } else if (nombreEscenario === 'hall_gym') {
    // Prueba sector oeste (Hall + Gym PB) sin entrar a ningún peine
    const idsLlenos = new Set([1, 2, 4]);
    mockTachos = base.map((t) => ({
      ...t,
      nivel: idsLlenos.has(t.id) ? 94 : 12
    }));
  } else if (nombreEscenario === 'aleatorio') {
    mockTachos = base.map((t) => ({
      ...t,
      nivel: Math.random() < 0.25 ? Math.floor(76 + Math.random() * 24) : Math.floor(5 + Math.random() * 60)
    }));
  } else {
    // 'mixto_default'
    const nivelesDefault = [
      85, 20, 92, 78,
      88, 30, 15, 81, 45, 95,
      10, 84, 40, 25, 90, 50,
      60, 18, 86, 33, 79, 12,
      25, 82, 30,
      40, 89, 22, 65, 91, 14,
      77, 35, 83, 19, 48, 27,
      15, 55, 20, 94, 62, 80
    ];
    mockTachos = generarBase43Tachos(nivelesDefault);
  }

  return mockTachos;
}

function getMockTachos() {
  return mockTachos;
}

function updateMockTacho(id, nivel) {
  const idx = mockTachos.findIndex((t) => t.id === Number(id));
  if (idx === -1) return null;
  mockTachos[idx].nivel = Math.max(0, Math.min(100, Math.round(Number(nivel))));
  return mockTachos[idx];
}

function initDB() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(generarBase43Tachos(), null, 2), 'utf-8');
  }
}

function getLocalFallbackTachos() {
  initDB();
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}

function saveLocalFallbackTachos(tachos) {
  initDB();
  fs.writeFileSync(DB_FILE, JSON.stringify(tachos, null, 2), 'utf-8');
}

function normalizarTachoPB(record, index) {
  const ubi = record.expand?.ubicacion || {};
  const num = Number(record.numero ?? record.num ?? record.tacho_id ?? index + 1);
  const pasillo = ubi.pasillo || record.pasillo || 'Hall';
  const colorPorPasillo = { 'Peine 1': 'naranja', 'Peine 2': 'verde', 'Peine 3': 'amarillo' };

  return {
    pbId: record.id,
    id: num,
    color: (record.color || ubi.color || colorPorPasillo[pasillo] || 'neutro').toLowerCase(),
    nivel: Number(record.nivel ?? record.porcentaje ?? record.llenado ?? 0),
    aula: ubi.aula || ubi.nombre || record.aula || `Tacho #${num}`,
    pasillo,
    piso: ubi.piso || record.piso || 'PB'
  };
}

async function getAllTachos() {
  try {
    const res = await fetch(
      `${PB_URL}/api/collections/tachos/records?perPage=100&expand=ubicacion`,
      { signal: AbortSignal.timeout(1500) }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const items = data.items || [];

    estadoSistema.pbConectado = true;
    estadoSistema.pbRegistros = items.length;
    estadoSistema.pbError = null;

    if (items.length === 0) return getLocalFallbackTachos();
    return items.map((item, idx) => normalizarTachoPB(item, idx)).sort((a, b) => a.id - b.id);
  } catch (err) {
    estadoSistema.pbConectado = false;
    estadoSistema.pbError = err.message;
    return getLocalFallbackTachos();
  }
}

async function updateTachoNivel(id, nivel, esLecturaHardware = false, distanciaCm = null) {
  const nuevoNivel = Math.max(0, Math.min(100, Math.round(Number(nivel))));

  if (esLecturaHardware) {
    estadoSistema.ultimaLecturaESP32 = new Date().toISOString();
    estadoSistema.ultimoTachoESP32 = Number(id);
    estadoSistema.ultimaDistanciaCm = distanciaCm;
  }

  // Actualizar respaldo local
  const locales = getLocalFallbackTachos();
  const idxLocal = locales.findIndex((t) => t.id === Number(id));
  if (idxLocal !== -1) {
    locales[idxLocal].nivel = nuevoNivel;
    saveLocalFallbackTachos(locales);
  }

  // Sincronizar con PocketBase si está activo
  try {
    const tachos = await getAllTachos();
    const objetivo = tachos.find((t) => t.id === Number(id));
    if (objetivo?.pbId) {
      const res = await fetch(`${PB_URL}/api/collections/tachos/records/${objetivo.pbId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nivel: nuevoNivel }),
        signal: AbortSignal.timeout(1500)
      });
      if (res.ok) {
        const updated = await res.json();
        return normalizarTachoPB(updated, objetivo.id - 1);
      }
    }
  } catch {
    // Fallback silencioso
  }

  return idxLocal !== -1 ? locales[idxLocal] : null;
}

function getEstadoSistema() {
  return {
    pbUrl: PB_URL,
    ...estadoSistema
  };
}

module.exports = {
  initDB,
  getAllTachos,
  updateTachoNivel,
  getMockTachos,
  updateMockTacho,
  aplicarEscenarioMock,
  getEstadoSistema
};
