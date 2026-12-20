<?php
/**
 * backend/api/personajes.php
 * --------------------------------------------------------------
 * Personajes del usuario con sesión abierta.
 *
 * GET    personajes.php                -> mis personajes
 *        200 datos: { elementos: [personaje…], total, contadores: {activo, en_pausa, retirado, deshabilitado} }
 * GET    personajes.php?id=1           -> ficha completa (características, inventario, notas…)
 *
 * POST   personajes.php                -> crear. Cuerpo: { nombre, clase_oficio, nivel, campana_id|null,
 *                                         trasfondo, vida_max, resistencia_max, caracteristicas[],
 *                                         habilidades[], inventario[], imagen (nombre del archivo)|null }
 *        201 datos: { id, nombre }
 * POST   { accion: "deshabilitar" | "habilitar", personaje_id }
 * POST   { accion: "notas", personaje_id, notas }    -> guarda «Mis notas» de la ficha
 *
 * PUT    personajes.php                -> editar. Cuerpo: { personaje_id, nombre, clase_oficio, nivel,
 *                                         campana_id|null, estado, vida_actual, vida_max, experiencia,
 *                                         trasfondo, caracteristicas[], inventario[], imagen|null }
 *
 * El retrato aún no se sube al servidor (Sprint 2): el campo imagen solo
 * lleva el nombre del archivo elegido y se ignora al guardar.
 *
 * DELETE personajes.php?id=1  (o cuerpo { personaje_id }) -> borrar: sale de la lista y de su campaña
 *
 * Errores: 401 sin sesión · 404 no existe o no es tuyo · 409 conflicto · 422 datos no válidos
 */

require_once __DIR__ . '/../helpers/respuestas.php';
require_once __DIR__ . '/../helpers/sesiones.php';
require_once __DIR__ . '/../helpers/validacion.php';
require_once __DIR__ . '/../config/conexion.php';
require_once __DIR__ . '/../modelos/personajes.php';
require_once __DIR__ . '/../validadores/personajes.php';

$metodo = exigir_metodo('GET', 'POST', 'PUT', 'DELETE');
$idUsuario = exigir_sesion();
$pdo = obtener_conexion();

/**
 * Carga un personaje del usuario o corta con 404.
 *
 * @param PDO $pdo         Conexión.
 * @param int $idPersonaje Personaje.
 * @param int $idUsuario   Dueño.
 * @return array Personaje formateado.
 */
function exigir_personaje(PDO $pdo, int $idPersonaje, int $idUsuario): array
{
    $personaje = obtener_personaje($pdo, $idPersonaje, $idUsuario);
    if ($personaje === null) {
        responder_error('El personaje no existe o no es tuyo', 404);
    }
    return $personaje;
}

/**
 * Comprueba que el usuario puede llevar un personaje a la campaña indicada:
 * tiene que estar dentro (sin ser su GM) y no tener ya otro personaje activo allí.
 *
 * @param PDO      $pdo          Conexión.
 * @param int      $idUsuario    Jugador.
 * @param int|null $idCampana    Campaña elegida (null = sin campaña).
 * @param int|null $idPersonaje  Personaje que se edita (null al crear).
 */
function comprobar_campana_para_personaje(PDO $pdo, int $idUsuario, ?int $idCampana, ?int $idPersonaje): void
{
    if ($idCampana === null) {
        return;
    }
    $rol = rol_en_campana($pdo, $idUsuario, $idCampana);
    if ($rol === null) {
        responder_error('Revisa los datos del formulario', 422, ['La campaña no existe o no perteneces a ella']);
    }
    if ($rol === 'gm') {
        responder_error('Revisa los datos del formulario', 422, ['Diriges esa campaña: allí no llevas personaje']);
    }
    $otro = personaje_en_campana($pdo, $idUsuario, $idCampana);
    if ($otro !== null && $otro['id'] !== $idPersonaje) {
        responder_error('Ya tienes a ' . $otro['nombre'] . ' en esa campaña', 409);
    }
}

