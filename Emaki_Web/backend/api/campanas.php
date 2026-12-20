<?php
/**
 * backend/api/campanas.php
 * --------------------------------------------------------------
 * Campañas vistas por quien juega. Todas las peticiones necesitan sesión.
 *
 * GET  campanas.php                -> mis campañas como jugador
 * GET  campanas.php?rol=gm         -> las campañas que dirijo (GM o co-GM)
 *      200 datos: { elementos: [campaña…], total, contadores: {activa, en_pausa, terminada} }
 *
 * GET  campanas.php?id=1           -> información de una campaña (página «Campaña»)
 *      200 datos: { id, titulo, resumen, sistema, gm, grupo[], mi_personaje,
 *                   personajes_libres[], partidas[], proxima_partida, … }
 *      403 si no perteneces a ella · 404 si no existe
 *
 * POST campanas.php  (cuerpo JSON, campo "accion")
 *      { accion: "unirse",  codigo_mesa: "KOYA-4821" }      -> entrar con el código de la mesa
 *      { accion: "abandonar", campana_id: 1 }               -> salir de la campaña
 *      { accion: "asignar_personaje", campana_id: 1, personaje_id: 8 }
 */

require_once __DIR__ . '/../helpers/respuestas.php';
require_once __DIR__ . '/../helpers/sesiones.php';
require_once __DIR__ . '/../helpers/validacion.php';
require_once __DIR__ . '/../config/conexion.php';
require_once __DIR__ . '/../modelos/campanas.php';

$metodo = exigir_metodo('GET', 'POST');
$idUsuario = exigir_sesion();
$pdo = obtener_conexion();

// ---------------------------------------------------------------- GET
if ($metodo === 'GET') {
    $idCampana = leer_id($_GET, 'id');

    // Una campaña
    if ($idCampana !== null) {
        $rol = exigir_miembro($pdo, $idUsuario, $idCampana);
        $campana = detalle_campana($pdo, $idCampana, $idUsuario, $rol);
        if ($campana === null) {
            responder_error('La campaña no existe', 404);
        }
        responder_exito($campana, 'Campaña cargada');
    }

    // Listado
    $rol = ($_GET['rol'] ?? 'jugador') === 'gm' ? 'gm' : 'jugador';
    $campanas = listar_campanas($pdo, $idUsuario, $rol);
    $contadores = ['activa' => 0, 'en_pausa' => 0, 'terminada' => 0];
    foreach ($campanas as $c) {
        $clave = in_array($c['estado'], ['terminada', 'archivada'], true) ? 'terminada'
               : ($c['estado'] === 'en_pausa' ? 'en_pausa' : 'activa');
        $contadores[$clave]++;
    }
    responder_lista(
        $campanas,
        $campanas ? 'Campañas cargadas' : 'Todavía no estás en ninguna campaña',
        ['contadores' => $contadores]
    );
}

// ---------------------------------------------------------------- POST
$datos = leer_datos();
$accion = campo_texto($datos, 'accion');

switch ($accion) {
    case 'unirse':
        $codigo = mb_strtoupper(trim(campo_texto($datos, 'codigo_mesa')));
        if (!preg_match('/^[A-Z]{3,8}-\d{4}$/', $codigo)) {
            responder_error('Revisa los datos enviados', 422, ['El código tiene este formato: KOYA-4821']);
        }
        $campana = campana_por_codigo($pdo, $codigo);
        if ($campana === null) {
            responder_error('No hay ninguna campaña con ese código', 404);
        }
        $idCampana = (int) $campana['id'];
        if (rol_en_campana($pdo, $idUsuario, $idCampana) !== null) {
            responder_error('Ya estás en «' . $campana['titulo'] . '»', 409);
        }
        if (esta_expulsado($pdo, $idCampana, $idUsuario)) {
            responder_error('El GM te sacó de esta campaña; pídele que te invite de nuevo', 403);
        }
        unir_a_campana($pdo, $idCampana, $idUsuario);
        responder_exito(['campana_id' => $idCampana, 'titulo' => $campana['titulo']], 'Te has unido a «' . $campana['titulo'] . '»', 201);
        break;

    case 'abandonar':
        $idCampana = exigir_id($datos, 'campana_id', 'la campaña');
        $rol = exigir_miembro($pdo, $idUsuario, $idCampana);
        if ($rol === 'gm') {
            responder_error('Diriges esta campaña: no puedes salir de ella, pero puedes borrarla desde Ajustes', 409);
        }
        abandonar_campana($pdo, $idCampana, $idUsuario);
        responder_exito(['campana_id' => $idCampana], 'Has salido de la campaña');
        break;

    case 'asignar_personaje':
        $idCampana = exigir_id($datos, 'campana_id', 'la campaña');
        $idPersonaje = exigir_id($datos, 'personaje_id', 'el personaje');
        $rol = exigir_miembro($pdo, $idUsuario, $idCampana);
        if ($rol === 'gm') {
            responder_error('Quien dirige la campaña no lleva personaje', 409);
        }
        $actual = personaje_en_campana($pdo, $idUsuario, $idCampana);
        if ($actual !== null && $actual['activo']) {
            responder_error('Ya juegas con ' . $actual['nombre'] . ' en esta campaña', 409);
        }
        $personaje = obtener_personaje($pdo, $idPersonaje, $idUsuario);
        if ($personaje === null) {
            responder_error('El personaje no existe', 404);
        }
        if ($personaje['campana'] !== null) {
            responder_error($personaje['nombre'] . ' ya juega en «' . $personaje['campana']['titulo'] . '»', 409);
        }
        if (!$personaje['activo'] || $personaje['estado'] === 'retirado') {
            responder_error($personaje['nombre'] . ' está deshabilitado o retirado', 409);
        }
        asignar_personaje($pdo, $idPersonaje, $idUsuario, $idCampana);
        responder_exito(
            personaje_en_campana($pdo, $idUsuario, $idCampana),
            $personaje['nombre'] . ' ya forma parte de la campaña'
        );
        break;

    default:
        responder_error('Acción no reconocida', 400, ['Usa "unirse", "abandonar" o "asignar_personaje"']);
}
