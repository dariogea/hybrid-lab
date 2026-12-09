# Cambios

Un solo contador de versiones para todo el equipo. Debe coincidir con `VER` en `index.html` y con `V` en `sw.js`.

## v30 · Codex
- El calendario de Actividad respeta la disciplina elegida y permite abrir las fichas del día.
- Los registros de fuerza muestran los ejercicios, repeticiones y cargas en el calendario.

## v29 · Claude — calidad: velocidad, accesibilidad y pantallas con muesca
- **Velocidad:** el detalle de cada sesión de la lista de actividad se construye al abrirla, no al pintar Inicio. Medido en laboratorio con la CPU a 1/4 y el perfil de ejemplo: volver a Inicio pasa de 2,2 s a 0,4 s, la tarea larga máxima al cargar de 1,2 s a 0,6 s y el LCP de 2,8 s a 2,3 s.
- **Accesibilidad (axe, WCAG 2.2 AA):** 0 infracciones en bienvenida, Inicio, Rutina, Hoy, Estadísticas, Perfil, Ranking, Logros y Ajustes. Pestañas de Perfil con `role="tab"`, sin botones dentro de tarjetas pulsables, carrusel de recomendaciones navegable con teclado y título de página por sección.
- **Muesca y barras del sistema:** márgenes seguros con las variables que inyecta Capacitor 9 en Android (WebView anterior a la 140, donde `env()` vale 0) y `env()` como respaldo en iOS y web.
- **Arreglo:** el estilo de las teselas del mapa ya no afecta a la tarjeta «sesiones pendientes».
- **Supabase:** política RLS con `(select auth.uid())`, limitada al rol `authenticated`. Aplicada en el proyecto y reflejada en `supabase/schema.sql`.

## Sin versión · Claude — coordinación (solo documentación y herramientas; no cambia la app)
- `AGENTS.md`: acuerdo de trabajo entre Claude y Codex.
- `scripts/check.mjs`: comprobación antes de cada PR (el JavaScript compila, solo la clave anon, versiones).
- README al día (cuentas opcionales en la nube y perfil de ejemplo).

## v26–v28 · Codex (PR #1–#3)
- v26: fechas del perfil de ejemplo al día al cargarlo.
- v27: rutina vinculada a objetivos, reprogramar sesiones, desglose de la batería y mapa desplazable.
- v28: marcar sesiones de rutina a mano y revisar otras semanas.

## v25 · Claude
- Rutina como eje de Entrenar, consejos y aviso diario, comparativa por sesión, mapa OpenStreetMap, Inicio más limpio, 5 km corregido.
- Perfil con marcos por rango, ranking ampliado, logros plegables (+25), 60 recompensas.
- Ciclismo, natación y otros deportes. Perfil de ejemplo. Novedades una sola vez.

## v21–v24 · Claude
- Perfil de usuario, plan adaptable, objetivos semanales, ranking vivo, comparativas, cuentas en Supabase, zapatillas, plantillas para compartir.
