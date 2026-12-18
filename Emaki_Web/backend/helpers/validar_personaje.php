<?php
require_once __DIR__ . '/respuestas.php';

const PJ_LIMITES = [
    'nombre_min' => 2,
    'nombre_max' => 80,
    'clase_max' => 60,
    'nivel_min' => 1,
    'nivel_max' => 20,
    'trasfondo_max' => 2000,
    'caract_min' => 1,
    'caract_max' => 20,
    'caract_nombre_max' => 30,
    'caract_abrev_max' => 5,
    'max_caract' => 12,
    'vida_min' => 1,
    'vida_max' => 999,
    'resist_min' => 0,
    'resist_max' => 999,
    'exp_max' => 9999999,
    'hab_nombre_max' => 60,
    'bonif_min' => -20,
    'bonif_max' => 20,
    'max_habilidades' => 30,
    'obj_nombre_max' => 80,
    'obj_detalle_max' => 120,
    'cantidad_max' => 999,
    'max_objetos' => 50,
    'imagen_bytes' => 2 * 1024 * 1024,
];
const PJ_TIPOS_OBJETO = ['arma', 'objeto', 'consumible', 'objeto_mision'];
const PJ_ESTADOS = ['activo', 'pausa', 'retirado'];
const PJ_RE_TEXTO = '/^[\p{L}\p{M}\p{N} .,\'’ºª()\-:;!¡¿?"«»]+$/u';

/** Quita espacios sobrantes y caracteres de control. */
function pj_limpiar(string $texto): string
{
    $texto = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $texto) ?? '';
    return trim(preg_replace('/\s+/u', ' ', $texto) ?? '');
}

/** Valida un texto corto. Devuelve el error o null. */
function pj_error_texto(string $valor, string $etiqueta, bool $obligatorio, int $max, int $min = 0): ?string
{
    if ($valor === '') {
        return $obligatorio ? "$etiqueta es obligatorio" : null;
    }
    if (mb_strlen($valor) < $min) return "$etiqueta debe tener al menos $min caracteres";
    if (mb_strlen($valor) > $max) return "$etiqueta no puede superar los $max caracteres";
    if (!preg_match(PJ_RE_TEXTO, $valor)) return "$etiqueta contiene caracteres no permitidos";
    return null;
}

/**
 * Lee un entero de $datos[$campo]. Admite "+3". Añade el error a $errores
 * y devuelve null si no es válido; si no viene y no es obligatorio, devuelve $defecto.
 */
function pj_entero(array $datos, string $campo, string $etiqueta, int $min, int $max, array &$errores, bool $obligatorio = true, ?int $defecto = null): ?int
{
    $valor = $datos[$campo] ?? null;
    if ($valor === null || $valor === '') {
        if ($obligatorio) $errores[] = "$etiqueta es obligatorio";
        return $defecto;
    }
    if (is_int($valor)) {
        $n = $valor;
    } elseif (is_string($valor) && preg_match('/^\s*[+-]?\d{1,9}\s*$/', $valor)) {
        $n = (int) $valor;
    } else {
        $errores[] = "$etiqueta debe ser un número entero";
        return null;
    }
    if ($n < $min || $n > $max) {
        $errores[] = "$etiqueta debe estar entre $min y $max";
        return null;
    }
    return $n;
}

/** Devuelve $datos[$campo] si es una lista; si no, añade error. */
function pj_lista(array $datos, string $campo, string $etiqueta, int $maximo, array &$errores): array
{
    $lista = $datos[$campo] ?? [];
    if (is_string($lista) && $lista !== '') {
        $lista = json_decode($lista, true); // formularios: se puede mandar como JSON en texto
    }
    if (!is_array($lista) || ($lista && array_keys($lista) !== range(0, count($lista) - 1))) {
        $errores[] = "$etiqueta tiene un formato no válido";
        return [];
    }
    if (count($lista) > $maximo) {
        $errores[] = "$etiqueta: máximo $maximo elementos";
        return [];
    }
    return $lista;
}

/**
 * Valida y normaliza los datos de un personaje.
 * @return array [ array $limpio, string[] $errores ]
 */
