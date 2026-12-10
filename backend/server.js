const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDB } = require('./database/db');
const tachosRoutes = require('./routes/tachosRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

initDB();

app.use('/api', tachosRoutes);
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.listen(PORT, () => {
  console.log(`EcoTacho Escolar activo en: http://localhost:${PORT}`);
});
