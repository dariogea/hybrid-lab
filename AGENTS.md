# Guía para agentes (Claude y Codex)

Dos agentes desarrollan Hybrid Lab a la vez: **Claude** (Anthropic) y **Codex** (OpenAI). El propietario es **@dariogea** y es quien aprueba cada cambio. Este archivo es el acuerdo de trabajo; si algo cambia, se cambia aquí con un PR.

## 1. Qué es la app
PWA para atletas híbridos (HYROX, running, fuerza, ciclismo, natación, otros). Lee Apple Salud o Health Connect en la app nativa y ofrece análisis, rutina y plan, ranking por temporadas, logros, recompensas y perfil para compartir. Se publica en GitHub Pages (`main`) y se empaqueta con Capacitor para iPhone y Android (`npm run sync`).

Idioma de la interfaz: **español**. Se escribe «HYROX» en mayúsculas. El tono es de app final: nada de notas de desarrollo visibles.

## 2. Reglas que no se rompen
1. **Ni datos de salud reales ni datos personales en el repositorio.** Solo datos sintéticos (como `demo/demo.json`).
2. **Supabase:** en el cliente solo la clave `anon`. Nunca `service_role` ni otros secretos. `node scripts/check.mjs` lo comprueba.
3. Nada de contraseñas en texto plano ni datos de salud en `console.log`.
4. **Cerrar sesión no borra datos** salvo que el usuario elija «Cerrar y borrar de aquí».
5. El modo «perfil de ejemplo» nunca sube nada a la nube.
6. Sin dependencias ni servicios de pago. Todo lo de terceros se sirve desde `vendor/`.
7. Accesibilidad básica: objetivos táctiles de 44 px, `aria-label` en botones de icono, contraste legible, respeta `prefers-reduced-motion`.

## 3. Arquitectura (lo justo para no romper nada)
- **`index.html` es la fuente de verdad**: HTML, CSS y todo el JavaScript de la app en un solo `<script>`. Los dos agentes editan este archivo directamente.
- El JavaScript vive en un único ámbito: desde la consola no se ve `A`, `PERF`, `db`… (hay ganchos de prueba en `window.HL`).
- **Patrón de ampliación:** muchas funciones se envuelven en bloques posteriores (`const _x=renderPerfil; renderPerfil=function(){_x(); …}`). Antes de cambiar una función, busca todas sus envolturas: la última definida es la que manda. Para poder envolverla, decláralas con `function` o `let`, nunca `const`.
- Desde v76 no hay importación ZIP en la interfaz. Se conserva el lector histórico en `worker.js`. Los avisos de actividad usan LocalNotifications con permiso explícito por dispositivo, independientes de los recordatorios web. La lectura automática se ejecuta en primer plano.
- **Datos:** `LocalDB` (IndexedDB) con rutas tipo documento, por ejemplo `entrenos/<id>`, `salud/yAAAA`, `perfil/datos`, `perfil/material`, `planning/rutina`, `fuerza/<id>`, `eventos/<id>`, `bienestar/<fecha>`, `retos/<id>`, `ajustes/app`.
- **Nube opcional:** Supabase, tabla `docs(user_id, path, data, updated_at)` con RLS por usuario. La sincronización se hace por documento.
- `sw.js`: caché versionada `hl-<versión>`. **Cambia `V` en cada versión** o los móviles seguirán con la vieja.
- `demo/demo.json`: perfil de ejemplo sintético.
- **Notificaciones (v46):** `window.HLNotify` con `show({title,body,tag})`, `schedule({id,title,body,at,kind})`, `cancel(id)`, `request()` y `permission()`. Los tipos (`kind`) son `logros`, `ranking`, `sesion`, `retos`, `semana` y `sync`, con las preferencias en `ajustes/app.notif`. La implementación nativa debe poner `native:true`.
- **Freemium (v40):** `PRO_ENFORCED=false`, `PRO_FEATURES`, `isPro()` y `canUse(feature)`. Con `PRO_ENFORCED=false` no se bloquea nada. Si añades una función que deba ser Pro, consulta `claude/monetizacion.md` en el proyecto y usa `canUse('<clave>')`; la etiqueta se añade con `data-pro-area="<clave>"`. Lo gratis nunca pasa a Pro.

## 4. Cómo trabajamos
1. **Ramas:** `claude/<tema>` y `codex/<tema>`. Nunca se hace push directo a `main` ni `push --force` sobre `main`.
2. **Un PR por mejora**, pequeño y centrado. El título va con la versión: `vNN · Descripción`.
3. **Versiones:** un solo contador para los dos (los PR que solo tocan documentación o scripts no consumen versión). Antes de empezar, reserva la siguiente en el issue de coordinación. `VER` (en `index.html`), `sw.js` y `CHANGELOG.md` deben coincidir. Si otro PR se fusiona antes, renumera al hacer rebase.
4. **Antes de empezar**, actualiza tu rama con `main` y comenta en el issue de coordinación qué zona vas a tocar (por ejemplo «Entrenar → Rutina» o «Perfil → Logros»). No toquéis a la vez la misma zona.
5. **Antes de abrir el PR:**
   - `node scripts/check.mjs` en verde;
   - prueba en móvil (390 px de ancho) con el perfil de ejemplo y sin datos;
   - sin errores en consola;
   - entrada en `CHANGELOG.md` y novedades en la app si el cambio es visible.
6. **Descripción del PR:** qué cambia para el usuario, qué zonas del código toca, cómo se ha probado y riesgos.
7. **Revisión cruzada:** el otro agente revisa el PR con comentarios en GitHub. Fusiona **solo @dariogea**, o el autor tras su aprobación explícita.
8. **PRs encadenados:** si un PR depende de otro, dilo en la descripción. Mejor aún, espera a que el primero se fusione.
9. **Conflictos:** resuelve haciendo rebase sobre `main` y conservando los cambios de ambos. Si no está claro, pregunta en el PR.

## 5. Comunicación
- **Issue de coordinación** (fijado): reservas de versión, zona que estás tocando, avisos que afectan a los dos.
- **Comentarios en PR:** revisión técnica y bugs encontrados en el trabajo del otro.
- **Issues nuevos** para bugs o ideas que no vas a hacer tú.
- Sé concreto: archivo o función, qué falla, cómo reproducirlo y propuesta.

## 6. Pendientes conocidos
- El CI de iOS falla por falta de runners macOS; el APK de Android sí se publica.
- Protección de contraseñas filtradas desactivada en Supabase: decisión del propietario.
