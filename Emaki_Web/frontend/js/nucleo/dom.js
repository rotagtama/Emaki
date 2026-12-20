/**
 * js/nucleo/dom.js
 * ------------------------------------------------------------------
 * Ayudas para pintar datos del servidor en el HTML sin repetir
 * código en cada página.
 *
 * Las listas se pintan a partir de <template>: el HTML de la tarjeta vive
 * en la página y el script solo rellena los huecos marcados con data-campo.
 *
 *     <template id="tpl-campana">
 *       <article class="card"><h2 data-campo="titulo"></h2></article>
 *     </template>
 *
 *     const tarjeta = Dom.plantilla("tpl-campana");
 *     Dom.rellenar(tarjeta, { titulo: "Bosque Hueco" });
 *     lista.append(tarjeta);
 */
(function () {
  "use strict";

  /**
   * Primer elemento que coincide con el selector.
   * @param {string} selector
   * @param {ParentNode} [raiz=document]
   * @returns {Element|null}
   */
  const $ = (selector, raiz = document) => raiz.querySelector(selector);

  /**
   * Todos los elementos que coinciden, como array.
   * @param {string} selector
   * @param {ParentNode} [raiz=document]
   * @returns {Element[]}
   */
  const $$ = (selector, raiz = document) => [...raiz.querySelectorAll(selector)];

  /**
   * Copia el primer elemento de un <template>.
   * @param {string} id Id del <template>.
   * @returns {HTMLElement} Elemento nuevo, todavía fuera del documento.
   */
  function plantilla(id) {
    const tpl = document.getElementById(id);
    if (!tpl) throw new Error(`No existe la plantilla #${id}`);
    return tpl.content.firstElementChild.cloneNode(true);
  }

  /**
   * Rellena los huecos [data-campo="clave"] con el texto de datos[clave].
   * Si el valor es null o undefined, el hueco se oculta.
   * Se usa textContent, nunca innerHTML: los textos del usuario no pueden inyectar HTML.
   *
   * @param {ParentNode} nodo  Elemento que contiene los huecos (incluido él mismo).
   * @param {Object} datos     Textos por clave.
   * @returns {ParentNode} El mismo nodo, para encadenar.
   */
  function rellenar(nodo, datos) {
    const huecos = [...nodo.querySelectorAll("[data-campo]")];
    if (nodo.matches && nodo.matches("[data-campo]")) huecos.push(nodo);
    huecos.forEach((hueco) => {
      const valor = datos[hueco.dataset.campo];
      if (valor === undefined) return;
      hueco.hidden = valor === null || valor === "";
      hueco.textContent = valor ?? "";
    });
    return nodo;
  }

  /**
   * Crea un elemento con clases, atributos y texto.
   * @param {string} etiqueta  "a", "p", "span"…
   * @param {Object} [opciones] { clase, texto, attrs: {href, …} }
   * @returns {HTMLElement}
   */
  function crear(etiqueta, opciones = {}) {
    const el = document.createElement(etiqueta);
    if (opciones.clase) el.className = opciones.clase;
    if (opciones.texto !== undefined) el.textContent = opciones.texto;
    Object.entries(opciones.attrs || {}).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== false) el.setAttribute(k, v === true ? "" : v);
    });
    return el;
  }

  /**
   * Lee un parámetro numérico de la URL (?id=3 -> 3).
   * @param {string} nombre
   * @returns {number|null}
   */
  function parametro(nombre) {
    const valor = Number(new URLSearchParams(location.search).get(nombre));
    return Number.isInteger(valor) && valor > 0 ? valor : null;
  }

  /**
   * Marca un grupo de botones-filtro (los «tag» con aria-pressed): el pulsado
   * pasa a granate y los demás a contorno, como en el diseño.
   * @param {HTMLElement} pulsado Botón elegido.
   */
  function marcarFiltro(pulsado) {
    $$("[aria-pressed]", pulsado.parentElement).forEach((b) => {
      const activo = b === pulsado;
      b.setAttribute("aria-pressed", String(activo));
      b.classList.toggle("tag-granate", activo);
      b.classList.toggle("tag-outline", !activo);
    });
  }

  /**
   * Ruta de una imagen subida (imagen_url de la BD) vista desde frontend/html/.
   * @param {string|null} ruta Por ejemplo "subidas/personajes/7-ab12.png".
   * @returns {string|null}
   */
  const urlSubida = (ruta) => (ruta ? "../../" + ruta : null);

  /**
   * Muestra el JSON que se va a enviar al servidor.
   * Las contraseñas se ocultan.
   * @param {Object} datos
   */
  function mostrarJSON(datos) {
    const visible = JSON.parse(JSON.stringify(datos, (clave, valor) => {
      if (/contra|clave|password/i.test(clave) && typeof valor === "string") return "•".repeat(valor.length);
      return valor;
    }));
    alert("JSON que se envía al servidor:\n\n" + JSON.stringify(visible, null, 2));
  }

  window.Dom = { $, $$, plantilla, rellenar, crear, parametro, marcarFiltro, urlSubida, mostrarJSON };
})();
