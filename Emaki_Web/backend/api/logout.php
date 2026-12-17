<?php
/**
 * backend/api/logout.php
 * --------------------------------------------------------------
 * POST -> cierra la sesión actual (si no había ninguna, también responde ok).
 */

require_once __DIR__ . '/../helpers/respuestas.php';
require_once __DIR__ . '/../helpers/sesiones.php';

exigir_metodo('POST');

if (id_sesion() === null) {
    responder_exito(null, 'No había ninguna sesión activa');
}

cerrar_sesion();
responder_exito(null, 'Sesión cerrada correctamente');
