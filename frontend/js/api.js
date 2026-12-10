const API = {
  async obtenerTachos() {
    const res = await fetch('/api/tachos');
    return res.json();
  },

  async obtenerRutaMinima(umbral) {
    const res = await fetch(`/api/ruta-minima?umbral=${umbral}`);
    return res.json();
  },

  async actualizarNivel(id, nivel) {
    const res = await fetch(`/api/tachos/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nivel })
    });
    return res.json();
  },

  async restaurarDemo() {
    const res = await fetch('/api/tachos/reset', { method: 'POST' });
    return res.json();
  }
};
