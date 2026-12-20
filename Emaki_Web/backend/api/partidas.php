<?php
/**
 * backend/api/partidas.php
 * --------------------------------------------------------------
 * Partidas (sesiones de juego) vistas por quien juega. Necesita sesión
 * y pertenecer a la campaña de la partida.
 *
 * GET  partidas.php?campana_id=1   -> partidas de la campaña, por fecha
 *      200 datos: { elementos: [partida…], total, proxima_partida }
 *
 * GET  partidas.php?id=5           -> información de una partida (página «Partida»)
 *      200 datos: { id, numero, titulo, inicio, fin_previsto, modalidad, lugar,
 *                   estado: "por_jugar" | "jugada" | "cancelada",
 *                   campana {id, titulo}, asistentes[], mi_asistencia,
 *                   mi_personaje, mi_resumen, resumen_gm }
 *
 * POST partidas.php  (cuerpo JSON, campo "accion")
 *  - Confirmar asistencia:
 *      { accion: "asistencia", partida_id: 2, asistencia: true | false }
 *  - Guardar partida (Modo partida). La partida pasa a "jugada":
 *      { accion: "guardar", partida_id: 2, personaje_id: 1,
 *        vida_actual: 20, resistencia_actual: 9,
 *        modificadores_activos: [ { caracteristica, valor, descripcion, duracion } ],
 *        ajustes: [ { caracteristica: "Destreza", modificador: 2 } ],
 *        inventario: [ { id: 3, cantidad: 5 } ],
 *        resumen: "Lo que ha pasado en la partida…" }
 */

require_once __DIR__ . '/../helpers/respuestas.php';
require_once __DIR__ . '/../helpers/sesiones.php';
require_once __DIR__ . '/../helpers/validacion.php';
require_once __DIR__ . '/../config/conexion.php';
require_once __DIR__ . '/../modelos/partidas.php';
require_once __DIR__ . '/../modelos/personajes.php';

$metodo = exigir_metodo('GET', 'POST');
$idUsuario = exigir_sesion();
$pdo = obtener_conexion();

/**
 * Carga la partida y comprueba que el usuario está en su campaña.
 * Corta con 404 o 403 si no.
 *
 * @param PDO $pdo       Conexión.
 * @param int $idPartida Partida.
 * @param int $idUsuario Usuario.
 * @return array [fila de la partida, rol del usuario en la campaña]
 */
function cargar_partida_permitida(PDO $pdo, int $idPartida, int $idUsuario): array
{
    $partida = obtener_partida($pdo, $idPartida, $idUsuario);
    if ($partida === null || $partida['campana_eliminada'] !== null) {
        responder_error('La partida no existe', 404);
    }
    $rol = exigir_miembro($pdo, $idUsuario, (int) $partida['campana_id']);
    return [$partida, $rol];
}

// ---------------------------------------------------------------- GET
if ($metodo === 'GET') {
    $idPartida = leer_id($_GET, 'id');
    if ($idPartida !== null) {
        [$partida, $rol] = cargar_partida_permitida($pdo, $idPartida, $idUsuario);
        $personaje = personaje_en_campana($pdo, $idUsuario, (int) $partida['campana_id']);
        $detalle = detalle_partida($pdo, $partida, $idUsuario, $personaje);
        $detalle['mi_rol'] = $rol;
        responder_exito($detalle, 'Partida cargada');
    }

    $idCampana = exigir_id($_GET, 'campana_id', 'la campaña');
    exigir_miembro($pdo, $idUsuario, $idCampana);
    $partidas = listar_partidas_de_campana($pdo, $idCampana, $idUsuario);
    responder_lista(
        $partidas,
        $partidas ? 'Partidas cargadas' : 'Esta campaña aún no tiene partidas',
        ['proxima_partida' => proxima_partida($partidas)]
    );
}

// ---------------------------------------------------------------- POST
$datos = leer_datos();
$accion = campo_texto($datos, 'accion');
$idPartida = exigir_id($datos, 'partida_id', 'la partida');
[$partida, $rol] = cargar_partida_permitida($pdo, $idPartida, $idUsuario);
$idCampana = (int) $partida['campana_id'];

if (!in_array($partida['estado'], ['programada', 'en_curso'], true)) {
    responder_error('Esta partida ya se jugó o se canceló', 409);
}

