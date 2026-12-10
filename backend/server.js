const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDB } = require('./database/db');
const tachosRoutes = require('./routes/tachosRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

app.use(cors());
app.use(express.json());

initDB();

app.use('/api', tachosRoutes);
app.use(express.static(FRONTEND_DIR));

app.get(['/presentacion', '/presentacion.html'], (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'presentacion.html'));
});

app.listen(PORT, () => {
  console.log(`EcoTacho Escolar activo en: http://localhost:${PORT}`);
  console.log(`Presentación disponible en: http://localhost:${PORT}/presentacion.html`);
});
