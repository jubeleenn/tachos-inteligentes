const state = {
  tachos: [],
  ruta: null,
  pisoActivo: 'PB',
  umbral: 75,
  seleccionadoId: 1
};

async function recargarTodo() {
  const [tachos, ruta] = await Promise.all([
    API.obtenerTachos(),
    API.obtenerRutaMinima(state.umbral)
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
    umbral: state.umbral,
    seleccionadoId: state.seleccionadoId,
    ruta: state.ruta,
    onSelect: (id) => {
      state.seleccionadoId = id;
      recargarTodo();
    }
  });
}

function actualizarKPIs() {
  document.getElementById('kpiPendientes').textContent = state.ruta.totalPendientes;
  document.getElementById('kpiTotal').textContent = `de ${state.tachos.length} sensores activos`;
  document.getElementById('kpiDistancia').textContent = `${state.ruta.distanciaTotalMetros} m`;
  document.getElementById('kpiTiempo').textContent = `~${state.ruta.tiempoEstimadoMin} min estimados`;
  document.getElementById('kpiAhorro').textContent = `${state.ruta.sectoresOmitidos.length} sectores`;
}

function actualizarPanelSensor() {
  const tacho = state.tachos.find((t) => t.id === state.seleccionadoId) || state.tachos[0];
  if (!tacho) return;

  const alturaTachoCm = 60;
  const distanciaCm = Math.round(alturaTachoCm * (1 - tacho.nivel / 100));

  document.getElementById('selectedIdBadge').textContent = `Tacho #${String(tacho.id).padStart(2, '0')}`;
  document.getElementById('selectedLocation').textContent = `${tacho.aula} • ${tacho.pasillo} (${tacho.piso})`;
  document.getElementById('selectedNivel').textContent = `${tacho.nivel}%`;
  document.getElementById('selectedDistancia').textContent = `${distanciaCm} cm`;
  document.getElementById('sliderNivel').value = tacho.nivel;
}

function actualizarListaRuta() {
  const lista = document.getElementById('listaParadas');
  lista.innerHTML = '';

  if (state.ruta.paradas.length === 0) {
    lista.innerHTML = `<li class="step-item">✅ Todos los tachos están por debajo del ${state.umbral}%. No se requiere recorrido.</li>`;
    return;
  }

  state.ruta.paradas.forEach((parada) => {
    const li = document.createElement('li');
    li.className = 'step-item';
    li.innerHTML = `
      <span class="step-num">${parada.orden}</span>
      <div class="step-details">
        <strong>#${String(parada.id).padStart(2, '0')} • ${parada.aula} (${parada.piso})</strong>
        <small>${parada.pasillo} • +${parada.distanciaDesdeAnterior}m desde parada previa</small>
      </div>
      <span class="step-level">${parada.nivel}%</span>
    `;
    li.addEventListener('click', () => {
      state.pisoActivo = parada.piso;
      state.seleccionadoId = parada.id;
      sincronizarTabsPiso();
      recargarTodo();
    });
    lista.appendChild(li);
  });
}

function renderizarTablaBD() {
  const tbody = document.getElementById('tablaBody');
  tbody.innerHTML = '';

  state.tachos.forEach((t) => {
    const lleno = t.nivel >= state.umbral;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>#${String(t.id).padStart(2, '0')}</strong></td>
      <td>${t.color}</td>
      <td><strong>${t.nivel}%</strong></td>
      <td>${t.aula}</td>
      <td>${t.pasillo}</td>
      <td>${t.piso}</td>
      <td>${lleno ? '🔴 Vaciar' : '🟢 OK'}</td>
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
      sincronizarTabsPiso();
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

  const umbralInput = document.getElementById('umbralInput');
  umbralInput.addEventListener('input', (e) => {
    state.umbral = Number(e.target.value);
    document.getElementById('umbralValor').textContent = `${state.umbral}%`;
    recargarTodo();
  });

  const sliderNivel = document.getElementById('sliderNivel');
  sliderNivel.addEventListener('change', async (e) => {
    await API.actualizarNivel(state.seleccionadoId, e.target.value);
    recargarTodo();
  });

  document.getElementById('btnVaciarTacho').addEventListener('click', async () => {
    await API.actualizarNivel(state.seleccionadoId, 0);
    recargarTodo();
  });

  document.getElementById('btnLlenarTacho').addEventListener('click', async () => {
    await API.actualizarNivel(state.seleccionadoId, 95);
    recargarTodo();
  });

  document.getElementById('btnReset').addEventListener('click', async () => {
    await API.restaurarDemo();
    recargarTodo();
  });

  window.addEventListener('resize', () => {
    if (state.ruta) MapRenderer.dibujarLineasRuta(state.ruta.paradas, state.pisoActivo);
  });

  recargarTodo();
});
