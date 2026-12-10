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

    // 1. HALL PRINCIPAL
    const hallZone = document.createElement('div');
    hallZone.className = 'hall-zone';
    hallZone.innerHTML = `
      <div class="zone-title">
        <span>HALL / PASILLO PRINCIPAL (${pisoActivo}) — EJE DE CIRCULACIÓN</span>
        <span id="puntoOrigenPiso" class="start-pill">
          ${pisoActivo === 'PB' ? '● INICIO: CUARTO DE LIMPIEZA' : '● LLEGADA: ESCALERA DESDE PB'}
        </span>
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
      <div class="connector-throat">↓ ALA OESTE</div>
      <div class="connector-throat connector-naranja">↓ DESDE HALL</div>
      <div class="connector-throat connector-verde">↓ DESDE HALL</div>
      <div class="connector-throat connector-amarillo">↓ DESDE HALL</div>
    `;
    contenedor.appendChild(connectors);

    // 3. ZONA INFERIOR: Ala Gym + Peine 1, Peine 2 y Peine 3
    const lowerZones = document.createElement('div');
    lowerZones.className = 'lower-zones';

    const gymCol = document.createElement('div');
    gymCol.className = 'gym-corridor';
    gymCol.innerHTML = `<div class="stairs-badge">${pisoActivo === 'PB' ? 'Escalera sube a 1P ↑' : 'Escalera baja a PB ↓'}</div>`;

    if (pisoActivo === 'PB') {
      const gymTacho = tachosPiso.find((t) => t.pasillo === 'Gym');
      const gymBox = document.createElement('div');
      gymBox.className = 'gym-box';
      gymBox.innerHTML = `<strong>GIMNASIO (PB)</strong>`;
      if (gymTacho) {
        gymBox.appendChild(
          this.crearNodoTacho(gymTacho, seleccionadoId, mapaOrden.get(gymTacho.id), onSelect)
        );
      }
      gymCol.appendChild(gymBox);
    } else {
      gymCol.innerHTML += `<div class="stairs-badge" style="opacity:0.55">Nivel superior (1P)</div>`;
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
      col.dataset.peineCol = cfg.nombre;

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
    requestAnimationFrame(() => this.dibujarRutaLimpia(ruta.paradas, pisoActivo));
  },

  /**
   * Dibuja un trazado arquitectónico limpio por los carriles de pasillo:
   * - Eje horizontal del Hall (debajo de los tachos del Hall)
   * - Carril lateral derecho dentro de cada Peine (sin cruzar por encima de las aulas)
   * - Esquinas redondeadas suaves y flecha direccional
   */
  dibujarRutaLimpia(paradas, pisoActivo) {
    const svg = document.getElementById('rutaSvg');
    const contenedor = document.getElementById('planoEdificio');
    if (!svg || !contenedor) return;
    svg.innerHTML = '';

    const paradasPiso = paradas.filter((p) => p.piso === pisoActivo);
    if (paradasPiso.length === 0) return;

    const rectBase = contenedor.getBoundingClientRect();
    const hallZoneEl = contenedor.querySelector('.hall-zone');
    const hallRect = hallZoneEl.getBoundingClientRect();
    // Carril de circulación del Hall: justo en la parte inferior del Hall
    const hallLaneY = hallRect.bottom - rectBase.top - 11;

    // Obtener coordenadas X del carril lateral derecho de cada Peine
    const laneXPorPeine = {};
    ['Peine 1', 'Peine 2', 'Peine 3'].forEach((nombre) => {
      const colEl = contenedor.querySelector(`[data-peine-col="${nombre}"]`);
      if (colEl) {
        const r = colEl.getBoundingClientRect();
        laneXPorPeine[nombre] = r.right - rectBase.left - 11;
      }
    });

    // Punto de origen del piso (Cuarto de limpieza a la izquierda del Hall)
    const origenPt = {
      pasillo: 'Hall',
      x: hallRect.left - rectBase.left + 26,
      y: hallLaneY
    };

    const objetivos = paradasPiso
      .map((p) => {
        const el = contenedor.querySelector(`[data-bin-id="${p.id}"]`);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          pasillo: p.pasillo,
          x: r.left - rectBase.left + r.width / 2,
          y: r.top - rectBase.top + r.height / 2,
          rightEdge: r.right - rectBase.left
        };
      })
      .filter(Boolean);

    if (objetivos.length === 0) return;

    // Construir secuencia limpia de vértices por los carriles
    const pts = [{ x: origenPt.x, y: origenPt.y }];
    let pasilloActual = 'Hall';

    objetivos.forEach((obj) => {
      if (obj.pasillo === 'Hall') {
        if (pasilloActual !== 'Hall') {
          const prevLaneX = laneXPorPeine[pasilloActual] || pts[pts.length - 1].x;
          pts.push({ x: prevLaneX, y: hallLaneY });
        }
        pts.push({ x: obj.x, y: hallLaneY });
        pts.push({ x: obj.x, y: obj.y });
        pts.push({ x: obj.x, y: hallLaneY });
        pasilloActual = 'Hall';
      } else if (obj.pasillo === 'Gym') {
        if (pasilloActual !== 'Hall') {
          const prevLaneX = laneXPorPeine[pasilloActual] || pts[pts.length - 1].x;
          pts.push({ x: prevLaneX, y: hallLaneY });
        }
        pts.push({ x: obj.x, y: hallLaneY });
        pts.push({ x: obj.x, y: obj.y });
        pasilloActual = 'Gym';
      } else {
        // Es un Peine (1, 2 o 3): usar su carril lateral dedicado sin tapar las aulas
        const laneX = laneXPorPeine[obj.pasillo] || obj.rightEdge + 8;
        if (pasilloActual !== obj.pasillo) {
          if (pasilloActual !== 'Hall') {
            const prevLaneX = laneXPorPeine[pasilloActual] || pts[pts.length - 1].x;
            pts.push({ x: prevLaneX, y: hallLaneY });
          }
          pts.push({ x: laneX, y: hallLaneY });
        }
        // Bajar por el carril lateral hasta la altura del aula y entrar corto hacia el tacho
        pts.push({ x: laneX, y: obj.y });
        pts.push({ x: obj.rightEdge - 4, y: obj.y });
        pts.push({ x: laneX, y: obj.y });
        pasilloActual = obj.pasillo;
      }
    });

    // Eliminar puntos duplicados consecutivos
    const limpios = pts.filter(
      (pt, i) => i === 0 || Math.hypot(pt.x - pts[i - 1].x, pt.y - pts[i - 1].y) > 2
    );

    // Generar path SVG con esquinas redondeadas suaves (radio 7px)
    const d = this.generarPathRedondeado(limpios, 7);

    // Definición de marcador de flecha sutil
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <marker id="arrowHead" viewBox="0 0 10 10" refX="7" refY="5"
              markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#38bdf8" />
      </marker>
    `;
    svg.appendChild(defs);

    // Trazo base sutil (halo suave)
    const glowPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    glowPath.setAttribute('d', d);
    glowPath.setAttribute('fill', 'none');
    glowPath.setAttribute('stroke', 'rgba(56, 189, 248, 0.22)');
    glowPath.setAttribute('stroke-width', '6');
    glowPath.setAttribute('stroke-linecap', 'round');
    glowPath.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(glowPath);

    // Trazo principal limpio y fino
    const mainPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    mainPath.setAttribute('d', d);
    mainPath.setAttribute('fill', 'none');
    mainPath.setAttribute('stroke', '#38bdf8');
    mainPath.setAttribute('stroke-width', '2.4');
    mainPath.setAttribute('stroke-linecap', 'round');
    mainPath.setAttribute('stroke-linejoin', 'round');
    mainPath.setAttribute('marker-end', 'url(#arrowHead)');
    svg.appendChild(mainPath);

    // Punto de inicio circular
    const startDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    startDot.setAttribute('cx', limpios[0].x);
    startDot.setAttribute('cy', limpios[0].y);
    startDot.setAttribute('r', '4.5');
    startDot.setAttribute('fill', '#38bdf8');
    startDot.setAttribute('stroke', '#0b111e');
    startDot.setAttribute('stroke-width', '1.5');
    svg.appendChild(startDot);
  },

  generarPathRedondeado(puntos, radio) {
    if (puntos.length < 2) return '';
    let d = `M ${puntos[0].x} ${puntos[0].y}`;

    for (let i = 1; i < puntos.length - 1; i++) {
      const p0 = puntos[i - 1];
      const p1 = puntos[i];
      const p2 = puntos[i + 1];

      const v1x = p0.x - p1.x;
      const v1y = p0.y - p1.y;
      const v2x = p2.x - p1.x;
      const v2y = p2.y - p1.y;

      const len1 = Math.hypot(v1x, v1y);
      const len2 = Math.hypot(v2x, v2y);
      const r = Math.min(radio, len1 / 2, len2 / 2);

      if (r < 1) {
        d += ` L ${p1.x} ${p1.y}`;
        continue;
      }

      const startX = p1.x + (v1x / len1) * r;
      const startY = p1.y + (v1y / len1) * r;
      const endX = p1.x + (v2x / len2) * r;
      const endY = p1.y + (v2y / len2) * r;

      d += ` L ${startX} ${startY} Q ${p1.x} ${p1.y} ${endX} ${endY}`;
    }

    const last = puntos[puntos.length - 1];
    d += ` L ${last.x} ${last.y}`;
    return d;
  }
};
