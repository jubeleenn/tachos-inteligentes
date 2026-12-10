const UMBRAL_FIJO = 75;

const MapRenderer = {
  crearNodoTacho(tacho, seleccionadoId, ordenRuta, onSelect) {
    const div = document.createElement('div');
    const estaLleno = tacho.nivel >= UMBRAL_FIJO;

    div.className = `bin-node ${estaLleno ? 'is-full' : ''} ${
      tacho.id === seleccionadoId ? 'selected' : ''
    }`;
    div.dataset.binId = tacho.id;

    const idFormateado = String(tacho.id).padStart(2, '0');
    const subTexto = tacho.aula.startsWith('Hall')
      ? tacho.aula.replace('Hall ', '')
      : tacho.aula.startsWith('Pasillo')
      ? 'Acceso'
      : '';

    div.innerHTML = `
      ${ordenRuta ? `<span class="route-badge">${ordenRuta}</span>` : ''}
      <span class="bin-dot dot-${tacho.color}">#${idFormateado}</span>
      <div class="bin-info">
        <span class="bin-percent">${tacho.nivel}%</span>
        ${subTexto ? `<span class="bin-sub">${subTexto}</span>` : ''}
      </div>
    `;

    div.addEventListener('click', () => onSelect(tacho.id));
    return div;
  },

  renderizarPlano({ tachos, pisoActivo, seleccionadoId, ruta, onSelect }) {
    const contenedor = document.getElementById('planoContenido');
    contenedor.innerHTML = '';

    const tachosPiso = tachos.filter((t) => t.piso === pisoActivo);
    const mapaOrden = new Map();
    ruta.paradas.forEach((p) => {
      if (p.piso === pisoActivo) mapaOrden.set(p.id, p.orden);
    });

    // 1. HALL PRINCIPAL (Distribución horizontal superior conectada a los peines)
    const hallZone = document.createElement('div');
    hallZone.className = 'hall-zone';
    hallZone.innerHTML = `
      <div class="zone-title">
        <span>HALL / PASILLO PRINCIPAL (${pisoActivo}) — EJE DE CIRCULACIÓN</span>
        <span>${pisoActivo === 'PB' ? 'INICIO: CUARTO DE LIMPIEZA' : 'CONEXIÓN ESCALERA'}</span>
      </div>
    `;
    const hallBins = document.createElement('div');
    hallBins.className = 'hall-bins';

    tachosPiso
      .filter((t) => t.pasillo === 'Hall')
      .forEach((t) => {
        hallBins.appendChild(
          this.crearNodoTacho(t, seleccionadoId, mapaOrden.get(t.id), onSelect)
        );
      });
    hallZone.appendChild(hallBins);
    contenedor.appendChild(hallZone);

    // 2. CONECTORES ABIERTOS DESDE EL HALL HACIA CADA PEINE Y GYM
    const connectors = document.createElement('div');
    connectors.className = 'corridor-connectors';
    connectors.innerHTML = `
      <div class="connector-throat">↓ ACCESO ALA OESTE</div>
      <div class="connector-throat connector-naranja">↓ ACCESO PEINE 1</div>
      <div class="connector-throat connector-verde">↓ ACCESO PEINE 2</div>
      <div class="connector-throat connector-amarillo">↓ ACCESO PEINE 3</div>
    `;
    contenedor.appendChild(connectors);

    // 3. ZONA INFERIOR: Ala Gym + Peine 1, Peine 2 y Peine 3
    const lowerZones = document.createElement('div');
    lowerZones.className = 'lower-zones';

    const gymCol = document.createElement('div');
    gymCol.className = 'gym-corridor';
    gymCol.innerHTML = `<div class="stairs-badge">Escalera PB ↔ 1P</div>`;

    if (pisoActivo === 'PB') {
      const gymTacho = tachosPiso.find((t) => t.pasillo === 'Gym');
      const gymBox = document.createElement('div');
      gymBox.className = 'gym-box';
      gymBox.innerHTML = `<strong>GIMNASIO</strong>`;
      if (gymTacho) {
        gymBox.appendChild(
          this.crearNodoTacho(gymTacho, seleccionadoId, mapaOrden.get(gymTacho.id), onSelect)
        );
      }
      gymCol.appendChild(gymBox);
    } else {
      gymCol.innerHTML += `<div class="stairs-badge" style="opacity:0.55">Sin acceso Gym en 1P</div>`;
    }
    lowerZones.appendChild(gymCol);

    const peinesConfig = [
      { nombre: 'Peine 1', clase: 'peine-naranja', etiqueta: 'Naranja' },
      { nombre: 'Peine 2', clase: 'peine-verde', etiqueta: 'Verde' },
      { nombre: 'Peine 3', clase: 'peine-amarillo', etiqueta: 'Amarillo' }
    ];

    peinesConfig.forEach((cfg) => {
      const col = document.createElement('div');
      col.className = `peine-column ${cfg.clase}`;

      const tachosPeine = tachosPiso.filter((t) => t.pasillo === cfg.nombre);
      const tachoPasillo = tachosPeine.find((t) => t.aula.startsWith('Pasillo'));
      const tachosAulas = tachosPeine.filter((t) => t.aula.startsWith('Aula'));

      const header = document.createElement('div');
      header.className = 'peine-header';
      header.innerHTML = `<span>${cfg.nombre}</span><small>${cfg.etiqueta}</small>`;
      col.appendChild(header);

      if (tachoPasillo) {
        col.appendChild(
          this.crearNodoTacho(
            tachoPasillo,
            seleccionadoId,
            mapaOrden.get(tachoPasillo.id),
            onSelect
          )
        );
      }

      tachosAulas.forEach((tAula) => {
        const row = document.createElement('div');
        row.className = 'classroom-row';
        row.innerHTML = `<span class="classroom-label">${tAula.aula}</span>`;
        row.appendChild(
          this.crearNodoTacho(tAula, seleccionadoId, mapaOrden.get(tAula.id), onSelect)
        );
        col.appendChild(row);
      });

      lowerZones.appendChild(col);
    });

    contenedor.appendChild(lowerZones);
    requestAnimationFrame(() => this.dibujarLineasRuta(ruta.paradas, pisoActivo));
  },

  dibujarLineasRuta(paradas, pisoActivo) {
    const svg = document.getElementById('rutaSvg');
    const contenedor = document.getElementById('planoEdificio');
    svg.innerHTML = '';

    const paradasPiso = paradas.filter((p) => p.piso === pisoActivo);
    if (paradasPiso.length < 2) return;

    const rectBase = contenedor.getBoundingClientRect();
    const hallEl = contenedor.querySelector('.hall-bins');
    const hallRect = hallEl ? hallEl.getBoundingClientRect() : null;
    const hallCorridorY = hallRect ? hallRect.bottom - rectBase.top + 8 : 95;

    const nodos = paradasPiso
      .map((p) => {
        const el = contenedor.querySelector(`[data-bin-id="${p.id}"]`);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          pasillo: p.pasillo,
          x: r.left - rectBase.left + r.width / 2,
          y: r.top - rectBase.top + r.height / 2
        };
      })
      .filter(Boolean);

    if (nodos.length < 2) return;

    // Construir trayectoria ortogonal pasando obligatoriamente por el Hall al cambiar de sector
    const puntosRuta = [`${nodos[0].x},${nodos[0].y}`];
    for (let i = 0; i < nodos.length - 1; i++) {
      const actual = nodos[i];
      const siguiente = nodos[i + 1];

      if (actual.pasillo !== siguiente.pasillo) {
        if (actual.pasillo !== 'Hall') {
          puntosRuta.push(`${actual.x},${hallCorridorY}`);
        }
        if (siguiente.pasillo !== 'Hall') {
          puntosRuta.push(`${siguiente.x},${hallCorridorY}`);
        }
      }
      puntosRuta.push(`${siguiente.x},${siguiente.y}`);
    }

    const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    polyline.setAttribute('points', puntosRuta.join(' '));
    polyline.setAttribute('fill', 'none');
    polyline.setAttribute('stroke', '#3b82f6');
    polyline.setAttribute('stroke-width', '3');
    polyline.setAttribute('stroke-dasharray', '7 5');
    polyline.setAttribute('stroke-linecap', 'round');
    polyline.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(polyline);
  }
};
