<?php
/**
 * backend/modelos/personajes.php
 * --------------------------------------------------------------
 * Consultas sobre los personajes de un usuario: listado, ficha,
 * crear, editar, deshabilitar, borrar y asignar a una campaña.
 *
 * Dos ideas que conviene tener claras:
 *  - estado  ('activo' | 'en_pausa' | 'retirado'): lo que vive el personaje
 *            en la historia; lo elige el jugador al editar la ficha.
 *  - activo  (true | false): si se puede jugar con él. Un personaje
 *            deshabilitado sigue en la lista, en gris, pero no entra en
 *            ninguna partida más.
 * Borrar es un borrado lógico (eliminado_en): desaparece de la lista y
 * de su campaña, pero sus notas antiguas no rompen el historial.
 */

/** Campos que se devuelven en el listado y al principio de la ficha. */
const PERSONAJE_CAMPOS = 'p.id, p.nombre, p.clase_oficio, p.nivel, p.estado, p.activo, p.imagen_url,
        p.vida_actual, p.vida_max, p.resistencia_actual, p.resistencia_max, p.estado_salud,
        p.experiencia, p.experiencia_siguiente, p.trasfondo, p.campana_id,
        c.titulo AS campana_titulo, c.estado AS campana_estado';

/**
 * Da forma a una fila de personaje para el cliente (tipos y campaña anidada).
 *
 * @param array $fila Fila con los campos de PERSONAJE_CAMPOS.
 * @return array Personaje listo para el JSON.
 */
function formatear_personaje(array $fila): array
{
    foreach (['id', 'nivel', 'vida_actual', 'vida_max', 'resistencia_actual', 'resistencia_max', 'experiencia'] as $campo) {
        $fila[$campo] = (int) $fila[$campo];
    }
    $fila['experiencia_siguiente'] = $fila['experiencia_siguiente'] === null ? null : (int) $fila['experiencia_siguiente'];
    $fila['activo'] = (bool) $fila['activo'];
    $fila['campana'] = $fila['campana_id'] === null ? null : [
        'id'     => (int) $fila['campana_id'],
        'titulo' => $fila['campana_titulo'],
        'estado' => $fila['campana_estado'],
    ];
    unset($fila['campana_id'], $fila['campana_titulo'], $fila['campana_estado']);
    return $fila;
}

/**
 * Personajes del usuario (sin los borrados), los activos primero.
 *
 * @param PDO $pdo       Conexión.
 * @param int $idUsuario Dueño.
 * @return array Lista de personajes.
 */