// ---------------------------------------------------------------- GET
if ($metodo === 'GET') {
    $idPersonaje = leer_id($_GET, 'id');
    if ($idPersonaje !== null) {
        responder_exito(ficha_personaje($pdo, exigir_personaje($pdo, $idPersonaje, $idUsuario)), 'Ficha cargada');
    }

    $personajes = listar_personajes($pdo, $idUsuario);
    $contadores = ['activo' => 0, 'en_pausa' => 0, 'retirado' => 0, 'deshabilitado' => 0];
    foreach ($personajes as $p) {
        $contadores[$p['activo'] ? $p['estado'] : 'deshabilitado']++;
    }
    $campanas = count(array_unique(array_filter(array_map(function ($p) {
        return $p['campana']['id'] ?? null;
    }, $personajes))));
    responder_lista(
        $personajes,
        $personajes ? 'Personajes cargados' : 'Todavía no tienes personajes',
        ['contadores' => $contadores, 'campanas' => $campanas]
    );
}

// ---------------------------------------------------------------- DELETE
if ($metodo === 'DELETE') {
    $datos = leer_datos() + $_GET;
    $idPersonaje = leer_id($datos, 'personaje_id') ?? exigir_id($datos, 'id', 'el personaje');
    $personaje = exigir_personaje($pdo, $idPersonaje, $idUsuario);
    borrar_personaje($pdo, $idPersonaje);
    responder_exito(
        ['personaje_id' => $idPersonaje, 'campanas' => $personaje['campana'] ? [$personaje['campana']] : []],
        $personaje['nombre'] . ' se ha borrado'
    );
}

$datos = leer_datos();

// ---------------------------------------------------------------- PUT (editar)
if ($metodo === 'PUT') {
    $idPersonaje = exigir_id($datos, 'personaje_id', 'el personaje');
    exigir_personaje($pdo, $idPersonaje, $idUsuario);

    [$limpio, $errores] = validar_personaje($datos, true);
    if ($errores) {
        responder_error('Revisa los datos del formulario', 422, $errores);
    }
    comprobar_campana_para_personaje($pdo, $idUsuario, $limpio['campana_id'], $idPersonaje);

    actualizar_personaje($pdo, $idPersonaje, $limpio);
    responder_exito(obtener_personaje($pdo, $idPersonaje, $idUsuario), 'Cambios guardados');
}

// ---------------------------------------------------------------- POST
$accion = campo_texto($datos, 'accion');

if ($accion === 'deshabilitar' || $accion === 'habilitar') {
    $idPersonaje = exigir_id($datos, 'personaje_id', 'el personaje');
    $personaje = exigir_personaje($pdo, $idPersonaje, $idUsuario);
    cambiar_activo_personaje($pdo, $idPersonaje, $accion === 'habilitar');
    responder_exito(
        obtener_personaje($pdo, $idPersonaje, $idUsuario),
        $accion === 'habilitar'
            ? $personaje['nombre'] . ' vuelve a estar disponible'
            : $personaje['nombre'] . ' queda deshabilitado: no podrá jugar en ninguna campaña'
    );
}

if ($accion === 'notas') {
    $idPersonaje = exigir_id($datos, 'personaje_id', 'el personaje');
    exigir_personaje($pdo, $idPersonaje, $idUsuario);
    $notas = trim(campo_texto($datos, 'notas'));
    if (mb_strlen($notas) > 5000) {
        responder_error('Revisa los datos', 422, ['Las notas no pueden tener más de 5000 caracteres']);
    }
    $pdo->prepare("DELETE FROM notas_personaje WHERE personaje_id = ? AND seccion = 'libre'")->execute([$idPersonaje]);
    if ($notas !== '') {
        $pdo->prepare("INSERT INTO notas_personaje (personaje_id, seccion, contenido) VALUES (?, 'libre', ?)")
            ->execute([$idPersonaje, $notas]);
    }
    responder_exito(['personaje_id' => $idPersonaje], 'Notas guardadas');
}

if ($accion !== '') {
    responder_error('Acción no reconocida', 400, ['Usa "deshabilitar", "habilitar" o "notas"']);
}

// Crear
[$limpio, $errores] = validar_personaje($datos, false);
if ($errores) {
    responder_error('Revisa los datos del formulario', 422, $errores);
}
comprobar_campana_para_personaje($pdo, $idUsuario, $limpio['campana_id'], null);

$idPersonaje = crear_personaje($pdo, $idUsuario, $limpio);
responder_exito(['id' => $idPersonaje, 'nombre' => $limpio['nombre']], 'Personaje creado correctamente', 201);
