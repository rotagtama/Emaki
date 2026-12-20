/**
 * js/nucleo/sesion.js
 * ------------------------------------------------------------------
 * Guardia de las páginas privadas. Se carga en todas las páginas de la
 * aplicación (no en la portada ni en las de acceso) y, al abrirse:
 *
 *  1. Pregunta al servidor si hay sesión (GET backend/api/login.php).
 *  2. Si no la hay, manda al login con ?volver= para regresar después.
 *  3. Si la hay, rellena los huecos [data-usuario="nombre"] y
 *     [data-usuario="iniciales"] y prepara los enlaces de «Cerrar sesión»
 *     ([data-cerrar-sesion]).
 *
 * Las páginas que necesitan al usuario esperan a la promesa:
 *     const usuario = await Sesion.lista;   // { id, nombre_visible, correo, … }
 *
 * Si la página se abre sin servidor (doble clic en el HTML), no se bloquea:
 * se avisa en la consola y Sesion.lista se resuelve con null.
 */
(function () {
  "use strict";

  /** Pregunta por la sesión y protege la página. @returns {Promise<Object|null>} */
  async function comprobar() {
    let usuario = null;
    try {
      const datos = await Api.get("login.php");
      if (!datos.autenticado) {
        const volver = location.pathname.split("/").pop() + location.search;
        location.replace("iniciar-sesion.html?volver=" + encodeURIComponent(volver));
        return new Promise(() => {}); // la página se va: nadie debe seguir pintando
      }
      usuario = datos;
      sessionStorage.setItem("nombre", datos.nombre_visible);
    } catch (e) {
      console.warn("[Emaki] Sin servidor: la página se muestra sin datos.", e.mensaje || e);
      return null;
    }

    const pintar = () => {
      document.querySelectorAll('[data-usuario="nombre"]').forEach((el) => (el.textContent = usuario.nombre_visible));
      document.querySelectorAll('[data-usuario="iniciales"]').forEach((el) => (el.textContent = Formato.iniciales(usuario.nombre_visible)));
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pintar);
    else pintar();
    return usuario;
  }

  /** Cierra la sesión en el servidor y vuelve a la portada. @param {Event} e */
  async function cerrar(e) {
    e.preventDefault();
    try {
      await Api.post("logout.php", {});
    } catch (error) {
      /* aunque falle, se sale */
    }
    sessionStorage.removeItem("nombre");
    location.href = "../index.html";
  }

  document.addEventListener("click", (e) => {
    const enlace = e.target.closest("[data-cerrar-sesion]");
    if (enlace) cerrar(e);
  });

  window.Sesion = { lista: comprobar() };
})();