function validar_personaje(array $datos, bool $esEdicion = false): array
{
    $L = PJ_LIMITES;
    $errores = [];
    $limpio  = [];

    // --- Identidad ---
    $limpio['nombre'] = pj_limpiar(campo_texto($datos, 'nombre'));
    if ($e = pj_error_texto($limpio['nombre'], 'El nombre', true, $L['nombre_max'], $L['nombre_min'])) $errores[] = $e;

    $clase = pj_limpiar(campo_texto($datos, 'clase_oficio'));
    if ($e = pj_error_texto($clase, 'La clase', false, $L['clase_max'])) $errores[] = $e;
    $limpio['clase_oficio'] = $clase === '' ? null : $clase;

    $limpio['nivel'] = pj_entero($datos, 'nivel', 'El nivel', $L['nivel_min'], $L['nivel_max'], $errores, false, 1);

    $campana = $datos['campana_id'] ?? null;
    if ($campana === null || $campana === '') {
        $limpio['campana_id'] = null;
    } elseif (is_scalar($campana) && ctype_digit((string) $campana) && (int) $campana > 0) {
        $limpio['campana_id'] = (int) $campana;
    } else {
        $errores[] = 'La campaña no es válida';
    }

    $trasfondo = trim(str_replace("\r\n", "\n", campo_texto($datos, 'trasfondo')));
    if (mb_strlen($trasfondo) > $L['trasfondo_max']) {
        $errores[] = "El trasfondo no puede superar los {$L['trasfondo_max']} caracteres";
    }
    $limpio['trasfondo'] = $trasfondo === '' ? null : $trasfondo;

    // --- Niveles ---
    $limpio['vida_max']        = pj_entero($datos, 'vida_max', 'La vida máxima', $L['vida_min'], $L['vida_max'], $errores, false, 10);
    $limpio['resistencia_max'] = pj_entero($datos, 'resistencia_max', 'La resistencia máxima', $L['resist_min'], $L['resist_max'], $errores, false, 10);

    if ($esEdicion) {
        $limpio['vida_actual']        = pj_entero($datos, 'vida_actual', 'La vida actual', 0, $L['vida_max'], $errores, false, $limpio['vida_max']);
        $limpio['resistencia_actual'] = pj_entero($datos, 'resistencia_actual', 'La resistencia actual', 0, $L['resist_max'], $errores, false, $limpio['resistencia_max']);
        $limpio['experiencia']        = pj_entero($datos, 'experiencia', 'La experiencia', 0, $L['exp_max'], $errores, false, 0);

        // ck_pj_vida / ck_pj_resist
        if ($limpio['vida_actual'] !== null && $limpio['vida_max'] !== null && $limpio['vida_actual'] > $limpio['vida_max']) {
            $errores[] = 'La vida actual no puede superar la vida máxima';
        }
        if ($limpio['resistencia_actual'] !== null && $limpio['resistencia_max'] !== null && $limpio['resistencia_actual'] > $limpio['resistencia_max']) {
            $errores[] = 'La resistencia actual no puede superar la máxima';
        }

        $estado = mb_strtolower(campo_texto($datos, 'estado') ?: 'activo');
        if (!in_array($estado, PJ_ESTADOS, true)) {
            $errores[] = 'El estado no es válido';
        }
        $limpio['estado'] = $estado;
    } else {
        // Al crear, el personaje empieza con los niveles al máximo
        $limpio['vida_actual']        = $limpio['vida_max'];
        $limpio['resistencia_actual'] = $limpio['resistencia_max'];
    }

    // --- Características ---
    $limpio['caracteristicas'] = [];
    $vistos = [];
    foreach (pj_lista($datos, 'caracteristicas', 'Las características', $L['max_caract'], $errores) as $i => $c) {
        $n = $i + 1;
        if (!is_array($c)) { $errores[] = "La característica $n no es válida"; continue; }
        $nombre = pj_limpiar(campo_texto($c, 'nombre'));
        if ($e = pj_error_texto($nombre, "El nombre de la característica $n", true, $L['caract_nombre_max'])) { $errores[] = $e; continue; }
        $clave = mb_strtolower($nombre);
        if (isset($vistos[$clave])) { $errores[] = "La característica «{$nombre}» está repetida"; continue; }
        $vistos[$clave] = true;
        $abrev = mb_strtoupper(pj_limpiar(campo_texto($c, 'abreviatura')));
        if ($abrev !== '' && ($e = pj_error_texto($abrev, "La abreviatura de «{$nombre}»", false, $L['caract_abrev_max']))) $errores[] = $e;
        $valor = pj_entero($c, 'valor_base', "«{$nombre}»", $L['caract_min'], $L['caract_max'], $errores);
        $limpio['caracteristicas'][] = ['nombre' => $nombre, 'abreviatura' => $abrev ?: null, 'valor_base' => $valor, 'orden' => $i];
    }

    // --- Habilidades ---
    $limpio['habilidades'] = [];
    $vistos = [];
    foreach (pj_lista($datos, 'habilidades', 'Las habilidades', $L['max_habilidades'], $errores) as $i => $h) {
        $n = $i + 1;
        if (!is_array($h)) { $errores[] = "La habilidad $n no es válida"; continue; }
        $nombre = pj_limpiar(campo_texto($h, 'nombre'));
        if ($e = pj_error_texto($nombre, "El nombre de la habilidad $n", true, $L['hab_nombre_max'], 2)) { $errores[] = $e; continue; }
        $clave = mb_strtolower($nombre);
        if (isset($vistos[$clave])) { $errores[] = "La habilidad «{$nombre}» está repetida"; continue; }
        $vistos[$clave] = true;
        $bonif = pj_entero($h, 'bonificador', "El bonificador de «{$nombre}»", $L['bonif_min'], $L['bonif_max'], $errores, false, 0);
        $limpio['habilidades'][] = ['nombre' => $nombre, 'bonificador' => $bonif];
    }

    // --- Inventario ---
    $limpio['inventario'] = [];
    foreach (pj_lista($datos, 'inventario', 'El inventario', $L['max_objetos'], $errores) as $i => $o) {
        $n = $i + 1;
        if (!is_array($o)) { $errores[] = "El objeto $n no es válido"; continue; }
        $nombre = pj_limpiar(campo_texto($o, 'nombre'));
        if ($e = pj_error_texto($nombre, "El nombre del objeto $n", true, $L['obj_nombre_max'])) { $errores[] = $e; continue; }
        $detalle = pj_limpiar(campo_texto($o, 'detalle'));
        if ($e = pj_error_texto($detalle, "El detalle de «{$nombre}»", false, $L['obj_detalle_max'])) $errores[] = $e;
        $tipo = campo_texto($o, 'tipo') ?: 'objeto';
        if (!in_array($tipo, PJ_TIPOS_OBJETO, true)) $errores[] = "El tipo de «{$nombre}» no es válido";
        $cantidad = pj_entero($o, 'cantidad', "La cantidad de «{$nombre}»", 0, $L['cantidad_max'], $errores, false, 1);
        $limpio['inventario'][] = ['nombre' => $nombre, 'detalle' => $detalle ?: null, 'tipo' => $tipo, 'cantidad' => $cantidad];
    }

    return [$limpio, array_values(array_unique($errores))];
}

