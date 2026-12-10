const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { calcularRutaMinima } = require('../services/routeOptimizer');

router.get('/tachos', (req, res) => {
  const tachos = db.getAllTachos();
  res.json(tachos);
});

router.get('/ruta-minima', (req, res) => {
  const umbral = Number(req.query.umbral) || 75;
  const tachos = db.getAllTachos();
  const ruta = calcularRutaMinima(tachos, umbral);
  res.json(ruta);
});

router.patch('/tachos/:id', (req, res) => {
  const { nivel } = req.body;
  if (nivel === undefined || isNaN(Number(nivel))) {
    return res.status(400).json({ error: 'Debe enviar un valor numérico de nivel (0-100).' });
  }

  const actualizado = db.updateTachoNivel(req.params.id, nivel);
  if (!actualizado) {
    return res.status(404).json({ error: 'Tacho no encontrado.' });
  }

  res.json(actualizado);
});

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
    distancia_cm: dist,
    tacho: actualizado
  });
});

router.post('/tachos/reset', (req, res) => {
  const tachos = db.resetTachosDemo();
  res.json({ mensaje: 'Datos restaurados', total: tachos.length });
});

module.exports = router;
