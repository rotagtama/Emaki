<?php
/**
 * backend/validadores/personajes.php
 * --------------------------------------------------------------
 * Reglas de la ficha de personaje. Las usan crear (POST) y editar (PUT)
 * en api/personajes.php. Son las mismas que comprueba el formulario en
 * el navegador: el cliente avisa antes, el servidor tiene la última palabra.
 */

require_once __DIR__ . '/../helpers/validacion.php';

/** Estados que puede elegir el jugador al editar. */
const ESTADOS_PERSONAJE = ['activo', 'en_pausa', 'retirado'];

/**
 * Valida y limpia los datos de una ficha.
 *
 * @param array $datos     Cuerpo de la petición.
 * @param bool  $esEdicion true al editar: pide estado, vida actual y experiencia;
 *                         false al crear: pide habilidades y resistencia máxima.
 * @return array [array $limpio, array $errores]. Si $errores está vacío, $limpio se puede guardar.
 */
function validar_personaje(array $datos, bool $esEdicion): array
{
    $errores = [];
    $limpio = [
        'nombre'       => texto_limpio($datos, 'nombre'),
        'clase_oficio' => texto_limpio($datos, 'clase_oficio'),
        'trasfondo'    => trim(campo_texto($datos, 'trasfondo')),
    ];

    // Nombre, clase, nivel y trasfondo
    if ($limpio['nombre'] === '') {
        $errores[] = 'El nombre es obligatorio';
    } elseif (mb_strlen($limpio['nombre']) < 2) {
        $errores[] = 'El nombre tiene que tener al menos 2 caracteres';
    } elseif (mb_strlen($limpio['nombre']) > 80) {
        $errores[] = 'El nombre no puede tener más de 80 caracteres';
    }

    if ($limpio['clase_oficio'] === '') {
        $errores[] = 'La clase u oficio es obligatoria';
    } elseif (mb_strlen($limpio['clase_oficio']) > 60) {
        $errores[] = 'La clase u oficio no puede tener más de 60 caracteres';
    }

    $nivel = $datos['nivel'] ?? '';
    if ($nivel === '' || $nivel === null) {
        $errores[] = 'El nivel es obligatorio';
    } elseif (!entero_entre($nivel, 1, 20)) {
        $errores[] = 'El nivel tiene que ser un número entre 1 y 20';
    }
    $limpio['nivel'] = a_entero($nivel);

    if ($limpio['trasfondo'] === '' && !$esEdicion) {
        $errores[] = 'El trasfondo es obligatorio';
    } elseif (mb_strlen($limpio['trasfondo']) > 2000) {
        $errores[] = 'El trasfondo no puede tener más de 2000 caracteres';
    }

    // Campaña (opcional)
    $campana = $datos['campana_id'] ?? null;
    if ($campana === null || $campana === '' || $campana === 0 || $campana === '0') {
        $limpio['campana_id'] = null;
    } elseif (($id = leer_id($datos, 'campana_id')) !== null) {
        $limpio['campana_id'] = $id;
    } else {
        $errores[] = 'La campaña elegida no es válida';
    }

    // Vida y resistencia
    if (!entero_entre($datos['vida_max'] ?? '', 1, 999)) {
        $errores[] = 'La vida máxima tiene que estar entre 1 y 999';
    }
    $limpio['vida_max'] = a_entero($datos['vida_max'] ?? 0);

    if ($esEdicion) {
        $estado = campo_texto($datos, 'estado') ?: 'activo';
        if (!in_array($estado, ESTADOS_PERSONAJE, true)) {
            $errores[] = 'El estado tiene que ser activo, en pausa o retirado';
        }
        $limpio['estado'] = $estado;

        if (!entero_entre($datos['vida_actual'] ?? '', 0, 999)) {
            $errores[] = 'La vida actual tiene que estar entre 0 y 999';
        } elseif (a_entero($datos['vida_actual']) > $limpio['vida_max']) {
            $errores[] = 'La vida actual no puede ser mayor que la máxima';
        }
        $limpio['vida_actual'] = a_entero($datos['vida_actual'] ?? 0);

        if (!entero_entre($datos['experiencia'] ?? '', 0, 999999)) {
            $errores[] = 'La experiencia tiene que ser un número entre 0 y 999999';
        }
        $limpio['experiencia'] = a_entero($datos['experiencia'] ?? 0);
    } else {
        if (!entero_entre($datos['resistencia_max'] ?? '', 0, 999)) {
            $errores[] = 'La resistencia máxima tiene que estar entre 0 y 999';
        }
        $limpio['resistencia_max'] = a_entero($datos['resistencia_max'] ?? 0);
    }

    // Características: [{nombre, valor_base}]
    if (isset($datos['caracteristicas'])) {
        $limpio['caracteristicas'] = [];
        $lista = is_array($datos['caracteristicas']) ? $datos['caracteristicas'] : [];
        if (count($lista) > 12) {
            $errores[] = 'No puede haber más de 12 características';
        }
        foreach ($lista as $c) {
            $nombreC = is_array($c) ? texto_limpio($c, 'nombre') : '';
            if ($nombreC === '' || mb_strlen($nombreC) > 30) {
                $errores[] = 'Hay una característica sin nombre o con un nombre demasiado largo';
            } elseif (!entero_entre($c['valor_base'] ?? '', 1, 30)) {
                $errores[] = "$nombreC tiene que estar entre 1 y 30";
            } else {
                $abrev = texto_limpio($c, 'abreviatura');
                $limpio['caracteristicas'][] = [
                    'nombre' => $nombreC,
                    'abreviatura' => $abrev !== '' ? mb_substr($abrev, 0, 5) : null,
                    'valor_base' => a_entero($c['valor_base']),
                ];
            }
        }
    }

    // Habilidades: [{nombre, bonificador}]
    if (isset($datos['habilidades'])) {
        $limpio['habilidades'] = [];
        $lista = is_array($datos['habilidades']) ? $datos['habilidades'] : [];
        if (count($lista) > 30) {
            $errores[] = 'No puede haber más de 30 habilidades';
        }
        foreach ($lista as $h) {
            $nombreH = is_array($h) ? texto_limpio($h, 'nombre') : '';
            $bono = is_array($h) ? ($h['bonificador'] ?? 0) : 0;
            if ($nombreH === '' || mb_strlen($nombreH) > 60) {
                $errores[] = 'Hay una habilidad sin nombre o con un nombre demasiado largo';
            } elseif (!entero_entre($bono === '' ? '0' : $bono, -20, 20)) {
                $errores[] = "El bonificador de $nombreH tiene que estar entre -20 y +20";
            } else {
                $limpio['habilidades'][] = ['nombre' => $nombreH, 'bonificador' => a_entero($bono === '' ? 0 : $bono)];
            }
        }
    }

    // Inventario: [{nombre, cantidad, detalle?, tipo?}]
    if (isset($datos['inventario'])) {
        $limpio['inventario'] = [];
        $lista = is_array($datos['inventario']) ? $datos['inventario'] : [];
        if (count($lista) > 50) {
            $errores[] = 'No puede haber más de 50 objetos en el inventario';
        }
        foreach ($lista as $o) {
            $nombreO = is_array($o) ? texto_limpio($o, 'nombre') : '';
            if ($nombreO === '' || mb_strlen($nombreO) > 80) {
                $errores[] = 'Hay un objeto sin nombre o con un nombre demasiado largo';
            } elseif (!entero_entre($o['cantidad'] ?? '', 1, 999)) {
                $errores[] = "La cantidad de $nombreO tiene que estar entre 1 y 999";
            } else {
                $tipo = campo_texto($o, 'tipo');
                $limpio['inventario'][] = [
                    'nombre'   => $nombreO,
                    'detalle'  => mb_substr(texto_limpio($o, 'detalle'), 0, 120) ?: null,
                    'tipo'     => in_array($tipo, ['arma', 'objeto', 'consumible', 'objeto_mision'], true) ? $tipo : 'objeto',
                    'cantidad' => a_entero($o['cantidad']),
                ];
            }
        }
    }

    return [$limpio, array_values(array_unique($errores))];
}
