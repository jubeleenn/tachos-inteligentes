const API = {
  async obtenerTachos() {
    const res = await fetch('/api/tachos');
    return res.json();
  },

  async obtenerRutaMinima() {
    const res = await fetch('/api/ruta-minima');
    return res.json();
  },

  async vaciarTacho(id) {
    const res = await fetch(`/api/tachos/${id}/vaciar`, {
      method: 'PATCH'
    });
    return res.json();
  },

  async restaurarDemo() {
    const res = await fetch('/api/tachos/reset', { method: 'POST' });
    return res.json();
  }
};
