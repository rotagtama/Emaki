<?php
/**
 * backend/modelos/campanas.php
 * --------------------------------------------------------------
 * Consultas sobre campañas desde el punto de vista de quien juega:
 * mis campañas, la información de una campaña, unirse con el código
 * de la mesa y salir de ella.
 *
 * Recordatorio de roles: el GM está en campanas.gm_id; jugadores y
 * co-GM están en miembros_campana (estado 'activo'). Ver rol_en_campana()
 * en helpers/sesiones.php.
 */

require_once __DIR__ . '/partidas.php';
require_once __DIR__ . '/personajes.php';

/** Nombres legibles de las ambientaciones guardadas como ENUM. */
const AMBIENTACIONES = [
    'japon_feudal'  => 'Japón feudal mítico',
    'edo'           => 'Japón Edo',
    'costa_piratas' => 'Costa pirata',
    'personalizada' => 'Ambientación propia',
];

/**
 * Iniciales para el avatar («Robinson Tamayo» -> «RT», «Sara» -> «SA»).
 *
 * @param string $nombre Nombre visible.
 * @return string Dos letras en mayúscula.
 */
function iniciales(string $nombre): string
{
    $partes = preg_split('/\s+/u', trim($nombre)) ?: [''];
    $letras = count($partes) > 1
        ? mb_substr($partes[0], 0, 1) . mb_substr(end($partes), 0, 1)
        : mb_substr($partes[0], 0, 2);
    return mb_strtoupper($letras);
}

/**
 * Campañas del usuario.
 *
 * @param PDO    $pdo       Conexión.
 * @param int    $idUsuario Usuario.
 * @param string $rol       'jugador' (en las que juega) o 'gm' (las que dirige como GM o co-GM).
 * @return array Lista con: id, titulo, descripcion, estado, color, gm, sistema,
 *               mi_rol, mi_personaje {id, nombre} | null, proxima_partida | null.
 */
function listar_campanas(PDO $pdo, int $idUsuario, string $rol): array
{
    if ($rol === 'gm') {
        $filtro = "(c.gm_id = :u1 OR EXISTS (SELECT 1 FROM miembros_campana m
                     WHERE m.campana_id = c.id AND m.usuario_id = :u2 AND m.estado = 'activo' AND m.rol = 'co_gm'))";
    } else {
        $filtro = "EXISTS (SELECT 1 FROM miembros_campana m
                     WHERE m.campana_id = c.id AND m.usuario_id = :u1 AND m.estado = 'activo' AND m.rol = 'jugador')";
    }
    $consulta = $pdo->prepare(
        "SELECT c.id, c.titulo, c.lema, c.descripcion, c.estado, c.color_calendario AS color, c.portada_url,
                g.nombre_visible AS gm, COALESCE(s.nombre, c.sistema_otro) AS sistema,
                CASE WHEN c.gm_id = :u3 THEN 'gm' ELSE
                  (SELECT m.rol FROM miembros_campana m WHERE m.campana_id = c.id AND m.usuario_id = :u4) END AS mi_rol,
                (SELECT COUNT(*) FROM miembros_campana m WHERE m.campana_id = c.id AND m.estado = 'activo') AS jugadores
           FROM campanas c
           JOIN usuarios g ON g.id = c.gm_id
      LEFT JOIN sistemas_juego s ON s.id = c.sistema_id
          WHERE c.eliminada_en IS NULL AND $filtro
       ORDER BY FIELD(c.estado, 'activa', 'borrador', 'en_pausa', 'terminada', 'archivada'), c.titulo"
    );
    // Con sentencias preparadas reales un mismo :parametro no se puede repetir
    $parametros = ['u1' => $idUsuario, 'u3' => $idUsuario, 'u4' => $idUsuario];
    if ($rol === 'gm') {
        $parametros['u2'] = $idUsuario;
    }
    $consulta->execute($parametros);

    $campanas = [];
    foreach ($consulta->fetchAll() as $c) {
        $id = (int) $c['id'];
        $personaje = personaje_en_campana($pdo, $idUsuario, $id);
        $campanas[] = [
            'id'              => $id,
            'titulo'          => $c['titulo'],
            'lema'            => $c['lema'],
            'descripcion'     => $c['descripcion'],
            'estado'          => $c['estado'],
            'color'           => $c['color'],
            'portada_url'     => $c['portada_url'],
            'gm'              => $c['gm'],
            'sistema'         => $c['sistema'],
            'jugadores'       => (int) $c['jugadores'],
            'mi_rol'          => $c['mi_rol'],
            'mi_personaje'    => $personaje ? ['id' => $personaje['id'], 'nombre' => $personaje['nombre']] : null,
            'proxima_partida' => proxima_partida(listar_partidas_de_campana($pdo, $id, $idUsuario)),
        ];
    }
    return $campanas;
}

