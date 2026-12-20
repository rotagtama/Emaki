/**
 * js/nucleo/notificacion.js
 * ------------------------------------------------------------------
 * Mensaje flotante breve para confirmar lo que acaba de pasar
 * («Has salido de la campaña», «Cambios guardados») o avisar de un error.
 * Se anuncia a los lectores de pantalla (aria-live) y desaparece solo.
 *
 *     Notificacion.ok("Cambios guardados");
 *     Notificacion.error("No hay conexión con el servidor");
 *
 * Para mostrar un mensaje en la página siguiente (después de redirigir):
 *     Notificacion.despues("Personaje creado");  location.href = "mis-personajes.html";
 */
(function () {
  "use strict";

  const CLAVE = "emaki:notificacion";
  let zona = null;

  /** Crea (una vez) la zona donde aparecen los mensajes. @returns {HTMLElement} */
  function obtenerZona() {
    if (!zona) {
      zona = Dom.crear("div", { clase: "notificaciones", attrs: { "aria-live": "polite", "aria-atomic": "true" } });
      document.body.append(zona);
    }
    return zona;
  }

  /**
   * Muestra un mensaje.
   * @param {string} texto
   * @param {"ok"|"error"} [tipo="ok"]
   * @param {number} [ms=4000] Tiempo en pantalla.
   */
  function mostrar(texto, tipo = "ok", ms = 4000) {
    const aviso = Dom.crear("p", { clase: `notificacion notificacion--${tipo}`, texto, attrs: { role: tipo === "error" ? "alert" : "status" } });
    obtenerZona().append(aviso);
    setTimeout(() => {
      aviso.classList.add("notificacion--saliendo");
      setTimeout(() => aviso.remove(), 300);
    }, ms);
  }

  /** Guarda un mensaje para la siguiente página. @param {string} texto @param {"ok"|"error"} [tipo] */
  function despues(texto, tipo = "ok") {
    sessionStorage.setItem(CLAVE, JSON.stringify({ texto, tipo }));
  }

  // Al cargar, se enseña el mensaje que dejó la página anterior
  document.addEventListener("DOMContentLoaded", () => {
    const guardado = sessionStorage.getItem(CLAVE);
    if (!guardado) return;
    sessionStorage.removeItem(CLAVE);
    try {
      const { texto, tipo } = JSON.parse(guardado);
      mostrar(texto, tipo);
    } catch (e) {
      /* mensaje corrupto: se ignora */
    }
  });

  window.Notificacion = {
    mostrar,
    ok: (texto) => mostrar(texto, "ok"),
    error: (texto) => mostrar(texto, "error", 6000),
    despues,
  };
})();
