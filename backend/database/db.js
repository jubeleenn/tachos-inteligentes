const PB_URL = process.env.PB_URL || 'http://10.56.2.41:8090';

// Adapta cada registro de PocketBase (tachos + expand.ubicacion) al formato de la app
function normalizarTacho(record, index) {
  const ubi = record.expand?.ubicacion || {};

  // Detecta el número de tacho (1..43) ya sea por campo numérico o por orden
  const num = Number(record.numero ?? record.num ?? record.tacho_id ?? index + 1);

  const pasillo = ubi.pasillo || record.pasillo || 'Hall';
  const colorPorPasillo = {
    'Peine 1': 'naranja',
    'Peine 2': 'verde',
    'Peine 3': 'amarillo'
  };

  return {
    pbId: record.id, // ID interno de 15 caracteres de PocketBase (necesario para PATCH)
    id: num,
    color: (record.color || ubi.color || colorPorPasillo[pasillo] || 'neutro').toLowerCase(),
    nivel: Number(record.nivel ?? record.porcentaje ?? record.llenado ?? 0),
    aula: ubi.aula || ubi.nombre || record.aula || `Tacho #${num}`,
    pasillo,
    piso: ubi.piso || record.piso || 'PB'
  };
}

async function getAllTachos() {
  const res = await fetch(
    `${PB_URL}/api/collections/tachos/records?perPage=100&expand=ubicacion`
  );
  if (!res.ok) {
    throw new Error(`Error consultando PocketBase (${res.status})`);
  }
  const data = await res.json();
  const items = data.items || [];
  return items
    .map((item, idx) => normalizarTacho(item, idx))
    .sort((a, b) => a.id - b.id);
}

async function updateTachoNivel(id, nivel) {
  const tachos = await getAllTachos();
  const objetivo = tachos.find((t) => t.id === Number(id));
  if (!objetivo) return null;

  const nuevoNivel = Math.max(0, Math.min(100, Math.round(Number(nivel))));

  const res = await fetch(
    `${PB_URL}/api/collections/tachos/records/${objetivo.pbId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nivel: nuevoNivel })
    }
  );

  if (!res.ok) {
    throw new Error(`No se pudo actualizar el tacho en PocketBase (${res.status})`);
  }

  const updated = await res.json();
  return normalizarTacho(updated, objetivo.id - 1);
}

async function resetTachosDemo() {
  const tachos = await getAllTachos();
  for (const t of tachos) {
    await fetch(`${PB_URL}/api/collections/tachos/records/${t.pbId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nivel: 0 })
    });
  }
  return getAllTachos();
}

function initDB() {
  console.log(`Conectado a PocketBase en: ${PB_URL}`);
}

module.exports = {
  initDB,
  getAllTachos,
  updateTachoNivel,
  resetTachosDemo
};
