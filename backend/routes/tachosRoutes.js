const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { calcularRutaMinima, UMBRAL_FIJO } = require('../services/routeOptimizer');

// ================= MODO OPERACIÓN REAL (POCKETBASE + ESP32) =================

router.get('/tachos', async (req, res) => {
  const tachos = await db.getAllTachos();
  res.json(tachos);
});

router.get('/ruta-minima', async (req, res) => {
  const tachos = await db.getAllTachos();
  res.json(calcularRutaMinima(tachos));
});

router.patch('/tachos/:id/vaciar', async (req, res) => {
  const actualizado = await db.updateTachoNivel(req.params.id, 0, false);
  if (!actualizado) return res.status(404).json({ error: 'Tacho no encontrado.' });
  res.json(actualizado);
});

router.post('/sensores/lectura', async (req, res) => {
  const { id, distancia_cm, altura_tacho_cm = 60 } = req.body;
  if (!id || distancia_cm === undefined) {
    return res.status(400).json({ error: 'Se requiere id y distancia_cm.' });
  }

  const dist = Math.max(0, Math.min(altura_tacho_cm, Number(distancia_cm)));
  const porcentajeLlenado = Math.round(((altura_tacho_cm - dist) / altura_tacho_cm) * 100);

  const actualizado = await db.updateTachoNivel(id, porcentajeLlenado, true, dist);
  if (!actualizado) return res.status(404).json({ error: 'Tacho no encontrado.' });

  res.json({
    mensaje: 'Lectura procesada en producción',
    umbral_hardware: UMBRAL_FIJO,
    distancia_cm: dist,
    tacho: actualizado
  });
});

// ================= MODO LABORATORIO / PRUEBAS Y DIAGNÓSTICO =================

router.get('/estado', async (req, res) => {
  await db.getAllTachos(); // Refresca estado de PocketBase
  res.json(db.getEstadoSistema());
});

router.get('/pruebas/tachos', (req, res) => {
  res.json(db.getMockTachos());
});

router.get('/pruebas/ruta-minima', (req, res) => {
  res.json(calcularRutaMinima(db.getMockTachos()));
});

router.post('/pruebas/escenario', (req, res) => {
  const { escenario = 'mixto_default' } = req.body;
  const tachos = db.aplicarEscenarioMock(escenario);
  res.json({ escenario, total: tachos.length });
});

router.patch('/pruebas/tachos/:id', (req, res) => {
  const { nivel } = req.body;
  const actualizado = db.updateMockTacho(req.params.id, nivel);
  if (!actualizado) return res.status(404).json({ error: 'Tacho mock no encontrado.' });
  res.json(actualizado);
});

module.exports = router;
