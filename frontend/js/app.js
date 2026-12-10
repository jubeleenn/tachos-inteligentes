const state = {
  modo: 'real', // 'real' | 'pruebas'
  tachos: [],
  ruta: null,
  pisoActivo: 'PB',
  seleccionadoId: 1
};

async function recargarTodo() {
  const [tachos, ruta] = await Promise.all([
    API.obtenerTachos(state.modo),
    API.obtenerRutaMinima(state.modo)
  ]);

  state.tachos = tachos;
  state.ruta = ruta;

  actualizarKPIs();
  actualizarPanelSensor();
  actualizarListaRuta();
  renderizarTablaBD();

  MapRenderer.renderizarPlano({
    tachos: state.tachos,
    pisoActivo: state.pisoActivo,
    seleccionadoId: state.seleccionadoId,
    ruta: state.ruta,
    onSelect: (id) => {
      state.seleccionadoId = id;
      recargarTodo();
    }
  });

  if (state.modo === 'pruebas') {
    actualizarDiagnostico();
  }
}

async function actualizarDiagnostico() {
  try {
    const est = await API.obtenerEstadoSistema();
    const pbEl = document.getElementById('statusPB');
    const espEl = document.getElementById('statusESP');

    if (est.pbConectado) {
      pbEl.className = 'status-pill ok';
      pbEl.textContent = `● Conectado (${est.pbRegistros} registros)`;
    } else {
      pbEl.className = 'status-pill warn';
      pbEl.textContent = `● Desconectado (${est.pbError || 'sin respuesta'})`;
    }

    if (est.ultimaLecturaESP32) {
      const hora = new Date(est.ultimaLecturaESP32).toLocaleTimeString();
      espEl.className = 'status-pill ok';
      espEl.textContent = `● Tacho #${est.ultimoTachoESP32} (${est.ultimaDistanciaCm}cm) a las ${hora}`;
    } else {
      espEl.className = 'status-pill muted';
      espEl.textContent = 'Sin lecturas físicas aún';
    }
  } catch {
    // Ignorar error transitorio
  }
}

function actualizarKPIs() {
  const alertasPB = state.tachos.filter((t) => t.piso === 'PB' && t.nivel >= 75).length;
  const alertas1P = state.tachos.filter((t) => t.piso === '1P' && t.nivel >= 75).length;

  const recorridoTradicional = 420; // Distancia aproximada revisando todos los pasillos
  const ahorroPct = Math.max(0, Math.round((1 - state.ruta.distanciaTotalMetros / recorridoTradicional) * 100));

  document.getElementById('kpiPendientes').textContent = state.ruta.totalPendientes;
  document.getElementById('kpiTotal').textContent = `PB: ${alertasPB} alertas • 1P: ${alertas1P} alertas`;
  document.getElementById('kpiDistancia').textContent = `${state.ruta.distanciaTotalMetros} m`;
  document.getElementById('kpiComparativa').textContent = `Ahorra ${ahorroPct}% vs. revisar todo (~${recorridoTradicional}m)`;
  document.getElementById('kpiAhorro').textContent = `${state.ruta.sectoresOmitidos.length} sectores`;

  document.getElementById('badgeCountPB').textContent = alertasPB;
  document.getElementById('badgeCount1P').textContent = alertas1P;
}

function actualizarPanelSensor() {
  const tacho = state.tachos.find((t) => t.id === state.seleccionadoId) || state.tachos[0];
  if (!tacho) return;

  const alturaTachoCm = 60;
  const distanciaCm = Math.round(alturaTachoCm * (1 - tacho.nivel / 100));

  document.getElementById('selectedIdBadge').textContent = `#${String(tacho.id).padStart(2, '0')}`;
  document.getElementById('selectedLocation').textContent = `${tacho.aula} • ${tacho.pasillo} (${tacho.piso})`;
  document.getElementById('selectedNivel').textContent = `${tacho.nivel}%`;
  document.getElementById('selectedDistancia').textContent = `${distanciaCm} cm`;
  document.getElementById('sliderMockNivel').value = tacho.nivel;
}

