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

/**
 * Envía la respuesta JSON y termina el script.
 *
 * @param int    $codigoHttp Código HTTP de la respuesta.
 * @param bool   $ok         true si la operación ha ido bien.
 * @param string $mensaje    Texto para mostrar al usuario.
 * @param mixed  $datos      Datos de la respuesta o null.
 * @param array  $errores    Errores concretos (solo cuando ok = false).
 */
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

/**
 * Respuesta correcta (ok = true).
 *
 * @param mixed  $datos      Lo que necesita el cliente (array, objeto o null).
 * @param string $mensaje    Texto corto que el cliente puede mostrar.
 * @param int    $codigoHttp 200 por defecto; 201 al crear algo.
 */
function responder_exito($datos = null, string $mensaje = 'OK', int $codigoHttp = 200): void
{
    responder($codigoHttp, true, $mensaje, $datos);
}

/**
 * Respuesta de error (ok = false).
 *
 * @param string $mensaje    Motivo general («Revisa los datos del formulario»).
 * @param int    $codigoHttp 400, 401, 403, 404, 409, 422…
 * @param array  $errores    Lista de errores concretos (uno por campo o regla).
 */
function responder_error(string $mensaje, int $codigoHttp = 400, array $errores = []): void
{
    responder($codigoHttp, false, $mensaje, null, $errores);
}

/**
 * Respuesta para listados. Siempre devuelve la misma forma, haya o no
 * elementos, para que el cliente decida si pinta la lista o el estado vacío:
 *     datos: { elementos: [...], total: N, ...$extra }
 *
 * @param array  $elementos Filas del listado (puede estar vacío).
 * @param string $mensaje   Texto para el cliente.
 * @param array  $extra     Datos de contexto que acompañan a la lista (contadores, campaña…).
 */
function responder_lista(array $elementos, string $mensaje = 'OK', array $extra = []): void
{
    responder_exito(['elementos' => array_values($elementos), 'total' => count($elementos)] + $extra, $mensaje);
}

// Cualquier error no controlado (SQL, PHP...) llega al cliente como JSON
// genérico; el detalle técnico solo se escribe en el log del servidor.
set_exception_handler(function (Throwable $e) {
    error_log('[emaki] ' . get_class($e) . ': ' . $e->getMessage() . ' en ' . $e->getFile() . ':' . $e->getLine());
    responder_error('Error interno del servidor', 500);
});

/**
 * Corta la petición con 405 si no usa uno de los métodos permitidos.
 *
 * @param string ...$permitidos Métodos aceptados ('GET', 'POST', 'PUT', 'DELETE').
 * @return string El método usado.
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
 * y formularios normales. Sirve para POST, PUT y DELETE.
 *
 * @return array Datos recibidos (vacío si no hay cuerpo).
 */
function leer_datos(): array
{
    $tipo = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($tipo, 'application/json') === false) {
        return $_POST;
    }

    $cuerpo = file_get_contents('php://input');
    if (trim($cuerpo) === '') {
        return [];
    }
    $datos = json_decode($cuerpo, true);
    if (!is_array($datos)) {
        responder_error('El cuerpo de la petición no es un JSON válido', 400);
    }
    return $datos;
}

/**
 * Devuelve un campo de texto de $datos o '' si no existe o no es texto.
 *
 * @param array  $datos Datos recibidos.
 * @param string $campo Nombre del campo.
 * @return string
 */
function campo_texto(array $datos, string $campo): string
{
    $valor = $datos[$campo] ?? '';
    return is_scalar($valor) ? (string) $valor : '';
}
