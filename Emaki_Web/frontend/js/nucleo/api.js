/**
 * js/nucleo/api.js
 * ------------------------------------------------------------------
 * Única puerta de entrada al servidor. Todas las páginas piden y envían
 * datos con estas funciones, así la URL de la API, las cabeceras y el
 * tratamiento de errores están en un solo sitio.
 *
 * El servidor siempre contesta con la misma forma:
 *     { ok, mensaje, datos, errores }
 *
 * Uso:
 *     const campanas = await Api.get("campanas.php");
 *     await Api.post("campanas.php", { accion: "abandonar", campana_id: 1 });
 *     await Api.put("personajes.php", datos);
 *     await Api.borrar("personajes.php", { id: 4 });
 *
 * Si la petición falla, se lanza un Api.Error con .mensaje, .errores y .estado
 * (código HTTP; 0 si no hay conexión). Sin sesión (401) se va al login.
 */
(function () {
  "use strict";

  /** Ruta de la API desde las páginas de frontend/html/. */
  const BASE = "../../backend/api/";

  /** Página de login, a la que se manda a quien no tiene sesión. */
  const LOGIN = "iniciar-sesion.html";

  /**
   * Error de la API con la información que necesita la interfaz.
   */
  class ErrorApi extends Error {
    /**
     * @param {string} mensaje   Texto para el usuario.
     * @param {number} estado    Código HTTP (0 = sin conexión con el servidor).
     * @param {string[]} errores Errores concretos (validación).
     */
    constructor(mensaje, estado, errores) {
      super(mensaje);
      this.name = "ErrorApi";
      this.mensaje = mensaje;
      this.estado = estado;
      this.errores = errores || [];
    }

    /** Mensaje y errores juntos, uno por línea. */
    get completo() {
      return [this.mensaje, ...this.errores].join("\n");
    }
  }

  /**
   * Hace la petición y devuelve `datos` si ok = true.
   *
   * @param {string} metodo      GET, POST, PUT o DELETE.
   * @param {string} recurso     Archivo de la API, por ejemplo "campanas.php".
   * @param {Object} [parametros] Parámetros de la URL (?id=1).
   * @param {Object} [cuerpo]     Datos que se envían como JSON.
   * @returns {Promise<any>} Los datos de la respuesta.
   * @throws {ErrorApi}
   */
  async function pedir(metodo, recurso, parametros, cuerpo) {
    const url = new URL(BASE + recurso, location.href);
    Object.entries(parametros || {}).forEach(([clave, valor]) => {
      if (valor !== undefined && valor !== null) url.searchParams.set(clave, valor);
    });

    let respuesta;
    try {
      respuesta = await fetch(url, {
        method: metodo,
        credentials: "same-origin",
        headers: cuerpo ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      });
    } catch (e) {
      throw new ErrorApi("No hay conexión con el servidor. ¿Está arrancado Apache?", 0);
    }

    let json = null;
    try {
      json = await respuesta.json();
    } catch (e) {
      throw new ErrorApi("El servidor ha respondido algo que no es JSON. Revisa que la página se abre desde http://localhost", respuesta.status);
    }

    if (respuesta.status === 401 && !location.pathname.endsWith(LOGIN)) {
      // Sin sesión: al login, recordando a dónde quería ir
      location.href = LOGIN + "?volver=" + encodeURIComponent(location.pathname.split("/").pop() + location.search);
      throw new ErrorApi(json.mensaje || "Tienes que iniciar sesión", 401);
    }
    if (!json.ok) {
      throw new ErrorApi(json.mensaje || "Algo ha fallado", respuesta.status, json.errores);
    }
    return json.datos;
  }

  window.Api = {
    /** @param {string} recurso @param {Object} [parametros] */
    get: (recurso, parametros) => pedir("GET", recurso, parametros),
    /** @param {string} recurso @param {Object} datos */
    post: (recurso, datos) => pedir("POST", recurso, null, datos),
    /** @param {string} recurso @param {Object} datos */
    put: (recurso, datos) => pedir("PUT", recurso, null, datos),
    /** @param {string} recurso @param {Object} parametros */
    borrar: (recurso, parametros) => pedir("DELETE", recurso, parametros),
    Error: ErrorApi,
    BASE,
  };
})();
