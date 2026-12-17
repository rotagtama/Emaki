<?php
/**
 * backend/config/conexion.php
 * --------------------------------------------------------------
 * Conexión única a la base de datos de Emaki (MySQL/MariaDB con PDO).
 *
 * Uso:
 *     require_once __DIR__ . '/../config/conexion.php';
 *     $pdo = obtener_conexion();
 *
 * Los valores por defecto son los de XAMPP (root sin contraseña).
 * Para usar otros sin tocar este archivo, crea junto a él
 * "conexion.local.php" (está en .gitignore) que devuelva solo
 * las claves que quieras cambiar, por ejemplo:
 *
 *     <?php return ['usuario' => 'emaki', 'clave' => 'secreto'];
 */

require_once __DIR__ . '/../helpers/respuestas.php';

/**
 * Devuelve la conexión PDO, creándola la primera vez que se pide.
 * Si MySQL no responde, contesta 503 al cliente y termina.
 */
function obtener_conexion(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $config = [
        'host'    => '127.0.0.1',
        'puerto'  => 3306,
        'base'    => 'emaki_db',
        'usuario' => 'root',
        'clave'   => '',
    ];

    $local = __DIR__ . '/conexion.local.php';
    if (is_file($local)) {
        $config = array_merge($config, require $local);
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $config['host'],
        $config['puerto'],
        $config['base']
    );

    try {
        $pdo = new PDO($dsn, $config['usuario'], $config['clave'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION, // los errores SQL lanzan excepción
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,       // filas como arrays asociativos
            PDO::ATTR_EMULATE_PREPARES   => false,                  // sentencias preparadas reales
        ]);
    } catch (PDOException $e) {
        // El detalle (usuario, host...) solo va al log, nunca al cliente
        error_log('[emaki] Sin conexión con la base de datos: ' . $e->getMessage());
        responder_error('No se puede conectar con la base de datos', 503);
    }

    return $pdo;
}
