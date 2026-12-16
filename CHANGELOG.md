# Cambios

Un solo contador de versiones para todo el equipo. Debe coincidir con `VER` en `index.html` y con `V` en `sw.js`.



## v77 · Codex - Vuelve el ZIP de Apple Salud
- Importación manual en bienvenida y Perfil → Ajustes. Conserva los días y entrenamientos ausentes del nuevo archivo y combina sesiones por identificador.
- Se mantienen la conexión automática nativa, los avisos y la restauración de copias.

## v76 · Codex - Avisos de actividad en el móvil
- Avisos locales opcionales en Perfil → Ajustes para sesiones de fuerza y actividades nuevas guardadas desde Salud. Se agrupan las de una misma lectura, sin detalles personales ni avisos del historial anterior a la activación.
- Incluye caminatas cortas. La lectura se ejecuta al abrir, volver y cada diez minutos en primer plano.
- Se retira la importación ZIP. Se conservan el historial y la restauración de copias.

## v75 · Codex - Salud automática en primer plano
- La app instalada permite conectar Apple Salud o Health Connect desde Perfil → Ajustes incluso después de importar un ZIP. Muestra la última lectura completa y permite pausar o reanudar.
- Tras autorizar, busca cambios al abrir, al volver y cada diez minutos en primer plano. Revisa siete días anteriores para recoger datos tardíos del reloj, la pulsera o el anillo que su app haya compartido con Salud.
- La web y el perfil de ejemplo no acceden al puente de Salud.

## v74 · Codex - Actividad por fechas
- En Inicio → Actividad elige «Fechas…» para consultar un día o un rango. Hay accesos rápidos para ayer, este mes y el anterior.
- La lista y el calendario respetan el deporte seleccionado. Al quitar las fechas se recupera el periodo habitual. La selección temporal no modifica Estadísticas.

## v73 · Claude - Análisis de parciales HYROX

- Perfil → Mis carreras: «Analizar parciales» en cada HYROX con resultado. Se introducen las 8 carreras, las 8 estaciones y, si se quiere, la Roxzone, que si no se calcula sola.
- El análisis compara cada tramo con el reparto de referencia para el mismo tiempo total (`hyPlan`). Muestra:
  - barras de más rápido o más lento;
  - los 3 tramos con más tiempo perdido, lo que se ganaría igualándolos y un consejo de entrenamiento para cada uno;
  - los puntos fuertes;
  - cuánto se ralentizan los últimos km;
  - la diferencia por tramo con la HYROX anterior analizada.
- Estadísticas → Rendimiento: tarjeta «Tu última HYROX» con el resumen.
- Los parciales se guardan en el evento (`sp`), con validación de cada campo y control de que no sumen más que el tiempo final.
- Corrección: la tarjeta «Mis carreras» desaparecía del perfil desde el rediseño, que solo conservaba una tarjeta titulada «Resultados». Ya se pueden volver a añadir y editar resultados.
- Demo: parciales sintéticos en HYROX Barcelona y Madrid.

## v72 · Claude - Actividad de tu liga y ánimos

- Perfil → Ranking: nueva tarjeta «Actividad de tu liga» con los ascensos de división, las subidas de LP (+20 o más) y los hitos de sesiones (cada 10 en 30 días) de los atletas que sigues. Se calcula en el dispositivo con datos ya públicos del ranking y se agrupa por atleta y día.
- «Dar ánimo»: un toque, como máximo una vez por semana a cada atleta. La tarjeta muestra los ánimos recibidos en la semana y quién los envía. Solo para usuarios que aparecen en el ranking público.
- Supabase: tabla `animos`. Un disparador `SECURITY DEFINER` en `private` comprueba que el remitente es el dueño de su `pid` y resuelve el destinatario. Fija la semana en el servidor y limita a 60 ánimos al día. La seguridad por filas deja leer solo lo enviado o recibido. `from_user` y `to_user` no se pueden leer. Se borra en cascada al eliminar la cuenta.
- Avisos: nuevo tipo «Tu liga» en Ajustes → Notificaciones, para ánimos recibidos y ascensos de los atletas seguidos.
- Los atletas seguidos se actualizan también al abrir la app y al volver a ella, con el límite de una vez cada 10 minutos.

