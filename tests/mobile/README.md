# Prueba móvil de Hybrid Lab

Desde la raíz, con Node 24 y Google Chrome estable instalado:

```sh
npm ci --prefix tests/mobile --ignore-scripts --no-audit --no-fund
node tests/mobile/check.cjs
```

Usa un servidor en la interfaz local, un contexto limpio por escenario, sin service worker ni peticiones externas reales. Solo usa datos sintéticos. Mide en Chrome a 390 × 844 con ralentización de CPU ×4. Registra el LCP y el CLS iniciales tras 6,5 s, el CLS acumulado y la tarea más larga, los bytes del HTML y el tiempo desde el clic programático hasta el fotograma posterior a la activación del enlace de Entrenar, Estadísticas, Perfil e Inicio. Son datos de laboratorio sensibles a la carga del equipo. Compara varias pasadas en la misma máquina antes de atribuir una diferencia a un cambio.

Comprueba las cuatro secciones de la demo y la bienvenida vacía con axe (reglas WCAG A y AA hasta 2.2). La prueba falla si faltan medidas, hay errores de página o consola, desbordamiento, infracciones detectadas, navegación rota, sesiones omitidas o repetidas en la lista, o fallos de foco al ampliarla. Las cifras se registran sin imponer umbrales de tiempo dependientes del runner.

Quedan fuera la revisión manual, las cuentas reales, la instalación sin conexión y los permisos de Salud en dispositivos físicos.

Para comprobar el control de permisos y la recuperación ante páginas interrumpidas o repetidas, ejecuta `node tests/mobile/native.cjs`. Esta prueba inyecta un puente sintético en la copia del HTML servida en memoria. No modifica la aplicación publicada ni consulta datos del dispositivo.
