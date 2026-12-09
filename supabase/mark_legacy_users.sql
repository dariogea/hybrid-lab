-- Ejecutar UNA sola vez, justo ANTES de activar PRO_ENFORCED=true en index.html.
-- Marca como legacy todas las cuentas existentes: conservan para siempre las funciones Pro que ya usaban gratis.
-- Se ejecuta desde el editor SQL de Supabase (rol postgres). No es accesible desde el cliente.
select private.mark_legacy_users() as cuentas_marcadas;
