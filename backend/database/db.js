const fs = require('fs');
const path = require('path');

const PB_URL = process.env.PB_URL || 'http://10.56.2.41:8090';
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'tachos.json');

function generarDatosIniciales() {
  const tachos = [];
  let idCounter = 1;
  const pisos = ['PB', '1P'];
  const peines = [
    { nombre: 'Peine 1', color: 'naranja', prefijoAula: 1 },
    { nombre: 'Peine 2', color: 'verde', prefijoAula: 2 },
    { nombre: 'Peine 3', color: 'amarillo', prefijoAula: 3 }
  ];
  const nivelesDemo = [
    85, 20, 92, 78,
    88, 30, 15, 81, 45, 95,
    10, 84, 40, 25, 90, 50,
    60, 18, 86, 33, 79, 12,
    25, 82, 30,
    40, 89, 22, 65, 91, 14,
    77, 35, 83, 19, 48, 27,
    15, 55, 20, 94, 62, 80
  ];
  const getNivel = (idx) => nivelesDemo[idx - 1] ?? 20;

  for (const piso of pisos) {
    const pisoNum = piso === 'PB' ? '0' : '1';
    ['Hall Izquierda', 'Hall Centro', 'Hall Derecha'].forEach((sector) => {
      tachos.push({ id: idCounter, color: 'neutro', nivel: getNivel(idCounter), aula: sector, pasillo: 'Hall', piso });
      idCounter++;
    });
    if (piso === 'PB') {
      tachos.push({ id: idCounter, color: 'neutro', nivel: getNivel(idCounter), aula: 'Gimnasio Principal', pasillo: 'Gym', piso: 'PB' });
      idCounter++;
    }
    for (const peine of peines) {
      tachos.push({ id: idCounter, color: peine.color, nivel: getNivel(idCounter), aula: `Pasillo ${peine.nombre}`, pasillo: peine.nombre, piso });
      idCounter++;
      for (let numAula = 1; numAula <= 5; numAula++) {
        tachos.push({ id: idCounter, color: peine.color, nivel: getNivel(idCounter), aula: `Aula ${pisoNum}${peine.prefijoAula}${numAula}`, pasillo: peine.nombre, piso });
        idCounter++;
      }
    }
  }
  return tachos;
}

function initDB() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(generarDatosIniciales(), null, 2), 'utf-8');
  }
}

function getLocalTachos() {
  initDB();
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}

function saveLocalTachos(tachos) {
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

// Intenta leer de PocketBase (timeout 1.5s); si no responde, usa los datos locales sin romper la app
async function getAllTachos() {
  try {
    const res = await fetch(
      `${PB_URL}/api/collections/tachos/records?perPage=100&expand=ubicacion`,
      { signal: AbortSignal.timeout(1500) }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.items || data.items.length === 0) return getLocalTachos();
    return data.items.map((item, idx) => normalizarTachoPB(item, idx)).sort((a, b) => a.id - b.id);
  } catch {
    return getLocalTachos();
  }
}

async function updateTachoNivel(id, nivel) {
  const nuevoNivel = Math.max(0, Math.min(100, Math.round(Number(nivel))));

  // Actualizar respaldo local siempre
  const locales = getLocalTachos();
  const idxLocal = locales.findIndex((t) => t.id === Number(id));
  if (idxLocal !== -1) {
    locales[idxLocal].nivel = nuevoNivel;
    saveLocalTachos(locales);
  }

  // Intentar sincronizar también con PocketBase si está activo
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
    // Si PocketBase está apagado, devuelve el local actualizado
  }

  return idxLocal !== -1 ? locales[idxLocal] : null;
}

async function resetTachosDemo() {
  const inicial = generarDatosIniciales();
  saveLocalTachos(inicial);
  return inicial;
}

module.exports = { initDB, getAllTachos, updateTachoNivel, resetTachosDemo };
