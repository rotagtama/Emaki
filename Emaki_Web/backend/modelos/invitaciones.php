<?php
/**
 * backend/modelos/invitaciones.php
 * --------------------------------------------------------------
 * Invitaciones que un GM manda a un jugador para que entre en su
 * campaña. El jugador las ve en «Mis partidas» y puede aceptarlas
 * (entra en la campaña) o rechazarlas (desaparecen de la lista).
 */

require_once __DIR__ . '/campanas.php';

/**
 * Invitaciones pendientes del usuario, las más nuevas primero.
 *
 * @param PDO $pdo       Conexión.
 * @param int $idUsuario Invitado.
 * @return array Lista con: id, mensaje, creada_en, invitado_por, campana {id, titulo, descripcion, sistema, gm, ambientacion}.
 */
function listar_invitaciones_pendientes(PDO $pdo, int $idUsuario): array
{
    $consulta = $pdo->prepare(
        "SELECT i.id, i.mensaje, i.creada_en, p.nombre_visible AS invitado_por,
                c.id AS campana_id, c.titulo, c.descripcion, c.ambientacion, c.estado,
                g.nombre_visible AS gm, COALESCE(s.nombre, c.sistema_otro) AS sistema
           FROM invitaciones i
           JOIN campanas c ON c.id = i.campana_id AND c.eliminada_en IS NULL
           JOIN usuarios p ON p.id = i.invitado_por
           JOIN usuarios g ON g.id = c.gm_id
      LEFT JOIN sistemas_juego s ON s.id = c.sistema_id
          WHERE i.invitado_usuario_id = ? AND i.estado = 'pendiente'
       ORDER BY i.creada_en DESC"
    );
    $consulta->execute([$idUsuario]);
    return array_map(function (array $f) {
        return [
            'id'           => (int) $f['id'],
            'mensaje'      => $f['mensaje'],
            'creada_en'    => $f['creada_en'],
            'invitado_por' => $f['invitado_por'],
            'campana'      => [
                'id'           => (int) $f['campana_id'],
                'titulo'       => $f['titulo'],
                'descripcion'  => $f['descripcion'],
                'estado'       => $f['estado'],
                'gm'           => $f['gm'],
                'sistema'      => $f['sistema'],
                'ambientacion' => AMBIENTACIONES[$f['ambientacion']] ?? null,
            ],
        ];
    }, $consulta->fetchAll());
}

/**
 * Una invitación pendiente dirigida al usuario.
 *
 * @param PDO $pdo           Conexión.
 * @param int $idInvitacion  Invitación.
 * @param int $idUsuario     Invitado.
 * @return array|null id, campana_id, titulo o null si no existe, no es suya o ya está respondida.
 */
function obtener_invitacion_pendiente(PDO $pdo, int $idInvitacion, int $idUsuario): ?array
{
    $consulta = $pdo->prepare(
        "SELECT i.id, i.campana_id, c.titulo
           FROM invitaciones i JOIN campanas c ON c.id = i.campana_id AND c.eliminada_en IS NULL
          WHERE i.id = ? AND i.invitado_usuario_id = ? AND i.estado = 'pendiente'"
    );
    $consulta->execute([$idInvitacion, $idUsuario]);
    $fila = $consulta->fetch();
    return $fila ?: null;
}

/**
 * Acepta o rechaza una invitación. Al aceptar, el usuario entra como
 * jugador. En los dos casos el aviso de la invitación se marca como leído.
 *
 * @param PDO   $pdo        Conexión.
 * @param array $invitacion Fila de obtener_invitacion_pendiente().
 * @param int   $idUsuario  Invitado.
 * @param bool  $acepta     true = aceptar, false = rechazar.
 */
function responder_invitacion(PDO $pdo, array $invitacion, int $idUsuario, bool $acepta): void
{
    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            'UPDATE invitaciones SET estado = ?, respondida_en = NOW() WHERE id = ?'
        )->execute([$acepta ? 'aceptada' : 'rechazada', (int) $invitacion['id']]);

        if ($acepta) {
            unir_a_campana($pdo, (int) $invitacion['campana_id'], $idUsuario);
        }

        $pdo->prepare(
            'UPDATE avisos SET leido_en = NOW() WHERE invitacion_id = ? AND usuario_id = ? AND leido_en IS NULL'
        )->execute([(int) $invitacion['id'], $idUsuario]);

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}