/**
 * Comprueba en la BD que el usuario puede usar esa campaña (es su GM o
 * miembro activo) y que no tiene ya otro personaje en ella
 * (uq_personaje_campana). Devuelve una lista de errores.
 */
function comprobar_campana_personaje(PDO $pdo, ?int $campanaId, int $usuarioId, ?int $personajeId = null): array
{
    if ($campanaId === null) return [];

    $consulta = $pdo->prepare(
        'SELECT 1
           FROM campanas c
      LEFT JOIN miembros_campana m
             ON m.campana_id = c.id AND m.usuario_id = :u AND m.estado = \'activo\'
          WHERE c.id = :c AND (c.gm_id = :u2 OR m.usuario_id IS NOT NULL)'
    );
    $consulta->execute([':u' => $usuarioId, ':u2' => $usuarioId, ':c' => $campanaId]);
    if (!$consulta->fetchColumn()) {
        return ['No perteneces a esa campaña'];
    }

    $consulta = $pdo->prepare(
        'SELECT 1 FROM personajes
          WHERE campana_id = ? AND usuario_id = ? AND eliminado_en IS NULL AND id <> ?'
    );
    $consulta->execute([$campanaId, $usuarioId, $personajeId ?? 0]);
    if ($consulta->fetchColumn()) {
        return ['Ya tienes un personaje en esa campaña'];
    }
    return [];
}

/**
 * Valida una imagen subida con $_FILES['imagen'].
 * Comprueba el tipo real del archivo (no el que dice el navegador).
 * Devuelve el error o null si es válida o no se ha subido nada.
 */
function validar_imagen_personaje(?array $archivo): ?string
{
    if ($archivo === null || ($archivo['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) return null;
    if ($archivo['error'] !== UPLOAD_ERR_OK) return 'No se ha podido subir la imagen';
    if ($archivo['size'] <= 0 || $archivo['size'] > PJ_LIMITES['imagen_bytes']) return 'La imagen debe pesar como máximo 2 MB';

    $tipo = (new finfo(FILEINFO_MIME_TYPE))->file($archivo['tmp_name']);
    if (!in_array($tipo, ['image/jpeg', 'image/png'], true)) return 'La imagen debe ser JPG o PNG';
    if (@getimagesize($archivo['tmp_name']) === false) return 'El archivo no es una imagen válida';
    return null;
}
