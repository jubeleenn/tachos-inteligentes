const state = {
  tachos: [],
  ruta: null,
  pisoActivo: 'PB',
  seleccionadoId: 1
};

async function recargarTodo() {
  const [tachos, ruta] = await Promise.all([
    API.obtenerTachos(),
    API.obtenerRutaMinima()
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
  setInterval(recargarTodo, 2000);
    }
  });
}

function actualizarKPIs() {
  const alertasPB = state.tachos.filter((t) => t.piso === 'PB' && t.nivel >= 75).length;
  const alertas1P = state.tachos.filter((t) => t.piso === '1P' && t.nivel >= 75).length;

  document.getElementById('kpiPendientes').textContent = state.ruta.totalPendientes;
  document.getElementById('kpiTotal').textContent = `PB: ${alertasPB} alertas • 1P: ${alertas1P} alertas`;
  document.getElementById('kpiDistancia').textContent = `${state.ruta.distanciaTotalMetros} m`;
  document.getElementById('kpiTiempo').textContent = `~${state.ruta.tiempoEstimadoMin} min estimados (PB + 1P)`;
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
  setInterval(recargarTodo, 2000);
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

function sincronizarTabsPiso() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.piso === state.pisoActivo);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.pisoActivo = btn.dataset.piso;
      const primerTachoDelPiso = state.tachos.find((t) => t.piso === state.pisoActivo);
      if (primerTachoDelPiso) state.seleccionadoId = primerTachoDelPiso.id;
      sincronizarTabsPiso();
      recargarTodo();
  setInterval(recargarTodo, 2000);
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

  document.getElementById('btnVaciarTacho').addEventListener('click', async () => {
    await API.vaciarTacho(state.seleccionadoId);
    recargarTodo();
  setInterval(recargarTodo, 2000);
  });

  document.getElementById('btnReset').addEventListener('click', async () => {
    await API.restaurarDemo();
    recargarTodo();
  setInterval(recargarTodo, 2000);
  });

  window.addEventListener('resize', () => {
    if (state.ruta) MapRenderer.dibujarRutaLimpia(state.ruta.paradas, state.pisoActivo);
  });

  recargarTodo();
  setInterval(recargarTodo, 2000);
});
