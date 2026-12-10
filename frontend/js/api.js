const API = {
  async obtenerTachos(modo = 'real') {
    const url = modo === 'pruebas' ? '/api/pruebas/tachos' : '/api/tachos';
    const res = await fetch(url);
    return res.json();
  },

  async obtenerRutaMinima(modo = 'real') {
    const url = modo === 'pruebas' ? '/api/pruebas/ruta-minima' : '/api/ruta-minima';
    const res = await fetch(url);
    return res.json();
  },

  async vaciarTacho(id, modo = 'real') {
    if (modo === 'pruebas') {
      const res = await fetch(`/api/pruebas/tachos/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nivel: 0 })
      });
      return res.json();
    }
    const res = await fetch(`/api/tachos/${id}/vaciar`, { method: 'PATCH' });
    return res.json();
  },

  async actualizarNivelMock(id, nivel) {
    const res = await fetch(`/api/pruebas/tachos/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nivel })
    });
    return res.json();
  },

  async cargarEscenarioMock(escenario) {
    const res = await fetch('/api/pruebas/escenario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ escenario })
    });
    return res.json();
  },

  async simularLecturaESP32(id, distancia_cm) {
    const res = await fetch('/api/sensores/lectura', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: Number(id), distancia_cm: Number(distancia_cm) })
    });
    return res.json();
  },

  async obtenerEstadoSistema() {
    const res = await fetch('/api/estado');
    return res.json();
  }
};
