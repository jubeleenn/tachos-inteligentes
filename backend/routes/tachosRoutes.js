const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { calcularRutaMinima, UMBRAL_FIJO } = require('../services/routeOptimizer');

router.get('/tachos', async (req, res) => {
  try {
    const tachos = await db.getAllTachos();
    res.json(tachos);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.get('/ruta-minima', async (req, res) => {
  try {
    const tachos = await db.getAllTachos();
    const ruta = calcularRutaMinima(tachos);
    res.json(ruta);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.patch('/tachos/:id/vaciar', async (req, res) => {
  try {
    const actualizado = await db.updateTachoNivel(req.params.id, 0);
    if (!actualizado) return res.status(404).json({ error: 'Tacho no encontrado.' });
    res.json(actualizado);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.post('/sensores/lectura', async (req, res) => {
  try {
    const { id, distancia_cm, altura_tacho_cm = 60 } = req.body;
    if (!id || distancia_cm === undefined) {
      return res.status(400).json({ error: 'Se requiere id y distancia_cm.' });
    }

    const dist = Math.max(0, Math.min(altura_tacho_cm, Number(distancia_cm)));
    const porcentajeLlenado = Math.round(((altura_tacho_cm - dist) / altura_tacho_cm) * 100);

    const actualizado = await db.updateTachoNivel(id, porcentajeLlenado);
    if (!actualizado) return res.status(404).json({ error: 'Tacho no encontrado.' });

    res.json({
      mensaje: 'Lectura guardada en PocketBase',
      umbral_hardware: UMBRAL_FIJO,
      distancia_cm: dist,
      tacho: actualizado
    });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.post('/tachos/reset', async (req, res) => {
  try {
    const tachos = await db.resetTachosDemo();
    res.json({ mensaje: 'Tachos puestos en 0%', total: tachos.length });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

module.exports = router;
