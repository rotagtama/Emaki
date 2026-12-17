<?php
/**
 * backend/api/login.php
 * --------------------------------------------------------------
 * GET  -> ¿hay sesión abierta?
 *         datos: { autenticado: false }
 *              | { autenticado: true, id, nombre_visible, correo, avatar_url }
 *
 * POST -> iniciar sesión. Cuerpo JSON o formulario:
 *         { correo, contrasena }
 *         200 datos: { id, nombre_visible, correo, avatar_url }
 *         401 credenciales incorrectas · 422 datos mal formados
 */

require_once __DIR__ . '/../helpers/respuestas.php';
require_once __DIR__ . '/../helpers/sesiones.php';
require_once __DIR__ . '/../config/conexion.php';

$metodo = exigir_metodo('GET', 'POST');
$pdo = obtener_conexion();

if ($metodo === 'GET') {
    $usuario = usuario_actual($pdo);
    if ($usuario === null) {
        responder_exito(['autenticado' => false], 'No hay sesión activa');
    }
    responder_exito(['autenticado' => true] + $usuario, 'Sesión activa');
}

// ---- POST: iniciar sesión ----
$datos  = leer_datos();
$correo = mb_strtolower(trim(campo_texto($datos, 'correo')));
$clave  = campo_texto($datos, 'contrasena');

$errores = [];
if ($correo === '') {
    $errores[] = 'El correo electrónico es obligatorio';
} elseif (mb_strlen($correo) > 150 || !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
    $errores[] = 'El correo electrónico no es válido';
}
if ($clave === '') {
    $errores[] = 'La contraseña es obligatoria';
} elseif (strlen($clave) > 255) {
    $errores[] = 'La contraseña es demasiado larga';
}
if ($errores) {
    responder_error('Revisa los datos del formulario', 422, $errores);
}

$usuario = autenticar($pdo, $correo, $clave);
if ($usuario === null) {
    responder_error('Correo o contraseña incorrectos', 401);
}

abrir_sesion($usuario['id']);
responder_exito($usuario, 'Sesión iniciada correctamente');