## v71 · Claude - Compartir medallas y posición en el ranking
- Las medallas de «Carreras oficiales · España» son pulsables. Generan una imagen de 1080×1350 con la medalla, la carrera, el tiempo, la distancia o el pulso, el ritmo y los LP ganados.
- En el ranking público, «Tu posición» tiene un botón «Compartir» que genera una imagen con el puesto, el total de atletas, el ámbito, el rango y los LP.

## v70 · Codex - Temporizador de intervalos
- En Entrenar puedes usar Tabata, 40/20 o 1 min/1 min y ajustar rondas, trabajo y descanso.
- Pausa, salta fases o activa un aviso sonoro opcional. El reloj sigue en marcha al cerrar el panel. Se recuerda la configuración en el dispositivo.

## v69 · Claude - Seguir atletas del ranking y ranking más seguro
- Al tocar un atleta del ranking público se abre su ficha (rango, LP y sesiones de 30 días) con «Seguir en mi liga de amigos». Los seguidos se actualizan solos desde el ranking cada 10 minutos al abrir Ranking, y en el ranking aparecen marcados como «en tu liga».
- **Privacidad:** el ranking usa un identificador anónimo (`pid`) y ya no lee `user_id`. La publicación actualiza tu propia fila mediante RLS y, si no existe, la crea. Al salir del ranking se borra tu fila.
- **Supabase:**
  - `pid` público y único;
  - freno en servidor: como mucho +2.000 LP por cada 24 h dentro de la misma temporada;
  - `user_id` deja de poder leerse desde el cliente (permisos por columna).

## v68 · Codex - Inicio y Entrenar más ágiles
- Inicio y Perfil calculan solo el adelanto del resumen anual. El informe completo se genera al abrirlo o compartirlo.
- Inicio y Entrenar reutilizan el plan ajustado mientras se dibuja cada pantalla.

## v67 · Codex - Arranque estable en móvil
- La portada reserva su espacio desde el primer fotograma. La descarga del ejemplo empieza mientras se prepara la interfaz y solo se solicita si se ha abierto ese perfil.

## v66 · Codex - Recuperación de lecturas parciales de Salud
- En Android la app consulta los permisos disponibles. Si falla una página de entrenos, se conserva la fecha de la última lectura completa. Se incluyen paseos sin métricas diarias y se reconoce la natación.

## v65 · Codex - Pruebas móviles automáticas
- Cada PR verifica la bienvenida y las cuatro secciones del ejemplo en Chrome a 390 px, registra los tiempos, comprueba los filtros y detecta errores de consola y fallos de accesibilidad con axe.

## v64 · Codex - Filtros compactos de Actividad
- Periodo y deporte se eligen en una sola fila. El número de sesiones se anuncia al cambiar el filtro. La barra del ejemplo se reserva desde el inicio.

## v63 · Codex - Actividad por bloques en Inicio
- Inicio muestra las 15 sesiones más recientes del filtro. Cada bloque adicional conserva las fichas abiertas y lleva el foco a la primera sesión nueva. El calendario usa el periodo completo.

## v62 · Codex - Logros más rápidos en Perfil
- El recuento semanal de logros se hace en una pasada. Perfil reutiliza los logros durante el renderizado y descarta el resultado al terminar. Las temporadas históricas se calculan por separado.

## v61 · Codex - Carga más ligera del perfil de ejemplo
- La demo omite las marcas de sincronización de la nube. Las fechas repetidas se convierten una sola vez en una memoria limitada a 2048 días.

## v60 · Codex — permisos y lectura nativa de Salud
- La lectura automática empieza después de conectar Apple Salud o Health Connect. Si la primera consulta está vacía, la app puede reintentar al volver a abrirse.
- Una consulta vacía no reemplaza los entrenos ni cambia la fecha de la última sincronización.

## v59 · Codex — restauración de copias de una sola vez
- La app comprueba que el archivo contiene una copia compatible con datos. Si la escritura se interrumpe, la restauración se cancela y los registros guardados se conservan.

## v58 · Codex — calendario de Actividad filtrado
- El calendario respeta el periodo y la disciplina seleccionados. «Último entreno» abre el día más reciente de esa selección.

## v57 · Codex — recordatorios del calendario
- Elige un recordatorio de 15 minutos, 30 minutos, 1 hora, 1 día o desactívalo al exportar la rutina.
- Las sesiones usan su duración prevista. Los eventos que terminan pasada la medianoche llevan la fecha correcta.

