const UMBRAL_FIJO = 75;

function obtenerCoordenadasTacho(tacho) {
  if (tacho.pasillo === 'Hall') {
    if (tacho.aula.includes('Izquierda')) return { x: 4, y: 2 };
    if (tacho.aula.includes('Centro')) return { x: 34, y: 2 };
    return { x: 68, y: 2 };
  }

  if (tacho.pasillo === 'Gym') {
    return { x: 6, y: 36 };
  }

  const peineX = {
    'Peine 1': 24,
    'Peine 2': 46,
    'Peine 3': 68
  }[tacho.pasillo] || 24;

  if (tacho.aula.startsWith('Pasillo')) {
    return { x: peineX, y: 11 };
  }

  const match = tacho.aula.match(/(\d)$/);
  const idxAula = match ? Number(match[1]) : 1;
  return { x: peineX, y: 12 + idxAula * 7 };
}

function distanciaCaminando(a, b) {
  const ESCALERA = { x: 8, y: 4 };

  if (a.piso !== b.piso) {
    const distAEscalera = distanciaMismoPiso(a.coords, ESCALERA);
    const distDesdeEscalera = distanciaMismoPiso(ESCALERA, b.coords);
    return distAEscalera + 12 + distDesdeEscalera;
  }

  return distanciaMismoPiso(a.coords, b.coords, a.pasillo === b.pasillo);
}

function distanciaMismoPiso(c1, c2, mismoPasillo = false) {
  const HALL_Y = 4;
  if (mismoPasillo || (c1.y <= 6 && c2.y <= 6)) {
    return Math.abs(c1.x - c2.x) + Math.abs(c1.y - c2.y);
  }
  return (c1.y - HALL_Y) + Math.abs(c1.x - c2.x) + (c2.y - HALL_Y);
}

function calcularRutaMinima(tachos) {
  const inicio = {
    id: 0,
    aula: 'Cuarto de Limpieza (Inicio)',
    pasillo: 'Hall',
    piso: 'PB',
    coords: { x: 2, y: 2 }
  };

  const pendientes = tachos
    .filter((t) => t.nivel >= UMBRAL_FIJO)
    .map((t) => ({
      ...t,
      coords: obtenerCoordenadasTacho(t)
    }));

  if (pendientes.length === 0) {
    return {
      umbral: UMBRAL_FIJO,
      totalPendientes: 0,
      distanciaTotalMetros: 0,
      tiempoEstimadoMin: 0,
      sectoresOmitidos: [
        'PB - Hall', 'PB - Gym', 'PB - Peine 1', 'PB - Peine 2', 'PB - Peine 3',
        '1P - Hall', '1P - Peine 1', '1P - Peine 2', '1P - Peine 3'
      ],
      paradas: []
    };
  }

  const noVisitados = [...pendientes];
  const ruta = [];
  let actual = inicio;

  while (noVisitados.length > 0) {
    let mejorIdx = 0;
    let mejorDist = Infinity;

    for (let i = 0; i < noVisitados.length; i++) {
      const d = distanciaCaminando(actual, noVisitados[i]);
      if (d < mejorDist) {
        mejorDist = d;
        mejorIdx = i;
      }
    }

    const siguiente = noVisitados.splice(mejorIdx, 1)[0];
    ruta.push(siguiente);
    actual = siguiente;
  }

  let mejoro = true;
  while (mejoro && ruta.length > 2) {
    mejoro = false;
    for (let i = 0; i < ruta.length - 1; i++) {
      for (let j = i + 1; j < ruta.length; j++) {
        const antes = costoRuta([inicio, ...ruta]);
        const candidata = [
          ...ruta.slice(0, i),
          ...ruta.slice(i, j + 1).reverse(),
          ...ruta.slice(j + 1)
        ];
        const despues = costoRuta([inicio, ...candidata]);
        if (despues < antes) {
          ruta.splice(0, ruta.length, ...candidata);
          mejoro = true;
        }
      }
    }
  }

  let distanciaTotal = 0;
  let previo = inicio;
  const paradas = ruta.map((tacho, idx) => {
    const tramo = Math.round(distanciaCaminando(previo, tacho));
    distanciaTotal += tramo;
    previo = tacho;
    return {
      orden: idx + 1,
      id: tacho.id,
      aula: tacho.aula,
      pasillo: tacho.pasillo,
      piso: tacho.piso,
      color: tacho.color,
      nivel: tacho.nivel,
      distanciaDesdeAnterior: tramo,
      coords: tacho.coords
    };
  });

  const sectoresConTrabajo = new Set(paradas.map((p) => `${p.piso} - ${p.pasillo}`));
  const todosSectores = [
    'PB - Hall', 'PB - Gym', 'PB - Peine 1', 'PB - Peine 2', 'PB - Peine 3',
    '1P - Hall', '1P - Peine 1', '1P - Peine 2', '1P - Peine 3'
  ];
  const sectoresOmitidos = todosSectores.filter((s) => !sectoresConTrabajo.has(s));

  return {
    umbral: UMBRAL_FIJO,
    totalPendientes: paradas.length,
    distanciaTotalMetros: distanciaTotal,
    tiempoEstimadoMin: Math.max(1, Math.round(distanciaTotal / 55 + paradas.length * 0.8)),
    sectoresOmitidos,
    paradas
  };
}

function costoRuta(nodos) {
  let total = 0;
  for (let i = 0; i < nodos.length - 1; i++) {
    total += distanciaCaminando(nodos[i], nodos[i + 1]);
  }
  return total;
}

module.exports = { calcularRutaMinima, UMBRAL_FIJO };
