<?php

// 1. Avisar al navegador de que la respuesta será en formato JSON
header('Content-Type: application/json; charset=utf-8');

// 2. Comprobar que la petición viene por POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'exito' => false,
        'mensaje' => 'Método no permitido'
    ]);
    exit;
}

// 3. Leer el JSON que envió JavaScript
$jsonRecibido = file_get_contents('php://input');
$datos = json_decode($jsonRecibido, true);

// 4. Responder con código 200 OK y devolver datos de prueba
http_response_code(200);
echo json_encode([
    'exito' => true,
    'mensaje' => 'Login de prueba correcto',
    'datosRecibidos' => $datos // Te los devuelvo para que veas que llegaron bien
]);









/**
 * PUBLIC/API/login.php
 * --------------------------------------------------------------
 * POST -> inicia sesión.
 *         Campos: identificador, contrasena, rol ("medico" | "paciente")
 *         (paciente: identificador = DNI; médico: identificador = su ID)
 * GET  -> comprueba si hay una sesión activa.
 */

<<<<<<< HEAD:Emaki_Web/php/PUBLIC/API/login.php
/* require_once __DIR__ . '/../../APP/respuestas.php';
require_once __DIR__ . '/../../APP/conexion.php';
require_once __DIR__ . '/../../APP/sesiones.php';
=======
require_once __DIR__ . '/../helpers/respuestas.php';
require_once __DIR__ . '/../config/conexion.php';
require_once __DIR__ . '/../helpers/sesiones.php';
>>>>>>> 72dac8fe9d29a80360949db5ff75d3ab9547d81a:Emaki_Web/backend/api/login.php

$metodo = $_SERVER['REQUEST_METHOD'];

if ($metodo === 'GET') {
    // Comprobar la sesión activa
    $usuario = obtener_usuario_sesion();
    if ($usuario === null) {
        responder_exito(['autenticado' => false], 'No hay sesión activa');
    }
    responder_exito([
        'autenticado' => true,
        'id' => $usuario['id'],
        'rol' => $usuario['rol'],
    ], 'Sesión activa');
}

exigir_metodo('POST'); // cualquier otro método -> 405

// 1) Recibir y validar los datos
$datos = obtener_datos_post();
$identificador = obtener_texto($datos, 'identificador');
$contrasena = obtener_texto($datos, 'contrasena');
$rol = obtener_texto($datos, 'rol');

$errores = [];
if ($error = validar_texto($identificador, 'identificador', true, 50)) 
    { $errores[] = $error; 
}
if ($error = validar_texto($contrasena, 'contrasena', true, 100))      
    { $errores[] = $error; 
}
if (!in_array($rol, ROLES_VALIDOS, true)) {
    $errores[] = 'El rol debe ser "medico" o "paciente"';
}
if ($errores) {
    responder_error('Datos de acceso no válidos', 422, $errores);
}

// 2) Comprobar credenciales en la base de datos
$usuario = autenticar_usuario($pdo, $identificador, $contrasena, $rol);
if ($usuario === null) {
    responder_error('Credenciales incorrectas', 401);
}

// 3) Iniciar sesión (se guardan id y rol) y responder
abrir_sesion($usuario['id'], $rol);
responder_exito([
    'id' => $usuario['id'],
    'nombre' => $usuario['nombre'],
    'rol' => $rol,
], 'Sesión iniciada correctamente');
 */