function listar_personajes(PDO $pdo, int $idUsuario): array
{
    $consulta = $pdo->prepare(
        'SELECT ' . PERSONAJE_CAMPOS . '
           FROM personajes p
      LEFT JOIN campanas c ON c.id = p.campana_id AND c.eliminada_en IS NULL
          WHERE p.usuario_id = ? AND p.eliminado_en IS NULL
       ORDER BY p.activo DESC, FIELD(p.estado, \'activo\', \'en_pausa\', \'retirado\'), p.actualizado_en DESC'
    );
    $consulta->execute([$idUsuario]);
    return array_map('formatear_personaje', $consulta->fetchAll());
}

/**
 * Un personaje del usuario. Devuelve null si no existe, está borrado o es de otra persona.
 *
 * @param PDO $pdo         Conexión.
 * @param int $idPersonaje Personaje.
 * @param int $idUsuario   Dueño esperado.
 * @return array|null Personaje formateado.
 */
function obtener_personaje(PDO $pdo, int $idPersonaje, int $idUsuario): ?array
{
    $consulta = $pdo->prepare(
        'SELECT ' . PERSONAJE_CAMPOS . '
           FROM personajes p
      LEFT JOIN campanas c ON c.id = p.campana_id AND c.eliminada_en IS NULL
          WHERE p.id = ? AND p.usuario_id = ? AND p.eliminado_en IS NULL'
    );
    $consulta->execute([$idPersonaje, $idUsuario]);
    $fila = $consulta->fetch();
    return $fila ? formatear_personaje($fila) : null;
}

/**
 * Personaje del usuario en una campaña concreta (o null si no tiene).
 *
 * @param PDO $pdo       Conexión.
 * @param int $idUsuario Jugador.
 * @param int $idCampana Campaña.
 * @return array|null Personaje formateado.
 */
function personaje_en_campana(PDO $pdo, int $idUsuario, int $idCampana): ?array
{
    $consulta = $pdo->prepare(
        'SELECT ' . PERSONAJE_CAMPOS . '
           FROM personajes p
           JOIN campanas c ON c.id = p.campana_id
          WHERE p.usuario_id = ? AND p.campana_id = ? AND p.eliminado_en IS NULL'
    );
    $consulta->execute([$idUsuario, $idCampana]);
    $fila = $consulta->fetch();
    return $fila ? formatear_personaje($fila) : null;
}

/**
 * Ficha completa: añade características, habilidades, inventario,
 * modificadores activos, notas privadas y resúmenes de partida.
 *
 * @param PDO   $pdo       Conexión.
 * @param array $personaje Personaje devuelto por obtener_personaje().
 * @return array Ficha lista para el JSON.
 */
function ficha_personaje(PDO $pdo, array $personaje): array
{
    $id = $personaje['id'];

    $consulta = $pdo->prepare(
        'SELECT nombre, abreviatura, valor_base FROM personaje_caracteristicas WHERE personaje_id = ? ORDER BY orden, id'
    );
    $consulta->execute([$id]);
    $personaje['caracteristicas'] = array_map(function (array $c) {
        $c['valor_base'] = (int) $c['valor_base'];
        // Si no hay abreviatura se usan las tres primeras letras (FUE, DES…)
        $c['abreviatura'] = $c['abreviatura'] ?: mb_strtoupper(mb_substr($c['nombre'], 0, 3));
        return $c;
    }, $consulta->fetchAll());

    $consulta = $pdo->prepare('SELECT nombre, bonificador FROM personaje_habilidades WHERE personaje_id = ? ORDER BY id');
    $consulta->execute([$id]);
    $personaje['habilidades'] = array_map(function (array $h) {
        $h['bonificador'] = (int) $h['bonificador'];
        return $h;
    }, $consulta->fetchAll());

    $consulta = $pdo->prepare(
        'SELECT id, nombre, detalle, tipo, cantidad FROM personaje_inventario WHERE personaje_id = ? ORDER BY id'
    );
    $consulta->execute([$id]);
    $personaje['inventario'] = array_map(function (array $o) {
        $o['id'] = (int) $o['id'];
        $o['cantidad'] = (int) $o['cantidad'];
        return $o;
    }, $consulta->fetchAll());

    $consulta = $pdo->prepare(
        'SELECT caracteristica, valor, descripcion, duracion FROM personaje_modificadores
          WHERE personaje_id = ? AND activo = TRUE ORDER BY id'
    );
    $consulta->execute([$id]);
    $personaje['modificadores'] = array_map(function (array $m) {
        $m['valor'] = (int) $m['valor'];
        return $m;
    }, $consulta->fetchAll());

    // Notas privadas (la sección "libre" es el cuadro «Mis notas» de la ficha)
    $consulta = $pdo->prepare(
        "SELECT contenido FROM notas_personaje WHERE personaje_id = ? AND seccion = 'libre' ORDER BY id DESC LIMIT 1"
    );
    $consulta->execute([$id]);
    $personaje['notas'] = $consulta->fetchColumn() ?: '';

    // Campañas en las que participa (para la confirmación de borrado)
    $personaje['campanas'] = $personaje['campana'] ? [$personaje['campana']] : [];

    return $personaje;
}

/**
 * Inserta las filas de características, habilidades e inventario.
 * Se usa al crear y al editar (después de borrar las anteriores).
 *
 * @param PDO   $pdo         Conexión (dentro de una transacción).
 * @param int   $idPersonaje Personaje.
 * @param array $datos       caracteristicas, habilidades, inventario (ya validados).
 */
function guardar_listas_personaje(PDO $pdo, int $idPersonaje, array $datos): void
{
    if (isset($datos['caracteristicas'])) {
        $insertar = $pdo->prepare(
            'INSERT INTO personaje_caracteristicas (personaje_id, nombre, abreviatura, valor_base, orden) VALUES (?, ?, ?, ?, ?)'
        );
        foreach ($datos['caracteristicas'] as $orden => $c) {
            $insertar->execute([$idPersonaje, $c['nombre'], $c['abreviatura'] ?? null, $c['valor_base'], $orden + 1]);
        }
    }
    if (isset($datos['habilidades'])) {
        $insertar = $pdo->prepare('INSERT INTO personaje_habilidades (personaje_id, nombre, bonificador) VALUES (?, ?, ?)');
        foreach ($datos['habilidades'] as $h) {
            $insertar->execute([$idPersonaje, $h['nombre'], $h['bonificador']]);
        }
    }
    if (isset($datos['inventario'])) {
        $insertar = $pdo->prepare(
            'INSERT INTO personaje_inventario (personaje_id, nombre, detalle, tipo, cantidad) VALUES (?, ?, ?, ?, ?)'
        );
        foreach ($datos['inventario'] as $o) {
            $insertar->execute([$idPersonaje, $o['nombre'], $o['detalle'] ?? null, $o['tipo'] ?? 'objeto', $o['cantidad']]);
        }
    }
}

/**
 * Crea un personaje con todas sus listas.
 *
 * @param PDO   $pdo       Conexión.
 * @param int   $idUsuario Dueño.
 * @param array $datos     nombre, clase_oficio, nivel, campana_id (o null), trasfondo,
 *                         vida_max, resistencia_max, caracteristicas, habilidades, inventario.
 * @return int Id del personaje nuevo.
 */
function crear_personaje(PDO $pdo, int $idUsuario, array $datos): int
{
    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            'INSERT INTO personajes
                (usuario_id, campana_id, nombre, clase_oficio, nivel, trasfondo,
                 vida_max, vida_actual, resistencia_max, resistencia_actual)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $idUsuario, $datos['campana_id'], $datos['nombre'], $datos['clase_oficio'], $datos['nivel'],
            $datos['trasfondo'], $datos['vida_max'], $datos['vida_max'], $datos['resistencia_max'], $datos['resistencia_max'],
        ]);
        $id = (int) $pdo->lastInsertId();
        guardar_listas_personaje($pdo, $id, $datos);
        $pdo->commit();
        return $id;
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

