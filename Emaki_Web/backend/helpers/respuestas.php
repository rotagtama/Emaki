<?php
/**
 * backend/helpers/respuestas.php
 * --------------------------------------------------------------
 * Utilidades comunes de la API: respuestas JSON, lectura de los
 * datos que envía el cliente y control del método HTTP.
 *
 * Todas las respuestas tienen la misma forma:
 *     {
 *       "ok":      true | false,
 *       "mensaje": "texto para mostrar",
 *       "datos":   { ... } | null,
 *       "errores": [ "..." ]        (vacío si ok = true)
 *     }
 */

date_default_timezone_set('Europe/Madrid');

/** Envía la respuesta JSON y termina el script. */
function responder(int $codigoHttp, bool $ok, string $mensaje, $datos = null, array $errores = []): void
{
    http_response_code($codigoHttp);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(
        ['ok' => $ok, 
        'mensaje' => $mensaje, 
        'datos' => $datos, 
        'errores' => $errores],
        JSON_UNESCAPED_UNICODE
    );
    exit;
}

function responder_exito($datos = null, string $mensaje = 'OK', int $codigoHttp = 200): void
{
    responder($codigoHttp, true, $mensaje, $datos);
}

function responder_error(string $mensaje, int $codigoHttp = 400, array $errores = []): void
{
    responder($codigoHttp, false, $mensaje, null, $errores);
}

// Cualquier error no controlado (SQL, PHP...) llega al cliente como JSON
// genérico; el detalle técnico solo se escribe en el log del servidor.
set_exception_handler(function (Throwable $e) {
    error_log('[emaki] ' . get_class($e) . ': ' . $e->getMessage() . ' en ' . $e->getFile() . ':' . $e->getLine());
    responder_error('Error interno del servidor', 500);
});

/**
 * Corta la petición con 405 si no usa uno de los métodos permitidos.
 * Devuelve el método usado.
 */
function exigir_metodo(string ...$permitidos): string
{
    $metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (!in_array($metodo, $permitidos, true)) {
        header('Allow: ' . implode(', ', $permitidos));
        responder_error('Método no permitido', 405);
    }
    return $metodo;
}

/**
 * Datos del cuerpo de la petición: admite JSON (lo que manda fetch)
 * y formularios normales.
 */
function leer_datos(): array
{
    $tipo = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($tipo, 'application/json') === false) {
        return $_POST;
    }

    $datos = json_decode(file_get_contents('php://input'), true);
    if (!is_array($datos)) {
        responder_error('El cuerpo de la petición no es un JSON válido', 400);
    }
    return $datos;
}

/** Devuelve un campo de texto de $datos o '' si no existe o no es texto. */
function campo_texto(array $datos, string $campo): string
{
    $valor = $datos[$campo] ?? '';
    return is_scalar($valor) ? (string) $valor : '';
}
