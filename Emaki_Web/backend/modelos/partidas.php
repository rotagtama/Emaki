<?php
/**
 * backend/modelos/partidas.php
 * --------------------------------------------------------------
 * Consultas sobre las partidas (sesiones de juego) de una campaña.
 *
 * Los modelos solo hablan con la base de datos: reciben datos ya
 * validados y devuelven arrays. No leen la petición ni responden al
 * cliente; de eso se encargan los archivos de backend/api/.
 *
 * Estados de una partida en la base de datos y cómo se le enseñan al jugador:
 *     programada | en_curso  -> "por_jugar"
 *     cerrada                -> "jugada"
 *     cancelada              -> "cancelada"
 */

/**
 * Traduce el estado guardado en la base de datos al que usa la interfaz.
 *
 * @param string $estado Estado de la tabla partidas.
 * @return string 'por_jugar', 'jugada' o 'cancelada'.
 */
function estado_partida_para_cliente(string $estado): string
{
    switch ($estado) {
        case 'cerrada':
            return 'jugada';
        case 'cancelada':
            return 'cancelada';
        default:
            return 'por_jugar';
    }
}

/**
 * Da forma a una fila de partida para enviarla al cliente: tipos
 * correctos, estado traducido y título por defecto ("Partida N").
 *
 * @param array $fila Fila de la consulta.
 * @return array Partida lista para el JSON.
 */
function formatear_partida(array $fila): array
{
    $numero = (int) $fila['numero'];
    return [
        'id'             => (int) $fila['id'],
        'campana_id'     => (int) $fila['campana_id'],
        'numero'         => $numero,
        'titulo'         => $fila['titulo'] ?: "Partida $numero",
        'tiene_titulo'   => $fila['titulo'] !== null && $fila['titulo'] !== '',
        'inicio'         => $fila['inicio'],
        'fin_previsto'   => $fila['fin_previsto'],
        'modalidad'      => $fila['modalidad'],
        'lugar'          => $fila['lugar'],
        'estado'         => estado_partida_para_cliente($fila['estado']),
        'mi_asistencia'  => $fila['mi_asistencia'] ?? null,
    ];
}

/**
 * Partidas de una campaña ordenadas por fecha (la más antigua primero),
 * con la respuesta de asistencia del usuario a cada una.
 *
 * @param PDO $pdo       Conexión.
 * @param int $idCampana Campaña.
 * @param int $idUsuario Usuario que pregunta (para su asistencia).
 * @return array Lista de partidas formateadas.
 */
function listar_partidas_de_campana(PDO $pdo, int $idCampana, int $idUsuario): array
{
    $consulta = $pdo->prepare(
        'SELECT p.id, p.campana_id, p.numero, p.titulo, p.inicio, p.fin_previsto,
                p.modalidad, p.lugar, p.estado, a.estado AS mi_asistencia
           FROM partidas p
      LEFT JOIN partida_asistentes a ON a.partida_id = p.id AND a.usuario_id = ?
          WHERE p.campana_id = ?
       ORDER BY p.inicio ASC, p.numero ASC'
    );
    $consulta->execute([$idUsuario, $idCampana]);
    return array_map('formatear_partida', $consulta->fetchAll());
}

/**
 * Busca la primera partida por jugar a partir de ahora.
 *
 * @param array $partidas Lista devuelta por listar_partidas_de_campana().
 * @return array|null La próxima partida o null si no hay ninguna agendada.
 */
function proxima_partida(array $partidas): ?array
{
    $ahora = date('Y-m-d H:i:s');
    foreach ($partidas as $p) {
        if ($p['estado'] === 'por_jugar' && $p['inicio'] >= $ahora) {
            return $p;
        }
    }
    return null;
}

/**
 * Una partida con su campaña. No comprueba permisos.
 *
 * @param PDO $pdo       Conexión.
 * @param int $idPartida Partida.
 * @param int $idUsuario Usuario que pregunta (para su asistencia).
 * @return array|null Fila de la partida (con campana_titulo) o null si no existe.
 */