## v56 · Codex — navegación con teclado en paneles
- El foco entra al abrir un panel y vuelve a su origen al cerrarlo. Los paneles cerrados quedan fuera de la navegación.
- Tabulador recorre el panel abierto; Escape lo cierra y la barra espaciadora activa los controles personalizados.

## v55 · Claude — actualización automática de la app web
- La app (web y PWA instalada) busca versión nueva al abrirse, al volver a primer plano (si han pasado 10 min), al recuperar conexión y cada 30 min. El service worker se registra con `updateViaCache:'none'`.
- Cuando hay versión nueva, se aplica sola: al pasar la app a segundo plano o en cuanto no estás en mitad de algo (formulario con foco, hoja abierta, onboarding, inicio de sesión, importación o celebración). Avisa con «Actualizando a la última versión…» y recarga.
- El botón «Nueva versión · tocar para actualizar» sigue como respaldo. Los datos (IndexedDB y nube) no se tocan.
- Las apps nativas (Capacitor) llevan la web empaquetada, así que su actualización en vivo la prepara Codex (#5).
## v54 · Codex — bienvenida y sesiones más simples
- Acceso directo a importar, entrar en la cuenta o probar el perfil de ejemplo. Las instrucciones y la copia se pueden desplegar.
- Cada sesión muestra primero sus métricas principales. El informe, el recorrido, el pulso y la comparativa se abren por separado.

## v53 · Codex — pantallas más claras
- Inicio prioriza lo de hoy. El progreso, los retos y el registro de bienestar se pueden desplegar.
- Entrenar deja a mano la sesión y la rutina. Las estadísticas tienen un selector para saltar a cada tema.
- Perfil agrupa trayectoria, equipamiento y opciones para compartir. El ranking y la cuenta quedan más accesibles.

## v52 · Codex — perfil de ejemplo aislado
- La demo funciona con almacenamiento temporal y se abre desde Ajustes o con un enlace directo. Al salir, el perfil guardado sigue disponible.

## v51 · Codex — legibilidad, movimiento reducido y acceso sin conexión
- Texto más legible en la navegación y la comparativa de Inicio.
- El visor 3D mantiene una pose fija con movimiento reducido y permite girarla manualmente.
- La PWA guarda el perfil de ejemplo para uso sin conexión y conserva una copia válida al fallar el servidor.

## v46 · Claude — Ajustes ordenados y notificaciones
- **Perfil → Ajustes sin ruido:** la cuenta va arriba y el resto en cuatro grupos plegables que recuerdan si estaban abiertos: Notificaciones, Entrenamiento, Datos y privacidad, e Hybrid Lab Pro. Al final se muestra la versión.
- **Notificaciones** (apagadas por defecto; el permiso se pide solo al activarlas):
  - logros, cambios de división, tu sesión (la víspera a la hora elegida y la mañana), retos de la semana (viernes), resumen semanal (domingo) y sincronización;
  - cada tipo se puede desactivar y hay un botón de prueba;
  - se guardan en `ajustes/app.notif`.
- **Puente `window.HLNotify`** (`show`, `schedule`, `cancel`, `request`, `permission`):
  - en la web usa la API Notification con el service worker (pulsar la notificación abre la app);
  - en las apps nativas lo sustituirá Codex con notificaciones locales (`native:true`), incluido el aviso de sincronización en segundo plano.

## v45 · Claude — retos de la semana (dinámicos, con patrocinio opcional)
- **Inicio → «Retos de la semana»:** tres objetivos que cambian cada lunes. Son deterministas por semana y se adaptan a las 4 semanas anteriores (km medios, tirada larga, fuerza y HYROX si los haces).
  - Cada uno suma +40 a +80 LP en la temporada y completar los tres da +50 extra.
  - Puntúan desde la semana del 7 dic 2026.
- **Patrocinio preparado:** la constante `SPONSORS` (vacía) admite por semana un reto de lugar, del tipo «corre X km pasando a menos de N m de este punto», con la marca visible como «Patrocinado por…».
  - Solo se usará con acuerdos reales. Es un reto dentro de la app, no una competición oficial.

## v44 · Claude — carreras oficiales en España
- **Catálogo de 16 carreras** con fechas verificadas el 9 dic 2026 en webs oficiales y calendarios públicos:
  - Maratón Valencia, San Silvestre Vallecana, 10K Valencia, Mitja de Barcelona, Maratón de Sevilla, Madrid Medio Maratón, Medio Maratón Valencia, Behobia, Maratón de San Sebastián;
  - HYROX Valencia, Barcelona, Bilbao, Madrid y Málaga;
  - Maratón de Barcelona y de Madrid, con fecha por anunciar.
- **Detección automática:** ese día tiene que haber un entreno que encaje (distancia entre el 85 % y el 130 %, o HYROX de 40 min o más). Si hay GPS, la salida debe estar a menos de 40 km de la ciudad.
- **LP de temporada:** maratón y HYROX +300, media +200, 20 km +180, 10 km +120.
- **Medallas** en la categoría «Carreras oficiales»: una por carrera y año, más Primera carrera oficial, Cinco medallas, Maratoniano, Triple HYROX y Gira por España. Respetan la regla «desde que te uniste» de la v43.
- **Perfil → «Carreras oficiales · España»:** tus medallas, las próximas carreras y «+ Añadir», que las pasa a tus carreras, al plan y al estado de forma.
- **Pendiente:** revisar las fechas cada temporada y completar las que faltan cuando se anuncien.

## v43 · Claude — rango de entrada y logros desde el alta
- **Reinicio suave para todos:** cada temporada empieza con el 25 % de los LP finales de la anterior, hasta 1.200 (Oro I).
- **Cuentas nuevas** (fecha de alta `perfil/datos.achFrom`, que se fija al terminar el onboarding):
  - LP = lo ganado desde el alta + entrada por trayectoria (actividad previa de la temporada + herencia), con un tope de 1.200.
  - Así, quien llega con historial no empieza en Hierro, pero tampoco se le regala la división.
- **Logros solo con lo registrado desde el alta** (entrenos, fuerza, salud diaria, peso y bienestar). Las cuentas creadas antes de la v43 no tienen `achFrom` y conservan todo.
- En Ranking se explica cuántos LP vienen de la entrada o de la herencia.
- **Prueba:** cuenta nueva con dos años importados → Oro IV (1.200 de entrada + 70 nuevos) y 7 logros, frente a los más de 100 que obtenía antes.

## v40 · Claude — preparación freemium (sin cobros)
- **Infraestructura Pro:**
  - `PRO_ENFORCED=false` (no se bloquea nada), `PRO_FEATURES` (9 funciones según `monetizacion.md`), `isPro()` y `canUse(feature)`.
  - Caché sin conexión en `ajustes/pro`, leída de `public.entitlements` al abrir y al volver a la app.
  - El perfil de ejemplo cuenta como Pro.
- **Etiqueta «Pro»** discreta y accesible (contraste AA, nombre para lectores de pantalla) en:
  - comparativa por sesión, estado de forma, predicciones y techo de VO₂máx;
  - desglose de la batería y reprogramar sesión (funciones de Codex, etiquetadas por DOM sin tocar su código);
  - sincronización de la cuenta.
  - Al tocarla se abre una hoja breve con lo que incluye, los precios previstos y «Disponible pronto».
- **Perfil → Ajustes → «Hybrid Lab Pro»:** gratis frente a Pro, precios (4,99 €/mes, 34,99 €/año, 14 días de prueba), Fundador (59 €, 200 plazas), tarjeta regalo y compromiso con los usuarios actuales.
- **Límite de avisos programado** (solo actúa con `PRO_ENFORCED=true`):
  - momentos permitidos: final del onboarding (una vez), fin de prueba y novedades;
  - como máximo uno por semana, y 30 días de silencio si se cierra;
  - se guarda en `ajustes/app`.
- **Aviso de cambio de zapatillas** a los km elegidos (650 por defecto, entre 400 y 1.200), con interruptor. `AFF_URL` está vacío, así que sale sin enlace; con enlace se marcará «enlace patrocinado».
- **Estadísticas anónimas de uso**, apagadas por defecto: contadores por pantalla y pestaña al día, sin identificadores ni salud. Se envían a `public.usage_counts` (solo inserción).
- `showNews` ya no borra el resto de campos de `ajustes/app`.
- **Supabase (migración `v40_pro_entitlements_and_usage`):**
  - `public.entitlements`: el usuario solo lee su fila y no hay política de escritura.
  - `private.mark_legacy_users()`: no accesible desde el cliente. Se lanza con `supabase/mark_legacy_users.sql` antes de activar Pro.
  - `public.usage_counts`: inserción anónima con validación y sin lectura.

## v37 · Claude — «Tu año» y arreglo de navegación
- **«Tu 2026 en Hybrid Lab»:** tarjeta en Inicio durante diciembre y enero, y botón en Perfil.
  - Muestra sesiones, horas, días activos, km corriendo, en bici y nadando, sesiones de HYROX, toneladas, el mes más fuerte (con gráfica), la disciplina principal, la racha máxima, la tirada más larga, la mejor temporada y las carreras del año.
  - «Compartir mi año» genera una imagen de 1080×1350 con el mismo estilo que el resto de plantillas.
- **Arreglo importante:** la barra inferior llamaba a `R[vista]`, que guardaba las funciones de render originales, así que las ampliaciones añadidas después (rutina, temporadas, ranking, liga…) no salían al entrar en una sección hasta tocar una pestaña interna. Ahora `R` apunta siempre a la versión más reciente.

## v36 · Claude — temporadas
- **Perfil → Ranking → «Tus temporadas»:** historial de hasta 8 temporadas cerradas, calculado con tus datos. Muestra el rango final, los LP, las sesiones y la mejor temporada destacada.
  - Los logros no cuentan en temporadas pasadas: su bonificación es solo de la temporada en curso.
- **Logros (categoría Temporadas):**
  - Primera temporada.
  - Cuatro estaciones (4 seguidas con 12 sesiones o más).
  - Temporada de oro.
  - Doble platino.
  - Temporada de diamante.
- **Recompensas:** marco «Temporadas» y títulos «Veterano», «Cuatro estaciones» y «Campeón de temporada».
- **Cierre de temporada:** al empezar una nueva temporada, la app muestra cómo terminaste la anterior y guarda el resumen en `perfil/temporadas`.

## v35 · Claude — ranking público mundial, por país y por región
- **Perfil → Ranking → «Ranking mundial»:** pestañas Mundial, País y Región con los 50 primeros de la temporada y tu posición («#14 de 61»).
- **Participación opcional:** necesita cuenta. Desde «Ajustes del ranking» se elige alias, país (35 países) y región (comunidades autónomas en España, texto libre en el resto).
- **Datos publicados:** solo alias, país, región, puntos y rango de la temporada, y sesiones de 30 días; nada de salud.
- **Publicación:** al abrir la app y al volver a ella, como mucho cada 6 horas si nada cambia. Nunca en el perfil de ejemplo.
- Salir del ranking borra tu fila. Borrar la cuenta también (`on delete cascade`).
- **Supabase:** tabla `public.leaderboard` con RLS (lectura pública; escritura solo de la fila propia), índices por temporada, país y región, y trigger de `updated_at`. Recogido en `supabase/schema.sql`.
- **Límite conocido:** los puntos se calculan en el dispositivo, así que el servidor solo valida rangos (0–20.000). No hay antitrampas.

## v33 · Claude — liga de amigos
- Al abrir el perfil de otra persona (enlace `#p=`), botón «Añadir a mi liga de amigos» o «Actualizar sus datos». Se guarda en `amigos/<pid>` y se sincroniza con tu cuenta.
- **Perfil → Ranking → «Tu liga de amigos»:** clasificación por puntos de temporada con emblema de rango, sesiones y km de 30 días, y antigüedad de los datos de cada amigo. Tocar uno abre la comparativa; desde ahí se le puede quitar. Botones para invitar y para lanzar un reto.
- Cada perfil compartido lleva un identificador anónimo y estable (`pid`, en `perfil/datos`) para reconocer al mismo amigo cuando envía un enlace nuevo. No incluye datos de salud: solo los agregados que ya llevaba el enlace.

## v31 · Claude — estado de forma y predicciones de carrera
- **Estadísticas → Rendimiento → «Tu estado de forma»:** zona actual según el balance (sobrecarga, construyendo, equilibrio, fresco, perdiendo forma) en una escala visual, más forma física, fatiga y balance con su cambio en 4 semanas.
  - Ritmo de progresión semanal: sana, brusca, estable o bajando.
  - Con una carrera próxima en Perfil, simula cómo llegarías manteniendo la carga o bajándola a la mitad en los últimos 10 días, e indica desde qué fecha hacerlo.
- **«Predicciones de carrera»:** 5 km, 10 km, media y maratón con dos estimaciones.
  - «Tus carreras»: Riegel sobre el mejor esfuerzo de 60 días.
  - «VO₂máx»: techo teórico.
  - Tendencia frente a los 60 días anteriores y último resultado de HYROX frente al anterior.
- Novedades actualizadas, incluidas las de la v28 de Codex.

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
