const fs = require('fs');
const path = require('path');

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
    85, 20, 92,
    78,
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
      tachos.push({
        id: idCounter,
        color: 'neutro',
        nivel: getNivel(idCounter),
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
        nivel: getNivel(idCounter),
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
        nivel: getNivel(idCounter),
        aula: `Pasillo ${peine.nombre}`,
        pasillo: peine.nombre,
        piso
      });
      idCounter++;

      for (let numAula = 1; numAula <= 5; numAula++) {
        const codigoAula = `Aula ${pisoNum}${peine.prefijoAula}${numAula}`;
        tachos.push({
          id: idCounter,
          color: peine.color,
          nivel: getNivel(idCounter),
          aula: codigoAula,
          pasillo: peine.nombre,
          piso
        });
        idCounter++;
      }
    }
  }

  return tachos;
}

function initDB() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const inicial = generarDatosIniciales();
    fs.writeFileSync(DB_FILE, JSON.stringify(inicial, null, 2), 'utf-8');
  }
}

function getAllTachos() {
  initDB();
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  return JSON.parse(raw);
}

function saveAllTachos(tachos) {
  fs.writeFileSync(DB_FILE, JSON.stringify(tachos, null, 2), 'utf-8');
}

function updateTachoNivel(id, nivel) {
  const tachos = getAllTachos();
  const index = tachos.findIndex((t) => t.id === Number(id));
  if (index === -1) return null;

  tachos[index].nivel = Math.max(0, Math.min(100, Math.round(Number(nivel))));
  saveAllTachos(tachos);
  return tachos[index];
}

function resetTachosDemo() {
  const inicial = generarDatosIniciales();
  saveAllTachos(inicial);
  return inicial;
}

module.exports = {
  initDB,
  getAllTachos,
  updateTachoNivel,
  resetTachosDemo
};