/**
 * Edita un personaje. Las listas que llegan (características, inventario)
 * sustituyen a las anteriores; las que no llegan no se tocan.
 *
 * @param PDO   $pdo         Conexión.
 * @param int   $idPersonaje Personaje (ya comprobado que es del usuario).
 * @param array $datos       nombre, clase_oficio, nivel, campana_id, estado, vida_actual,
 *                           vida_max, experiencia, trasfondo y, opcionales,
 *                           caracteristicas e inventario.
 */
function actualizar_personaje(PDO $pdo, int $idPersonaje, array $datos): void
{
    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            'UPDATE personajes
                SET nombre = ?, clase_oficio = ?, nivel = ?, campana_id = ?, estado = ?,
                    vida_max = ?, vida_actual = ?, experiencia = ?, trasfondo = ?
              WHERE id = ?'
        )->execute([
            $datos['nombre'], $datos['clase_oficio'], $datos['nivel'], $datos['campana_id'], $datos['estado'],
            $datos['vida_max'], min($datos['vida_actual'], $datos['vida_max']), $datos['experiencia'], $datos['trasfondo'],
            $idPersonaje,
        ]);

        if (isset($datos['caracteristicas'])) {
            $pdo->prepare('DELETE FROM personaje_caracteristicas WHERE personaje_id = ?')->execute([$idPersonaje]);
        }
        if (isset($datos['inventario'])) {
            $pdo->prepare('DELETE FROM personaje_inventario WHERE personaje_id = ?')->execute([$idPersonaje]);
        }
        guardar_listas_personaje($pdo, $idPersonaje, $datos);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

/**
 * Habilita o deshabilita un personaje. Deshabilitado = no se puede jugar
 * con él (sale en gris en la lista), pero no se borra.
 *
 * @param PDO  $pdo         Conexión.
 * @param int  $idPersonaje Personaje.
 * @param bool $activo      false para deshabilitar, true para volver a habilitar.
 */
function cambiar_activo_personaje(PDO $pdo, int $idPersonaje, bool $activo): void
{
    $pdo->prepare('UPDATE personajes SET activo = ? WHERE id = ?')->execute([$activo ? 1 : 0, $idPersonaje]);
}

/**
 * Borra un personaje: desaparece de la lista y de la campaña en la que
 * estuviera (se libera su plaza), y deja de estar apuntado a partidas futuras.
 *
 * @param PDO $pdo         Conexión.
 * @param int $idPersonaje Personaje.
 */
function borrar_personaje(PDO $pdo, int $idPersonaje): void
{
    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            "UPDATE partida_asistentes a JOIN partidas p ON p.id = a.partida_id
                SET a.personaje_id = NULL
              WHERE a.personaje_id = ? AND p.estado IN ('programada', 'en_curso')"
        )->execute([$idPersonaje]);
        $pdo->prepare(
            'UPDATE personajes SET eliminado_en = NOW(), campana_id = NULL, activo = FALSE WHERE id = ?'
        )->execute([$idPersonaje]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

/**
 * Personajes del usuario que se pueden llevar a una campaña: activos,
 * sin campaña y sin borrar.
 *
 * @param PDO $pdo       Conexión.
 * @param int $idUsuario Jugador.
 * @return array Lista corta (id, nombre, clase_oficio, nivel).
 */
function personajes_libres(PDO $pdo, int $idUsuario): array
{
    $consulta = $pdo->prepare(
        "SELECT id, nombre, clase_oficio, nivel FROM personajes
          WHERE usuario_id = ? AND campana_id IS NULL AND eliminado_en IS NULL
            AND activo = TRUE AND estado <> 'retirado'
       ORDER BY nombre"
    );
    $consulta->execute([$idUsuario]);
    return array_map(function (array $p) {
        $p['id'] = (int) $p['id'];
        $p['nivel'] = (int) $p['nivel'];
        return $p;
    }, $consulta->fetchAll());
}

/**
 * Asigna un personaje libre a una campaña. Si el usuario ya tenía allí un
 * personaje deshabilitado, ese sale de la campaña para dejarle sitio.
 *
 * @param PDO $pdo         Conexión.
 * @param int $idPersonaje Personaje (libre, del usuario).
 * @param int $idUsuario   Jugador.
 * @param int $idCampana   Campaña.
 */
function asignar_personaje(PDO $pdo, int $idPersonaje, int $idUsuario, int $idCampana): void
{
    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            'UPDATE personajes SET campana_id = NULL
              WHERE usuario_id = ? AND campana_id = ? AND (activo = FALSE OR eliminado_en IS NOT NULL)'
        )->execute([$idUsuario, $idCampana]);
        $pdo->prepare('UPDATE personajes SET campana_id = ? WHERE id = ?')->execute([$idCampana, $idPersonaje]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}
