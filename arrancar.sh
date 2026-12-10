#!/bin/bash
cd "$(dirname "$0")"

echo "=========================================="
echo "   Iniciando Sistema EcoTacho Escolar"
echo "=========================================="

if [ -f "./pocketbase/pocketbase" ]; then
  echo "[1/3] Iniciando base de datos PocketBase..."
  chmod +x ./pocketbase/pocketbase
  ./pocketbase/pocketbase serve --http="0.0.0.0:8090" > /dev/null 2>&1 &
  PB_PID=$!
  sleep 1
fi

trap "kill $PB_PID 2>/dev/null" EXIT

echo "[2/3] Abriendo presentación en el navegador..."
(sleep 2 && xdg-open "http://localhost:3000/presentacion.html" >/dev/null 2>&1) &

echo "[3/3] Servidor web activo (Ctrl + C para cerrar todo)"
node backend/server.js
