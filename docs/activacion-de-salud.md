# Activación de la sincronización de salud

El conector de Apple Salud y Health Connect está preparado. Mientras se desarrolla la aplicación, la constante `NATIVE_HEALTH_ENABLED` de `index.html` se mantiene en `false`: la compilación no consulta el puente de salud, no abre el diálogo de permisos y no programa lecturas nativas. La importación manual y el perfil de ejemplo siguen disponibles.

## Último paso antes del lanzamiento

1. Cerrar el resto de trabajo de producto y revisar la [guía de sincronización y publicación](https://github.com/dariogea/hybrid-lab/pull/11).
2. Con la autorización de Darío para las inscripciones, preparar una compilación nativa de prueba, activar `NATIVE_HEALTH_ENABLED` en la rama de lanzamiento y revisar los permisos de firma.
3. Probar con un iPhone y un Android físicos. Confirmar una sesión real (sin ZIP), una segunda lectura sin duplicados, el comportamiento si se deniegan o revocan permisos y la separación del perfil de ejemplo.
4. Si el lanzamiento incluye sincronización con la app cerrada, implementar y validar antes la entrega en segundo plano propia de cada plataforma. El conector actual consulta al abrir o regresar a la app.
5. Completar la privacidad y los permisos declarados, probar la compilación firmada y enviar a revisión.

No publicar una versión con la conexión activada antes de completar la verificación en dispositivos.
