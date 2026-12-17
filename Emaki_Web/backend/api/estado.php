<?php
/**
 * backend/api/estado.php
 * --------------------------------------------------------------
 * GET -> comprueba que el servidor llega a la base de datos.
 *        200 datos: { base_datos: "emaki_db", usuarios: N }
 *        503 si MySQL no responde.
 * Útil para saber rápido si XAMPP está bien montado:
 *        http://localhost/.../backend/api/estado.php
 */

require_once __DIR__ . '/../helpers/respuestas.php';
require_once __DIR__ . '/../config/conexion.php';

exigir_metodo('GET');

$pdo = obtener_conexion();
$fila = $pdo->query(
    'SELECT DATABASE() AS base_datos,
            (SELECT COUNT(*) FROM usuarios WHERE eliminado_en IS NULL) AS usuarios'
)->fetch();

responder_exito([
    'base_datos' => $fila['base_datos'],
    'usuarios'   => (int) $fila['usuarios'],
], 'Conexión con la base de datos correcta');
