<?php
/**
 * backend/helpers/validacion.php
 * --------------------------------------------------------------
 * Comprobaciones de datos que se repiten en varios endpoints.
 * Ninguna función de este archivo responde al cliente: solo dicen
 * si un valor es válido o lo devuelven limpio. Quien las usa decide
 * qué mensaje de error enviar.
 */

require_once __DIR__ . '/respuestas.php';

/**
 * Indica si un valor es un número entero dentro de un rango.
 * Acepta "+2", "-1" o "7", pero no "2.5", "abc" ni números de más de 6 cifras.
 *
 * @param mixed $valor Lo que ha llegado del cliente (texto o número).
 * @param int   $min   Valor mínimo permitido (incluido).
 * @param int   $max   Valor máximo permitido (incluido).
 * @return bool true si es un entero entre $min y $max.
 */
function entero_entre($valor, int $min, int $max): bool
{
    if (is_int($valor)) {
        return $valor >= $min && $valor <= $max;
    }
    if (!is_string($valor)) {
        return false;
    }
    $valor = str_replace('−', '-', trim($valor)); // admite el signo menos tipográfico
    return preg_match('/^[+-]?\d{1,6}$/', $valor) === 1
        && (int) $valor >= $min && (int) $valor <= $max;
}

/**
 * Convierte un valor a entero aceptando el signo menos tipográfico (−).
 *
 * @param mixed $valor Texto o número.
 * @return int El entero (0 si no se puede leer).
 */
function a_entero($valor): int
{
    return is_int($valor) ? $valor : (int) str_replace('−', '-', trim((string) $valor));
}

/**
 * Devuelve un texto sin espacios al principio ni al final y con los
 * espacios repetidos reducidos a uno. Útil para nombres y títulos.
 *
 * @param array  $datos Datos recibidos.
 * @param string $campo Nombre del campo.
 * @return string Texto limpio ('' si no existe).
 */
function texto_limpio(array $datos, string $campo): string
{
    return trim(preg_replace('/\s+/u', ' ', campo_texto($datos, $campo)));
}

/**
 * Lee un identificador (entero positivo) de un array de datos.
 *
 * @param array  $datos Datos recibidos (cuerpo de la petición o $_GET).
 * @param string $campo Nombre del campo.
 * @return int|null El id, o null si falta o no es un entero positivo.
 */
function leer_id(array $datos, string $campo): ?int
{
    $valor = $datos[$campo] ?? null;
    if (is_int($valor)) {
        return $valor > 0 ? $valor : null;
    }
    if (is_string($valor) && preg_match('/^\d{1,10}$/', trim($valor)) === 1 && (int) $valor > 0) {
        return (int) $valor;
    }
    return null;
}

/**
 * Como leer_id(), pero corta la petición con 422 si el id no es válido.
 *
 * @param array  $datos  Datos recibidos.
 * @param string $campo  Nombre del campo.
 * @param string $nombre Cómo se llama el dato para el usuario («la campaña», «la partida»…).
 * @return int El id válido.
 */
function exigir_id(array $datos, string $campo, string $nombre): int
{
    $id = leer_id($datos, $campo);
    if ($id === null) {
        responder_error('Revisa los datos enviados', 422, ["Falta $nombre o no es válida"]);
    }
    return $id;
}

/**
 * Lee un valor sí/no que puede llegar como booleano, número o texto.
 *
 * @param mixed $valor true/false, 1/0, "true"/"false", "si"/"no".
 * @return bool|null El booleano, o null si no se reconoce.
 */
function leer_booleano($valor): ?bool
{
    if (is_bool($valor)) {
        return $valor;
    }
    $texto = mb_strtolower(trim((string) $valor));
    if (in_array($texto, ['1', 'true', 'si', 'sí'], true)) {
        return true;
    }
    if (in_array($texto, ['0', 'false', 'no'], true)) {
        return false;
    }
    return null;
}
