# EcoTacho Escolar — Sistema de Monitoreo y Ruta Mínima de Limpieza

Sistema IoT + Web diseñado para optimizar el recorrido de recolección del personal de limpieza al finalizar la jornada escolar mediante sensores ultrasónicos (`HC-SR04` + `ESP32`), base de datos en **PocketBase** y cálculo de ruta mínima.

## Respuestas Clave del Proyecto (La Solución)
- **¿Qué hicimos?** Un sistema integral que monitorea 43 tachos calibrados al 75% y calcula el recorrido más corto visitando únicamente los tachos llenos.
- **¿Cómo lo hicimos?** La `ESP32` lee el sensor ultrasónico `HC-SR04`, envía la lectura al backend (`Node.js + Express`), que actualiza **PocketBase** (`id`, `color`, `nivel`, `aula`, `pasillo`, `piso`) y ejecuta un optimizador de rutas (Vecino Más Cercano + 2-opt) modelado sobre el plano real del colegio.
- **¿Cuándo funciona?** Únicamente al final de la jornada escolar, momento en el que el personal consulta la ruta mínima acumulada del día y registra el vaciado (`0%`).
- **¿Dónde se aplica?** En Planta Baja (`PB`) y Primer Piso (`1P`): Hall principal, Gimnasio y Peines 1 (Naranja), 2 (Verde) y 3 (Amarillo).
- **¿Por qué?** Para evitar caminar pasillos enteros al cierre del día cuando los tachos están vacíos, optimizando el tiempo y reduciendo el desgaste físico del personal.