/**
 * Información de una campaña para la página «Campaña»: resumen, grupo,
 * mi personaje, personajes que puedo asignar, partidas y la próxima.
 * No comprueba permisos (hazlo antes con exigir_miembro()).
 *
 * @param PDO    $pdo       Conexión.
 * @param int    $idCampana Campaña.
 * @param int    $idUsuario Usuario que pregunta.
 * @param string $miRol     Papel del usuario ('gm', 'co_gm' o 'jugador').
 * @return array|null Detalle o null si la campaña no existe.
 */
function detalle_campana(PDO $pdo, int $idCampana, int $idUsuario, string $miRol): ?array
{
    $consulta = $pdo->prepare(
        'SELECT c.id, c.titulo, c.lema, c.descripcion, c.mundo_resumen, c.estado, c.ambientacion,
                c.ambientacion_propia, c.tono, c.plazas_jugador, c.frecuencia, c.codigo_mesa,
                c.color_calendario AS color, c.portada_url,
                c.gm_id, g.nombre_visible AS gm, COALESCE(s.nombre, c.sistema_otro) AS sistema
           FROM campanas c
           JOIN usuarios g ON g.id = c.gm_id
      LEFT JOIN sistemas_juego s ON s.id = c.sistema_id
          WHERE c.id = ? AND c.eliminada_en IS NULL'
    );
    $consulta->execute([$idCampana]);
    $c = $consulta->fetch();
    if (!$c) {
        return null;
    }

    // Grupo: primero el GM, luego co-GM y jugadores con su personaje
    $consulta = $pdo->prepare(
        "SELECT u.id, u.nombre_visible AS nombre, m.rol,
                (SELECT pj.nombre FROM personajes pj
                  WHERE pj.usuario_id = u.id AND pj.campana_id = m.campana_id AND pj.eliminado_en IS NULL) AS personaje
           FROM miembros_campana m
           JOIN usuarios u ON u.id = m.usuario_id
          WHERE m.campana_id = ? AND m.estado = 'activo'
       ORDER BY FIELD(m.rol, 'co_gm', 'jugador'), u.nombre_visible"
    );
    $consulta->execute([$idCampana]);
    $grupo = [[
        'id' => (int) $c['gm_id'], 'nombre' => $c['gm'], 'iniciales' => iniciales($c['gm']),
        'rol' => 'gm', 'papel' => 'GM', 'personaje' => null, 'soy_yo' => (int) $c['gm_id'] === $idUsuario,
    ]];
    foreach ($consulta->fetchAll() as $m) {
        $grupo[] = [
            'id'        => (int) $m['id'],
            'nombre'    => $m['nombre'],
            'iniciales' => iniciales($m['nombre']),
            'rol'       => $m['rol'],
            'papel'     => $m['rol'] === 'co_gm' ? 'Co-GM' : ($m['personaje'] ?: 'Sin personaje'),
            'personaje' => $m['personaje'],
            'soy_yo'    => (int) $m['id'] === $idUsuario,
        ];
    }

    $partidas = listar_partidas_de_campana($pdo, $idCampana, $idUsuario);
    $miPersonaje = personaje_en_campana($pdo, $idUsuario, $idCampana);

    return [
        'id'              => (int) $c['id'],
        'titulo'          => $c['titulo'],
        'lema'            => $c['lema'],
        'descripcion'     => $c['descripcion'],
        'resumen'         => $c['mundo_resumen'] ?: $c['descripcion'],
        'estado'          => $c['estado'],
        'ambientacion'    => $c['ambientacion'] === 'personalizada'
                                ? ($c['ambientacion_propia'] ?: AMBIENTACIONES['personalizada'])
                                : (AMBIENTACIONES[$c['ambientacion']] ?? null),
        'tono'            => $c['tono'],
        'sistema'         => $c['sistema'],
        'color'           => $c['color'],
        'portada_url'     => $c['portada_url'],
        'gm'              => ['id' => (int) $c['gm_id'], 'nombre' => $c['gm']],
        'mi_rol'          => $miRol,
        'codigo_mesa'     => $miRol === 'jugador' ? null : $c['codigo_mesa'], // el código solo lo ve quien dirige
        'jugadores'       => count($grupo) - 1,
        'grupo'           => $grupo,
        'mi_personaje'    => $miPersonaje,
        'personajes_libres' => $miRol === 'gm' ? [] : personajes_libres($pdo, $idUsuario),
        'partidas'        => $partidas,
        'proxima_partida' => proxima_partida($partidas),
    ];
}

