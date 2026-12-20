<?php
/**
 * backend/api/personajes.php
 * --------------------------------------------------------------
 * POST: crea un personaje del usuario con sesión abierta.
 * La campaña es opcional y se recibe por id (campana_id); el usuario
 * tiene que ser su GM o estar dentro como jugador o co-GM.
 */

require_once __DIR__ . '/../helpers/respuestas.php';
require_once __DIR__ . '/../helpers/sesiones.php';
require_once __DIR__ . '/../config/conexion.php';

exigir_metodo('POST');
$idUsuario = exigir_sesion();

// ---- Leer los datos ----
$datos     = leer_datos();
$nombre    = trim(preg_replace('/\s+/u', ' ', campo_texto($datos, 'nombre')));
$clase     = trim(preg_replace('/\s+/u', ' ', campo_texto($datos, 'clase_oficio')));
$nivel     = campo_texto($datos, 'nivel');
$campana   = trim(campo_texto($datos, 'campana_id'));
$trasfondo = trim(campo_texto($datos, 'trasfondo'));
$vidaMax   = campo_texto($datos, 'vida_max');
$resistMax = campo_texto($datos, 'resistencia_max');

$caracteristicas = is_array($datos['caracteristicas'] ?? null) ? $datos['caracteristicas'] : [];
$habilidades     = is_array($datos['habilidades'] ?? null) ? $datos['habilidades'] : [];
$inventario      = is_array($datos['inventario'] ?? null) ? $datos['inventario'] : [];

/** true si $valor es un número entero entre $min y $max */
function entero_entre(string $valor, int $min, int $max): bool
{
    return preg_match('/^[+-]?\d{1,6}$/', trim($valor)) === 1
        && (int) $valor >= $min && (int) $valor <= $max;
}

// ---- Validar ----
$errores = [];

if ($nombre === '') {
    $errores[] = 'El nombre es obligatorio';
} elseif (mb_strlen($nombre) < 2) {
    $errores[] = 'El nombre tiene que tener al menos 2 caracteres';
} elseif (mb_strlen($nombre) > 80) {
    $errores[] = 'El nombre no puede tener más de 80 caracteres';
}

if ($clase === '') {
    $errores[] = 'La clase u oficio es obligatoria';
} elseif (mb_strlen($clase) > 60) {
    $errores[] = 'La clase u oficio no puede tener más de 60 caracteres';
}

if ($nivel === '') {
    $errores[] = 'El nivel es obligatorio';
} elseif (!entero_entre($nivel, 1, 20)) {
    $errores[] = 'El nivel tiene que ser un número entre 1 y 20';
}

if ($trasfondo === '') {
    $errores[] = 'El trasfondo es obligatorio';
} elseif (mb_strlen($trasfondo) > 2000) {
    $errores[] = 'El trasfondo no puede tener más de 2000 caracteres';
}

if (!entero_entre($vidaMax, 1, 999)) {
    $errores[] = 'La vida máxima tiene que estar entre 1 y 999';
}
if (!entero_entre($resistMax, 0, 999)) {
    $errores[] = 'La resistencia máxima tiene que estar entre 0 y 999';
}

foreach ($caracteristicas as $c) {
    $nombreC = is_array($c) ? trim(campo_texto($c, 'nombre')) : '';
    if ($nombreC === '' || mb_strlen($nombreC) > 30) {
        $errores[] = 'Hay una característica sin nombre o con un nombre demasiado largo';
    } elseif (!entero_entre(campo_texto($c, 'valor_base'), 1, 20)) {
        $errores[] = "$nombreC tiene que estar entre 1 y 20";
    }
}

if (count($habilidades) > 30) {
    $errores[] = 'No puede haber más de 30 habilidades';
}
foreach ($habilidades as $h) {
    $nombreH = is_array($h) ? trim(campo_texto($h, 'nombre')) : '';
    if ($nombreH === '' || mb_strlen($nombreH) > 60) {
        $errores[] = 'Hay una habilidad sin nombre o con un nombre demasiado largo';
    } elseif (!entero_entre(campo_texto($h, 'bonificador') ?: '0', -20, 20)) {
        $errores[] = "El bonificador de $nombreH tiene que estar entre -20 y +20";
    }
}

if (count($inventario) > 50) {
    $errores[] = 'No puede haber más de 50 objetos en el inventario';
}
foreach ($inventario as $o) {
    $nombreO = is_array($o) ? trim(campo_texto($o, 'nombre')) : '';
    if ($nombreO === '' || mb_strlen($nombreO) > 80) {
        $errores[] = 'Hay un objeto sin nombre o con un nombre demasiado largo';
    } elseif (!entero_entre(campo_texto($o, 'cantidad'), 1, 999)) {
        $errores[] = "La cantidad de $nombreO tiene que estar entre 1 y 999";
    }
}

if ($campana !== '' && !entero_entre($campana, 1, PHP_INT_MAX >> 1)) {
    $errores[] = 'La campaña elegida no es válida';
}

if ($errores) {
    responder_error('Revisa los datos del formulario', 422, array_values(array_unique($errores)));
}

$pdo = obtener_conexion();

// ---- Campaña: tiene que ser tuya (GM) o estar dentro como jugador o co-GM ----
$idCampana = null;
if ($campana !== '') {
    $idCampana = (int) $campana;
    if (rol_en_campana($pdo, $idUsuario, $idCampana) === null) {
        responder_error('Revisa los datos del formulario', 422, ['La campaña no existe o no perteneces a ella']);
    }

    // Solo un personaje por campaña (uq_personaje_campana)
    $consulta = $pdo->prepare('SELECT 1 FROM personajes WHERE campana_id = ? AND usuario_id = ?');
    $consulta->execute([$idCampana, $idUsuario]);
    if ($consulta->fetchColumn()) {
        responder_error('Ya tienes un personaje en esa campaña', 409);
    }
}

// ---- Guardar (todo o nada) ----
$pdo->beginTransaction();

$pdo->prepare(
    'INSERT INTO personajes
        (usuario_id, campana_id, nombre, clase_oficio, nivel, trasfondo,
         vida_max, vida_actual, resistencia_max, resistencia_actual)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
)->execute([
    $idUsuario, $idCampana, $nombre, $clase, (int) $nivel, $trasfondo,
    (int) $vidaMax, (int) $vidaMax, (int) $resistMax, (int) $resistMax,
]);
$idPersonaje = (int) $pdo->lastInsertId();

$insertar = $pdo->prepare(
    'INSERT INTO personaje_caracteristicas (personaje_id, nombre, valor_base, orden) VALUES (?, ?, ?, ?)'
);
foreach ($caracteristicas as $orden => $c) {
    $insertar->execute([$idPersonaje, trim($c['nombre']), (int) $c['valor_base'], $orden]);
}

$insertar = $pdo->prepare(
    'INSERT INTO personaje_habilidades (personaje_id, nombre, bonificador) VALUES (?, ?, ?)'
);
foreach ($habilidades as $h) {
    $insertar->execute([$idPersonaje, trim($h['nombre']), (int) ($h['bonificador'] ?? 0)]);
}

$insertar = $pdo->prepare(
    'INSERT INTO personaje_inventario (personaje_id, nombre, cantidad) VALUES (?, ?, ?)'
);
foreach ($inventario as $o) {
    $insertar->execute([$idPersonaje, trim($o['nombre']), (int) $o['cantidad']]);
}

$pdo->commit();

responder_exito(['id' => $idPersonaje, 'nombre' => $nombre], 'Personaje creado correctamente', 201);
