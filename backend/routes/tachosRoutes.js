const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { calcularRutaMinima, UMBRAL_FIJO } = require('../services/routeOptimizer');

router.get('/tachos', (req, res) => {
  const tachos = db.getAllTachos();
  res.json(tachos);
});

router.get('/ruta-minima', (req, res) => {
  const tachos = db.getAllTachos();
  const ruta = calcularRutaMinima(tachos);
  res.json(ruta);
});

// PATCH /api/tachos/:id/vaciar -> Registra el vaciado del tacho (nivel = 0%) por el personal
router.patch('/tachos/:id/vaciar', (req, res) => {
  const actualizado = db.updateTachoNivel(req.params.id, 0);
  if (!actualizado) {
    return res.status(404).json({ error: 'Tacho no encontrado.' });
  }
  res.json(actualizado);
});

// POST /api/sensores/lectura -> Recepción directa desde hardware (ESP32 + HC-SR04 calibrado al 75%)
router.post('/sensores/lectura', (req, res) => {
  const { id, distancia_cm, altura_tacho_cm = 60 } = req.body;
  if (!id || distancia_cm === undefined) {
    return res.status(400).json({ error: 'Se requiere id y distancia_cm.' });
  }

  const dist = Math.max(0, Math.min(altura_tacho_cm, Number(distancia_cm)));
  const porcentajeLlenado = Math.round(((altura_tacho_cm - dist) / altura_tacho_cm) * 100);

  const actualizado = db.updateTachoNivel(id, porcentajeLlenado);
  if (!actualizado) {
    return res.status(404).json({ error: 'Tacho no encontrado.' });
  }

  res.json({
    mensaje: 'Lectura de sensor procesada',
    umbral_hardware: UMBRAL_FIJO,
    distancia_cm: dist,
    tacho: actualizado
  });
});

router.post('/tachos/reset', (req, res) => {
  const tachos = db.resetTachosDemo();
  res.json({ mensaje: 'Datos restaurados', total: tachos.length });
});

module.exports = router;