function obtener_partida(PDO $pdo, int $idPartida, int $idUsuario): ?array
{
    $consulta = $pdo->prepare(
        'SELECT p.*, a.estado AS mi_asistencia, c.titulo AS campana_titulo, c.eliminada_en AS campana_eliminada
           FROM partidas p
           JOIN campanas c ON c.id = p.campana_id
      LEFT JOIN partida_asistentes a ON a.partida_id = p.id AND a.usuario_id = ?
          WHERE p.id = ?'
    );
    $consulta->execute([$idUsuario, $idPartida]);
    $fila = $consulta->fetch();
    return $fila ?: null;
}

/**
 * Información completa de una partida para la página «Partida»:
 * datos, asistentes, el resumen que escribió el jugador y el del GM.
 *
 * @param PDO        $pdo        Conexión.
 * @param array      $fila       Fila devuelta por obtener_partida().
 * @param int        $idUsuario  Usuario que pregunta.
 * @param array|null $personaje  Personaje del usuario en la campaña (o null).
 * @return array Detalle listo para el JSON.
 */
function detalle_partida(PDO $pdo, array $fila, int $idUsuario, ?array $personaje): array
{
    $partida = formatear_partida($fila);
    $partida['campana'] = ['id' => (int) $fila['campana_id'], 'titulo' => $fila['campana_titulo']];
    $partida['enlace_en_linea'] = $fila['enlace_en_linea'];
    $partida['nota_grupo'] = $fila['nota_grupo'];
    $partida['inicio_real'] = $fila['inicio_real'];
    $partida['fin_real'] = $fila['fin_real'];

    // Resumen del GM: solo si lo ha publicado
    $partida['resumen_gm'] = $fila['resumen_estado'] === 'publicado' ? $fila['resumen_texto'] : null;

    // Asistentes: GM + jugadores que han respondido
    $consulta = $pdo->prepare(
        'SELECT u.id, u.nombre_visible AS nombre, a.estado, pj.nombre AS personaje
           FROM partida_asistentes a
           JOIN usuarios u ON u.id = a.usuario_id
      LEFT JOIN personajes pj ON pj.id = a.personaje_id
          WHERE a.partida_id = ?
       ORDER BY u.nombre_visible'
    );
    $consulta->execute([(int) $fila['id']]);
    $partida['asistentes'] = array_map(function (array $a) {
        $a['id'] = (int) $a['id'];
        return $a;
    }, $consulta->fetchAll());

    // Resumen del jugador: las notas que guardó al terminar la partida
    $partida['mi_personaje'] = $personaje;
    $partida['mi_resumen'] = null;
    if ($personaje !== null) {
        $consulta = $pdo->prepare(
            "SELECT contenido, actualizada_en FROM notas_personaje
              WHERE personaje_id = ? AND partida_id = ? AND seccion = 'partida'
           ORDER BY id DESC LIMIT 1"
        );
        $consulta->execute([$personaje['id'], (int) $fila['id']]);
        $nota = $consulta->fetch();
        $partida['mi_resumen'] = $nota ? $nota['contenido'] : null;
    }
    return $partida;
}

/**
 * Guarda la respuesta de asistencia de un usuario a una partida.
 *
 * @param PDO      $pdo         Conexión.
 * @param int      $idPartida   Partida.
 * @param int      $idUsuario   Usuario.
 * @param bool     $asistira    true = confirmada, false = rechazada.
 * @param int|null $idPersonaje Personaje con el que va (o null).
 */