/**
 * Busca una campaña activa por su código de mesa (sin distinguir mayúsculas).
 *
 * @param PDO    $pdo    Conexión.
 * @param string $codigo Código, por ejemplo "KOYA-4821".
 * @return array|null id, titulo, gm_id, estado.
 */
function campana_por_codigo(PDO $pdo, string $codigo): ?array
{
    $consulta = $pdo->prepare(
        'SELECT id, titulo, gm_id, estado, plazas_jugador FROM campanas
          WHERE UPPER(codigo_mesa) = UPPER(?) AND eliminada_en IS NULL'
    );
    $consulta->execute([$codigo]);
    $fila = $consulta->fetch();
    return $fila ?: null;
}

/**
 * Mete al usuario como jugador. Si ya había estado y se fue, vuelve a entrar.
 *
 * @param PDO $pdo       Conexión.
 * @param int $idCampana Campaña.
 * @param int $idUsuario Usuario.
 */
function unir_a_campana(PDO $pdo, int $idCampana, int $idUsuario): void
{
    $pdo->prepare(
        "INSERT INTO miembros_campana (campana_id, usuario_id, rol, estado)
         VALUES (?, ?, 'jugador', 'activo')
         ON DUPLICATE KEY UPDATE estado = 'activo', unido_en = NOW()"
    )->execute([$idCampana, $idUsuario]);
}

/**
 * ¿Está expulsado de la campaña? (un expulsado no puede volver con el código)
 *
 * @param PDO $pdo       Conexión.
 * @param int $idCampana Campaña.
 * @param int $idUsuario Usuario.
 * @return bool
 */
function esta_expulsado(PDO $pdo, int $idCampana, int $idUsuario): bool
{
    $consulta = $pdo->prepare(
        "SELECT 1 FROM miembros_campana WHERE campana_id = ? AND usuario_id = ? AND estado = 'expulsado'"
    );
    $consulta->execute([$idCampana, $idUsuario]);
    return (bool) $consulta->fetchColumn();
}

/**
 * Salir de una campaña: deja de ser miembro, su personaje queda libre
 * para otra campaña y deja de estar apuntado a las partidas por jugar.
 *
 * @param PDO $pdo       Conexión.
 * @param int $idCampana Campaña.
 * @param int $idUsuario Usuario.
 */
function abandonar_campana(PDO $pdo, int $idCampana, int $idUsuario): void
{
    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            "UPDATE miembros_campana SET estado = 'abandonado' WHERE campana_id = ? AND usuario_id = ?"
        )->execute([$idCampana, $idUsuario]);
        $pdo->prepare(
            'UPDATE personajes SET campana_id = NULL WHERE campana_id = ? AND usuario_id = ?'
        )->execute([$idCampana, $idUsuario]);
        $pdo->prepare(
            "DELETE a FROM partida_asistentes a JOIN partidas p ON p.id = a.partida_id
              WHERE p.campana_id = ? AND a.usuario_id = ? AND p.estado IN ('programada', 'en_curso')"
        )->execute([$idCampana, $idUsuario]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}