switch ($accion) {
    case 'asistencia':
        $asistira = leer_booleano($datos['asistencia'] ?? null);
        if ($asistira === null) {
            responder_error('Revisa los datos enviados', 422, ['Indica si vas a asistir (true o false)']);
        }
        $personaje = personaje_en_campana($pdo, $idUsuario, $idCampana);
        guardar_asistencia($pdo, $idPartida, $idUsuario, $asistira, $personaje['id'] ?? null);
        responder_exito(
            ['partida_id' => $idPartida, 'asistencia' => $asistira ? 'confirmada' : 'rechazada'],
            $asistira ? 'Has confirmado tu asistencia' : 'Has avisado de que no puedes ir'
        );
        break;

    case 'guardar':
        $idPersonaje = exigir_id($datos, 'personaje_id', 'el personaje');
        $personaje = personaje_en_campana($pdo, $idUsuario, $idCampana);
        if ($personaje === null || $personaje['id'] !== $idPersonaje) {
            responder_error('Ese personaje no juega en esta campaña', 409);
        }
        if (!$personaje['activo']) {
            responder_error($personaje['nombre'] . ' está deshabilitado y no puede jugar', 409);
        }

        // ---- Validar ----
        $errores = [];
        $vida = $datos['vida_actual'] ?? '';
        $resistencia = $datos['resistencia_actual'] ?? '';
        if (!entero_entre($vida, 0, $personaje['vida_max'])) {
            $errores[] = 'La vida tiene que estar entre 0 y ' . $personaje['vida_max'];
        }
        if (!entero_entre($resistencia, 0, $personaje['resistencia_max'])) {
            $errores[] = 'La resistencia tiene que estar entre 0 y ' . $personaje['resistencia_max'];
        }

        $modificadores = [];
        $activos = is_array($datos['modificadores_activos'] ?? null) ? $datos['modificadores_activos'] : [];
        if (count($activos) > 20) {
            $errores[] = 'No puede haber más de 20 modificadores activos';
        }
        foreach ($activos as $m) {
            $caract = is_array($m) ? texto_limpio($m, 'caracteristica') : '';
            $desc = is_array($m) ? texto_limpio($m, 'descripcion') : '';
            if ($caract === '' || mb_strlen($caract) > 30 || $desc === '' || mb_strlen($desc) > 100) {
                $errores[] = 'Cada modificador necesita característica y descripción (máx. 100 caracteres)';
                continue;
            }
            if (!entero_entre($m['valor'] ?? '', -9, 9)) {
                $errores[] = "El modificador «$desc» tiene que estar entre −9 y +9";
                continue;
            }
            $modificadores[] = [
                'caracteristica' => $caract,
                'valor'          => a_entero($m['valor']),
                'descripcion'    => $desc,
                'duracion'       => mb_substr(texto_limpio($m, 'duracion'), 0, 60) ?: null,
            ];
        }

        // Ajustes escritos a mano en cada característica: si no cuadran con la
        // suma de los modificadores activos, la diferencia se guarda como uno más.
        $ajustes = is_array($datos['ajustes'] ?? null) ? $datos['ajustes'] : [];
        foreach ($ajustes as $a) {
            $caract = is_array($a) ? texto_limpio($a, 'caracteristica') : '';
            if ($caract === '' || !entero_entre($a['modificador'] ?? '', -9, 9)) {
                $errores[] = 'Los modificadores de las características tienen que estar entre −9 y +9';
                continue;
            }
            $suma = 0;
            foreach ($modificadores as $m) {
                if (mb_strtolower($m['caracteristica']) === mb_strtolower($caract)) {
                    $suma += $m['valor'];
                }
            }
            $diferencia = a_entero($a['modificador']) - $suma;
            if ($diferencia !== 0) {
                $modificadores[] = [
                    'caracteristica' => $caract, 'valor' => $diferencia,
                    'descripcion' => 'Ajuste durante la partida', 'duracion' => null,
                ];
            }
        }

        $inventario = [];
        foreach ((is_array($datos['inventario'] ?? null) ? $datos['inventario'] : []) as $o) {
            $idObjeto = is_array($o) ? leer_id($o, 'id') : null;
            if ($idObjeto === null || !entero_entre($o['cantidad'] ?? '', 0, 999)) {
                $errores[] = 'Las cantidades del inventario tienen que estar entre 0 y 999';
                continue;
            }
            $inventario[] = ['id' => $idObjeto, 'cantidad' => a_entero($o['cantidad'])];
        }

        $resumen = trim(campo_texto($datos, 'resumen'));
        if (mb_strlen($resumen) > 5000) {
            $errores[] = 'Las notas de la partida no pueden tener más de 5000 caracteres';
        }

        if ($errores) {
            responder_error('Revisa los datos de la partida', 422, array_values(array_unique($errores)));
        }

        guardar_partida_jugada($pdo, $partida, $personaje, $idUsuario, [
            'vida_actual'        => a_entero($vida),
            'resistencia_actual' => a_entero($resistencia),
            'modificadores'      => $modificadores,
            'inventario'         => $inventario,
            'resumen'            => $resumen,
        ]);
        responder_exito(
            ['partida_id' => $idPartida, 'estado' => 'jugada', 'campana_id' => $idCampana],
            'Partida guardada: ya figura como jugada'
        );
        break;

    default:
        responder_error('Acción no reconocida', 400, ['Usa "asistencia" o "guardar"']);
}