function guardar_asistencia(PDO $pdo, int $idPartida, int $idUsuario, bool $asistira, ?int $idPersonaje): void
{
    $pdo->prepare(
        'INSERT INTO partida_asistentes (partida_id, usuario_id, personaje_id, estado, respondida_en)
         VALUES (?, ?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE estado = VALUES(estado), personaje_id = VALUES(personaje_id), respondida_en = NOW()'
    )->execute([$idPartida, $idUsuario, $idPersonaje, $asistira ? 'confirmada' : 'rechazada']);
}

/**
 * «Guardar partida» desde el Modo partida. En una sola transacción:
 *  1. Actualiza la vida, la resistencia, los modificadores y el inventario del personaje.
 *  2. Guarda el resumen del jugador (notas de la partida).
 *  3. Marca la asistencia como confirmada.
 *  4. Pasa la partida a "jugada" (cerrada) con su hora real de fin.
 *
 * @param PDO   $pdo         Conexión.
 * @param array $partida     Fila de la partida (obtener_partida()).
 * @param array $personaje   Personaje (id, vida_max, resistencia_max).
 * @param int   $idUsuario   Jugador.
 * @param array $cambios     Datos ya validados:
 *                           vida_actual, resistencia_actual (int),
 *                           modificadores (lista de {caracteristica, valor, descripcion, duracion}),
 *                           inventario (lista de {id, cantidad}),
 *                           resumen (texto).
 */
function guardar_partida_jugada(PDO $pdo, array $partida, array $personaje, int $idUsuario, array $cambios): void
{
    $idPartida = (int) $partida['id'];
    $idPersonaje = (int) $personaje['id'];

    $pdo->beginTransaction();
    try {
        // 1. Personaje: nunca por encima del máximo
        $pdo->prepare(
            'UPDATE personajes SET vida_actual = ?, resistencia_actual = ? WHERE id = ?'
        )->execute([
            min($cambios['vida_actual'], (int) $personaje['vida_max']),
            min($cambios['resistencia_actual'], (int) $personaje['resistencia_max']),
            $idPersonaje,
        ]);

        // Modificadores activos: la lista que llega sustituye a la anterior
        $pdo->prepare('DELETE FROM personaje_modificadores WHERE personaje_id = ?')->execute([$idPersonaje]);
        $insertar = $pdo->prepare(
            'INSERT INTO personaje_modificadores (personaje_id, caracteristica, valor, descripcion, duracion)
             VALUES (?, ?, ?, ?, ?)'
        );
        foreach ($cambios['modificadores'] as $m) {
            $insertar->execute([$idPersonaje, $m['caracteristica'], $m['valor'], $m['descripcion'], $m['duracion']]);
        }

        // Inventario: cantidades nuevas; lo que llega a 0 se ha gastado y se quita
        $actualizar = $pdo->prepare('UPDATE personaje_inventario SET cantidad = ? WHERE id = ? AND personaje_id = ?');
        $quitar = $pdo->prepare('DELETE FROM personaje_inventario WHERE id = ? AND personaje_id = ?');
        foreach ($cambios['inventario'] as $o) {
            if ($o['cantidad'] === 0) {
                $quitar->execute([$o['id'], $idPersonaje]);
            } else {
                $actualizar->execute([$o['cantidad'], $o['id'], $idPersonaje]);
            }
        }

        // 2. Resumen del jugador (una nota por partida; si ya había, se sustituye)
        if ($cambios['resumen'] !== '') {
            $pdo->prepare(
                "DELETE FROM notas_personaje WHERE personaje_id = ? AND partida_id = ? AND seccion = 'partida'"
            )->execute([$idPersonaje, $idPartida]);
            $titulo = $partida['titulo'] ?: 'Partida ' . (int) $partida['numero'];
            $pdo->prepare(
                "INSERT INTO notas_personaje (personaje_id, seccion, titulo, contenido, partida_id)
                 VALUES (?, 'partida', ?, ?, ?)"
            )->execute([$idPersonaje, $titulo, $cambios['resumen'], $idPartida]);
        }

        // 3. Ha jugado: asistencia confirmada con este personaje
        guardar_asistencia($pdo, $idPartida, $idUsuario, true, $idPersonaje);

        // 4. La partida pasa a jugada
        $pdo->prepare(
            "UPDATE partidas
                SET estado = 'cerrada',
                    inicio_real = COALESCE(inicio_real, inicio),
                    fin_real = NOW()
              WHERE id = ?"
        )->execute([$idPartida]);

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}
