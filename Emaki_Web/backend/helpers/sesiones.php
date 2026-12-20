<?php
/**
 * backend/helpers/sesiones.php
 * --------------------------------------------------------------
 * Autenticación contra la tabla `usuarios` y manejo de la sesión.
 * En $_SESSION solo se guarda el id del usuario; el resto de datos
 * se leen de la base de datos cuando hacen falta.
 */

require_once __DIR__ . '/respuestas.php';

/** Arranca la sesión de PHP (una sola vez) con una cookie segura. */
function iniciar_sesion(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_set_cookie_params([
        'lifetime' => 0,                           // dura hasta cerrar el navegador
        'path'     => '/',
        'secure'   => !empty($_SERVER['HTTPS']),   // solo por HTTPS cuando lo haya
        'httponly' => true,                        // JavaScript no puede leerla
        'samesite' => 'Lax',
    ]);
    session_name('EMAKISESION');
    session_start();
}

/**
 * Comprueba correo y contraseña.
 * Devuelve los datos públicos del usuario o null si no son válidos.
 * No distingue entre "no existe" y "contraseña mal" para no revelar
 * qué correos están registrados.
 */
function autenticar(PDO $pdo, string $correo, string $clave): ?array
{
    $consulta = $pdo->prepare(
        'SELECT id, nombre_visible, correo, avatar_url, clave_hash
           FROM usuarios
          WHERE correo = ? AND eliminado_en IS NULL
          LIMIT 1'
    );
    $consulta->execute([$correo]);
    $fila = $consulta->fetch();

    // Las cuentas creadas con Google/Discord no tienen clave_hash
    if (!$fila || $fila['clave_hash'] === null || !password_verify($clave, $fila['clave_hash'])) {
        return null;
    }

    // Si PHP ha mejorado el algoritmo por defecto, se actualiza el hash
    if (password_needs_rehash($fila['clave_hash'], PASSWORD_DEFAULT)) {
        $pdo->prepare('UPDATE usuarios SET clave_hash = ? WHERE id = ?')
            ->execute([password_hash($clave, PASSWORD_DEFAULT), $fila['id']]);
    }

    unset($fila['clave_hash']);
    $fila['id'] = (int) $fila['id'];
    return $fila;
}

/** Guarda en la sesión al usuario que acaba de autenticarse. */
function abrir_sesion(int $idUsuario): void
{
    iniciar_sesion();
    session_regenerate_id(true); // id de sesión nuevo: evita la fijación de sesión
    $_SESSION['usuario_id'] = $idUsuario;
}

/** Id del usuario con sesión abierta, o null. */
function id_sesion(): ?int
{
    iniciar_sesion();
    return isset($_SESSION['usuario_id']) ? (int) $_SESSION['usuario_id'] : null;
}

/**
 * Datos del usuario con sesión abierta, o null.
 * Si la cuenta se ha borrado mientras tanto, cierra la sesión.
 */
function usuario_actual(PDO $pdo): ?array
{
    $id = id_sesion();
    if ($id === null) {
        return null;
    }

    $consulta = $pdo->prepare(
        'SELECT id, nombre_visible, correo, avatar_url
           FROM usuarios
          WHERE id = ? AND eliminado_en IS NULL'
    );
    $consulta->execute([$id]);
    $fila = $consulta->fetch();

    if (!$fila) {
        cerrar_sesion();
        return null;
    }
    $fila['id'] = (int) $fila['id'];
    return $fila;
}

/** Cierra la sesión y borra la cookie. */
function cerrar_sesion(): void
{
    iniciar_sesion();
    $_SESSION = [];
    $c = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires'  => time() - 3600,
        'path'     => $c['path'],
        'domain'   => $c['domain'],
        'secure'   => $c['secure'],
        'httponly' => $c['httponly'],
        'samesite' => $c['samesite'],
    ]);
    session_destroy();
}

/**
 * Para endpoints privados: devuelve el id del usuario o corta con 401.
 *     $idUsuario = exigir_sesion();
 */
function exigir_sesion(): int
{
    $id = id_sesion();
    if ($id === null) {
        responder_error('Tienes que iniciar sesión', 401);
    }
    return $id;
}

/* ------------------------------------------------------------------
 * Roles por campaña
 * ------------------------------------------------------------------
 * En Emaki el rol no es de la cuenta sino de cada campaña: la misma
 * persona puede dirigir una campaña (GM) y jugar en otras. Por eso el
 * login no devuelve un rol ni redirige según él; cada endpoint que
 * toca una campaña comprueba aquí qué papel tiene el usuario en ella.
 */

/**
 * Papel del usuario en una campaña: 'gm', 'co_gm', 'jugador' o null
 * si no pertenece a ella (o la campaña no existe o está borrada).
 */
function rol_en_campana(PDO $pdo, int $idUsuario, int $idCampana): ?string
{
    $consulta = $pdo->prepare(
        'SELECT CASE WHEN c.gm_id = :usuario_gm THEN \'gm\' ELSE m.rol END AS rol
           FROM campanas c
      LEFT JOIN miembros_campana m
             ON m.campana_id = c.id AND m.usuario_id = :usuario_miembro AND m.estado = \'activo\'
          WHERE c.id = :campana AND c.eliminada_en IS NULL'
    );
    $consulta->execute(['usuario_gm' => $idUsuario, 'usuario_miembro' => $idUsuario, 'campana' => $idCampana]);
    $rol = $consulta->fetchColumn();
    return $rol === false || $rol === null ? null : (string) $rol;
}

/**
 * Para endpoints de jugadores: corta con 403 si el usuario no está en la campaña.
 * Devuelve su papel ('gm', 'co_gm' o 'jugador').
 *     $rol = exigir_miembro($pdo, $idUsuario, $idCampana);
 */
function exigir_miembro(PDO $pdo, int $idUsuario, int $idCampana): string
{
    $rol = rol_en_campana($pdo, $idUsuario, $idCampana);
    if ($rol === null) {
        responder_error('No perteneces a esta campaña', 403);
    }
    return $rol;
}

/**
 * Para acciones de dirección (editar campaña, crear partidas, expulsar…):
 * solo el GM o un co-GM activo. Si no, 403.
 *     exigir_gm($pdo, $idUsuario, $idCampana);
 */
function exigir_gm(PDO $pdo, int $idUsuario, int $idCampana): string
{
    $rol = exigir_miembro($pdo, $idUsuario, $idCampana);
    if ($rol !== 'gm' && $rol !== 'co_gm') {
        responder_error('Solo quien dirige la campaña puede hacer esto', 403);
    }
    return $rol;
}
