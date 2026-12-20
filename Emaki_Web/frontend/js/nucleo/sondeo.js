/**
 * js/nucleo/sondeo.js
 * ------------------------------------------------------------------
 * Actualización del contenido sin recargar la página.
 *
 * Las páginas con datos vivos (campaña, mis partidas, mis personajes…)
 * vuelven a pedir sus datos al servidor cada cierto tiempo mientras la
 * pestaña está a la vista, y también al volver a ella. Así, si el GM
 * programa una partida o alguien acepta una invitación, se ve sin pulsar F5.
 *
 *     const sondeo = Sondeo.cada(30000, cargar);   // 30 s
 *     sondeo.ahora();                              // refrescar ya (tras guardar algo)
 *     sondeo.parar();
 *
 * No se hacen peticiones con la pestaña oculta ni dos a la vez.
 */
(function () {
  "use strict";

  /**
   * Repite una función asíncrona mientras la pestaña está visible.
   *
   * @param {number} ms           Milisegundos entre actualizaciones.
   * @param {Function} actualizar Función (puede ser async) que pide y pinta los datos.
   * @returns {{ahora: Function, parar: Function}}
   */
  function cada(ms, actualizar) {
    let temporizador = null;
    let enCurso = false;
    let parado = false;

    /** Una actualización: se salta si la pestaña está oculta o ya hay otra en marcha. */
    async function ejecutar() {
      if (parado || enCurso || document.hidden) return;
      enCurso = true;
      try {
        await actualizar({ silencioso: true });
      } catch (e) {
        console.warn("[Emaki] No se ha podido actualizar:", e.mensaje || e);
      } finally {
        enCurso = false;
      }
    }

    /** (Re)inicia el temporizador. */
    function programar() {
      clearInterval(temporizador);
      temporizador = setInterval(ejecutar, ms);
    }

    const alCambiarVisibilidad = () => {
      if (!document.hidden) {
        ejecutar();
        programar();
      }
    };
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    programar();

    return {
      /** Actualiza ya y reinicia la cuenta. */
      ahora() {
        programar();
        return ejecutar();
      },
      /** Deja de actualizar. */
      parar() {
        parado = true;
        clearInterval(temporizador);
        document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      },
    };
  }

  window.Sondeo = { cada, INTERVALO: 30000 };
})();
