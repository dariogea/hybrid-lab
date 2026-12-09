# Prueba de la sincronización de salud

La app instalada sincroniza Apple Salud o Health Connect al abrirla o volver a ella después de que la persona conecte el servicio. Los proveedores entregan los entrenos que el reloj o la pulsera haya sincronizado con su app y escrito en el almacén de salud. La lectura no depende de que Hybrid Lab esté publicado en las tiendas.

## Probar en iPhone y Android

1. Vincula el reloj o la pulsera con su app. Habilita allí el intercambio con Apple Salud o Health Connect y confirma que aparece un entreno.
2. En la app instalada de Hybrid Lab, usa **Conectar y leer mis datos**. Concede solo los permisos que quieras compartir.
3. Registra otro entreno. Cuando aparezca en el almacén de salud del móvil, vuelve a Hybrid Lab. Repite la lectura y comprueba que la sesión no se duplica.
4. Prueba los permisos denegados y revocados, un móvil sin ZIP previo y el perfil de ejemplo. Comprueba qué deportes y métricas entrega cada dispositivo.

Para publicación, consultar la [guía de sincronización y tiendas](https://github.com/dariogea/hybrid-lab/pull/11). Quedan por validar la firma y los dispositivos físicos. La fase de segundo plano requiere trabajo nativo y permisos adicionales.
