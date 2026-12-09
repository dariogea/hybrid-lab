# Sincronización de salud y publicación

Revisado el 9 de diciembre de 2026.

## Primero, comprobar la sincronización en dispositivos

**Ruta en iPhone:** reloj o pulsera → aplicación del fabricante → Apple Salud → Hybrid Lab (HealthKit).

**Ruta en Android:** reloj o pulsera → aplicación del fabricante → Health Connect → Hybrid Lab.

La persona vincula su dispositivo en la aplicación del fabricante, habilita allí el intercambio de datos y autoriza la lectura en la app instalada de Hybrid Lab. La PWA sirve para consultar la app y sigue admitiendo la importación de una exportación. El conector de salud requiere la versión nativa. Cada fabricante, dispositivo y permiso determina qué datos llegan.

| Fuente | Camino documentado | Comprobar antes de anunciar compatibilidad |
| --- | --- | --- |
| Apple Watch | Apple Salud en el iPhone | Sesiones y pulso; rutas por separado. [Apple HealthKit](https://developer.apple.com/documentation/healthkit/) |
| Garmin Connect | [Apple Salud](https://support.garmin.com/es-ES/?faq=lK5FPB9iPF5PXFkIpFlFPA) y [Health Connect](https://support.garmin.com/en-GB/?faq=JToBEy0jfe6pIygark2Ui5) | Que el entrenamiento y cada métrica aparezcan en el almacén del teléfono. |
| Samsung Health | Health Connect en Android | Entrenos, pulso, sueño y pasos disponibles en la combinación de reloj y teléfono. [Samsung](https://developer.samsung.com/health/health-connect-faq.html) |
| Fitbit, Amazfit y otras pulseras | Depende de la app del fabricante y de lo que pueda escribir en el almacén de salud de ese sistema | Verificar el modelo, la versión y los tipos de datos antes de anunciarlo. |

### Estado de la integración

El prototipo de esta etapa se comprobó localmente con el perfil sintético y un puente Android simulado a 390 px, y con simulaciones del puente en iOS y Android. Esta guía documenta los resultados y el plan de pruebas. Los cambios de aplicación están pendientes de revisión y publicación en GitHub.

**Comportamiento comprobado en el prototipo**

- Lectura solo después de conectar el servicio. Al abrir o volver a Hybrid Lab se traen datos nuevos sin exportar un ZIP. **Actualizar ahora** permite repetir la lectura.
- Lectura parcial si hay permisos o métricas que faltan. La interfaz avisa del fallo y el punto desde el que se reanuda no avanza si alguna consulta autorizada falla. Un fallo sin resultados tampoco registra una lectura correcta.
- Paginación de entrenamientos, guardado de paseos aunque falten métricas diarias, deduplicación y clasificación nativa. El perfil sintético no consulta el almacén de salud real.
- El conector actual devuelve sesiones y varias métricas. El contrato de entrenamientos fijado en `@capgo/capacitor-health@9.0.0` no incluye la geometría GPS. [Contrato del plugin](https://github.com/Cap-go/capacitor-health/blob/9.0.0/src/definitions.ts)

### Pruebas que desbloquean las betas

1. Con la app instalada en un iPhone con Apple Watch y en un Android con un reloj o pulsera compatible, registra un entrenamiento. Comprueba que primero aparece en Apple Salud o Health Connect y luego en **Inicio → Actividad** de Hybrid Lab al volver a abrirla.
2. Repite la lectura dos veces. Debe quedar una sola sesión. Comprueba tipo, fecha, duración y las métricas que efectivamente entregue la fuente.
3. Repite con permisos parciales, revocados y una cuenta nueva sin ZIP. Comprueba el historial de Android con y sin permiso adicional. Sal del ejemplo antes de utilizar datos reales.
4. Si el mismo reloj alimenta dos apps del teléfono, comprueba los resultados y la procedencia. Comprueba también un deporte sin distancia y una sesión sin pulso.

### Siguiente fase, con la app en segundo plano

- **iOS:** habilitar entrega en segundo plano de HealthKit y registrar `HKObserverQuery` al arrancar. Usar `HKAnchoredObjectQuery` para leer cambios y borrados. Confirmar al sistema solo cuando los cambios estén guardados. Las pruebas deben incluir un iPhone bloqueado y reinicios. [Entrega en segundo plano](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.healthkit.background-delivery) · [Observadores](https://developer.apple.com/documentation/healthkit/hkobserverquery) · [Consultas ancladas](https://developer.apple.com/documentation/healthkit/hkanchoredobjectquery)
- **Android:** comprobar la disponibilidad de lectura en segundo plano, pedir el permiso correspondiente y programar la lectura con WorkManager. Usar el token de cambios de Health Connect, procesar inserciones y borrados, y recuperar un token caducado sin duplicar el historial. El sistema decide cuándo ejecuta el trabajo. [Lectura de datos](https://developer.android.com/health-and-fitness/health-connect/read-data) · [Sincronización incremental](https://developer.android.com/health-and-fitness/health-connect/sync-data)
- En ambas plataformas, persistir marcas de progreso por fuente solo tras un guardado correcto, aislarlas del perfil sintético y probar permisos revocados. Las rutas requieren un permiso y una lectura específicos. Los conectores directos con fabricantes son un trabajo posterior para fuentes que no escriban los datos necesarios.

## Después, publicar

| | App Store | Google Play |
| --- | --- | --- |
| Cuenta | Apple Developer Program, 99 USD al año como referencia; precio local al inscribirse. [Apple](https://developer.apple.com/help/account/membership/program-enrollment/) | Play Console, 25 USD una vez. [Google](https://support.google.com/googleplay/android-developer/answer/6112435) |
| Entrega | Archivar en Xcode con la capacidad HealthKit en la firma de distribución, cargar en App Store Connect y probar con TestFlight. Apple pide Xcode 26 o posterior con SDK iOS 26 o posterior. [Requisitos](https://developer.apple.com/support/upcoming-requirements/) · [Carga](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/) | Compilar un Android App Bundle de publicación, firmarlo con la clave de subida y usar Play App Signing. La exigencia actual para una app nueva de teléfono es API 36; el proyecto declara 37. [Firma](https://support.google.com/googleplay/android-developer/answer/9842756) · [API objetivo](https://support.google.com/googleplay/android-developer/answer/11926878) |
| Pruebas de tienda | Probar el build firmado con TestFlight en un iPhone real y enviar después a revisión. | Usar la pista interna. En cuentas personales nuevas sujetas a la regla, completar la prueba cerrada con al menos 12 probadores durante 14 días consecutivos y solicitar producción. [Requisitos de prueba](https://support.google.com/googleplay/android-developer/answer/14151465) |
| Privacidad | Completar App Privacy y revisar permisos de Salud, copia en la nube, copias del sistema y eliminación de cuenta. Apple prohíbe guardar información personal de salud en iCloud. [Reglas de revisión](https://developer.apple.com/app-store/review/guidelines/) | Completar la declaración de aplicaciones de salud, los permisos de Health Connect y Seguridad de los datos. Verificar la política pública y el flujo de eliminación, incluida la vía web si se crea cuenta. [Declaración de salud](https://support.google.com/googleplay/android-developer/answer/14738291) · [Política](https://support.google.com/googleplay/android-developer/answer/18265346) |

El workflow actual de GitHub prepara un APK de depuración y un IPA para instalación externa. Para las tiendas hacen falta compilaciones de distribución y sus firmas. En iOS debe confirmarse acceso a un entorno macOS con Xcode y a un perfil de aprovisionamiento que incluya HealthKit. Para la revisión, preparar una política de privacidad coherente con la copia opcional en Supabase, el mínimo de permisos, datos sintéticos accesibles y borrado verificable. No se incluyen credenciales en el repositorio.
