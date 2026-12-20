<?php
/**
 * backend/api/invitaciones.php
 * --------------------------------------------------------------
 * Propuestas de un GM para entrar en su campaña. Necesita sesión.
 *
 * GET  invitaciones.php
 *      200 datos: { elementos: [ { id, mensaje, invitado_por, creada_en,
 *                                  campana: { id, titulo, descripcion, gm, sistema } } ], total }
 *
 * POST invitaciones.php   { invitacion_id: 2, respuesta: "aceptar" | "rechazar" }
 *      200 al aceptar datos: { campana_id }  (la campaña pasa a tu listado)
 *      200 al rechazar       (la invitación desaparece)
 *      404 si la invitación no existe, no es tuya o ya se respondió
 */

require_once __DIR__ . '/../helpers/respuestas.php';
require_once __DIR__ . '/../helpers/sesiones.php';
require_once __DIR__ . '/../helpers/validacion.php';
require_once __DIR__ . '/../config/conexion.php';
require_once __DIR__ . '/../modelos/invitaciones.php';

$metodo = exigir_metodo('GET', 'POST');
$idUsuario = exigir_sesion();
$pdo = obtener_conexion();

if ($metodo === 'GET') {
    $invitaciones = listar_invitaciones_pendientes($pdo, $idUsuario);
    responder_lista($invitaciones, $invitaciones ? 'Tienes invitaciones pendientes' : 'No tienes invitaciones pendientes');
}

$datos = leer_datos();
$idInvitacion = exigir_id($datos, 'invitacion_id', 'la invitación');
$respuesta = campo_texto($datos, 'respuesta');
if (!in_array($respuesta, ['aceptar', 'rechazar'], true)) {
    responder_error('Revisa los datos enviados', 422, ['La respuesta tiene que ser "aceptar" o "rechazar"']);
}

$invitacion = obtener_invitacion_pendiente($pdo, $idInvitacion, $idUsuario);
if ($invitacion === null) {
    responder_error('Esa invitación ya no está pendiente', 404);
}

$acepta = $respuesta === 'aceptar';
responder_invitacion($pdo, $invitacion, $idUsuario, $acepta);

responder_exito(
    ['invitacion_id' => $idInvitacion, 'campana_id' => (int) $invitacion['campana_id'], 'aceptada' => $acepta],
    $acepta ? 'Te has unido a «' . $invitacion['titulo'] . '»' : 'Has rechazado la invitación'
);