function actualizarListaRuta() {
  const lista = document.getElementById('listaParadas');
  const titulo = document.getElementById('tituloRutaPiso');
  lista.innerHTML = '';

  titulo.textContent =
    state.pisoActivo === 'PB'
      ? 'Recorrido • Planta Baja (PB)'
      : 'Recorrido • Primer Piso (1P)';

  const paradasPiso = state.ruta.paradas.filter((p) => p.piso === state.pisoActivo);

  if (paradasPiso.length === 0) {
    lista.innerHTML = `<li class="step-item">Sin alertas en ${state.pisoActivo}: todos los tachos de esta planta están por debajo del 75%.</li>`;
    return;
  }

  paradasPiso.forEach((parada) => {
    const li = document.createElement('li');
    li.className = 'step-item';
    li.innerHTML = `
      <span class="step-num">${parada.orden}</span>
      <div class="step-details">
        <strong>#${String(parada.id).padStart(2, '0')} • ${parada.aula}</strong>
        <small>Vía Hall ${parada.piso} → ${parada.pasillo} (+${parada.distanciaDesdeAnterior}m)</small>
      </div>
      <span class="step-level">${parada.nivel}%</span>
    `;

    li.addEventListener('mouseenter', () => {
      const binEl = document.querySelector(`[data-bin-id="${parada.id}"]`);
      if (binEl) binEl.classList.add('highlighted');
    });

    li.addEventListener('mouseleave', () => {
      const binEl = document.querySelector(`[data-bin-id="${parada.id}"]`);
      if (binEl) binEl.classList.remove('highlighted');
    });

    li.addEventListener('click', () => {
      state.seleccionadoId = parada.id;
      recargarTodo();
    });

    lista.appendChild(li);
  });
}

function renderizarTablaBD() {
  const tbody = document.getElementById('tablaBody');
  tbody.innerHTML = '';

  state.tachos.forEach((t) => {
    const lleno = t.nivel >= 75;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>#${String(t.id).padStart(2, '0')}</strong></td>
      <td><strong>${t.piso}</strong></td>
      <td>${t.pasillo}</td>
      <td>${t.aula}</td>
      <td>${t.color}</td>
      <td><strong>${t.nivel}%</strong></td>
      <td>${lleno ? '<span style="color:#f87171;font-weight:700">ALERTA (≥75%)</span>' : '<span style="color:#34d399">Normal</span>'}</td>
    `;
    tbody.appendChild(tr);
  });
}

function cambiarModo(nuevoModo) {
  state.modo = nuevoModo;
  const esPruebas = nuevoModo === 'pruebas';

  document.querySelectorAll('.mode-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.modo === nuevoModo);
  });

  document.getElementById('panelLaboratorio').classList.toggle('hidden', !esPruebas);
  document.getElementById('mockSliderBox').classList.toggle('hidden', !esPruebas);
  document.getElementById('realCalibrationBox').classList.toggle('hidden', esPruebas);

  document.getElementById('subtituloModo').textContent = esPruebas
    ? 'Laboratorio de Pruebas • Escenarios Mock y Diagnóstico del Sistema'
    : 'Modo Operación Real • Conectado a PocketBase y ESP32';

  recargarTodo();
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => cambiarModo(btn.dataset.modo));
  });

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.pisoActivo = btn.dataset.piso;
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.piso === state.pisoActivo));
      const primero = state.tachos.find((t) => t.piso === state.pisoActivo);
      if (primero) state.seleccionadoId = primero.id;
      recargarTodo();
    });
  });

  document.querySelectorAll('.view-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.view-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const esPlano = btn.dataset.vista === 'plano';
      document.getElementById('vistaPlano').classList.toggle('hidden', !esPlano);
      document.getElementById('vistaTabla').classList.toggle('hidden', esPlano);
    });
  });

  document.querySelectorAll('.btn-scenario').forEach((btn) => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.btn-scenario').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      await API.cargarEscenarioMock(btn.dataset.escenario);
      recargarTodo();
    });
  });

  document.getElementById('sliderMockNivel').addEventListener('change', async (e) => {
    await API.actualizarNivelMock(state.seleccionadoId, e.target.value);
    recargarTodo();
  });

  document.getElementById('btnSimularESP').addEventListener('click', async () => {
    const id = document.getElementById('simTachoId').value;
    const dist = document.getElementById('simDistanciaCm').value;
    const resp = await API.simularLecturaESP32(id, dist);
    const fb = document.getElementById('simFeedback');
    if (resp.tacho) {
      fb.style.color = '#34d399';
      fb.textContent = `OK: Tacho #${id} actualizado a ${resp.tacho.nivel}% en Operación Real.`;
      actualizarDiagnostico();
    } else {
      fb.style.color = '#f87171';
      fb.textContent = `Error: ${resp.error || 'No se pudo procesar'}`;
    }
  });

  document.getElementById('btnRefrescarEstado').addEventListener('click', actualizarDiagnostico);

  document.getElementById('btnVaciarTacho').addEventListener('click', async () => {
    await API.vaciarTacho(state.seleccionadoId, state.modo);
    recargarTodo();
  });

  window.addEventListener('resize', () => {
    if (state.ruta) MapRenderer.dibujarRutaLimpia(state.ruta.paradas, state.pisoActivo);
  });

  recargarTodo();
  setInterval(() => {
    if (state.modo === 'real') recargarTodo();
  }, 2500);
});
