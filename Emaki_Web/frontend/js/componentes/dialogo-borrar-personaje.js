/**
 * js/componentes/dialogo-borrar-personaje.js
 * ------------------------------------------------------------------
 * Ventana de confirmación para borrar un personaje (diseño «Borrar
 * personaje» de Figma: .overlay + .modal). La usan Mis personajes y la
 * ficha del personaje.
 *
 *  - Lista las campañas en las que participa el personaje.
 *  - Si participa en alguna, ofrece «Deshabilitar»: no se borra, sigue en
 *    la lista en gris y no puede jugar en ninguna campaña más.
 *  - «Borrar personaje» lo quita de la lista y de sus campañas.
 *  - Antes de enviar cada acción enseña el JSON.
 *
 *     DialogoBorrarPersonaje.abrir(personaje, {
 *       alTerminar: (accion) => { … }   // "borrado" | "deshabilitado"
 *     });
 */
(function () {
  "use strict";

  /**
   * Construye y abre la ventana.
   * @param {Object} pj   Personaje (id, nombre, activo, campana {id, titulo} | null).
   * @param {Object} [opciones]
   * @param {Function} [opciones.alTerminar] Se llama con "borrado" o "deshabilitado".
   */
  function abrir(pj, opciones = {}) {
    const anterior = document.activeElement;
    const campanas = pj.campanas || (pj.campana ? [pj.campana] : []);

    const overlay = Dom.crear("div", { clase: "overlay", attrs: { "data-dialogo-borrar": "" } });
    const modal = Dom.crear("div", { clase: "fx modal", attrs: { role: "dialog", "aria-modal": "true", "aria-labelledby": "borrar-titulo", style: "width:540px" } });

    const cabecera = Dom.crear("div", { clase: "row g14" });
    const icono = Dom.crear("span", { clase: "alert-ico", attrs: { "aria-hidden": "true", style: "width:48px; height:48px; border-radius:24px; background:var(--sakura-tinte)" } });
    icono.append(Dom.crear("img", { attrs: { src: "../img/iconos/icono-papelera-error-22.svg", width: 22, height: 22, alt: "" } }));
    cabecera.append(icono, Dom.crear("h2", { clase: "h2 grow", texto: `¿Borrar a ${pj.nombre}?`, attrs: { id: "borrar-titulo" } }));

    const explicacion = Dom.crear("p", { clase: "muted", texto: "Se borrarán su ficha, su inventario y sus notas. Saldrá de la lista y de las campañas en las que juega. Esta acción no se puede deshacer.", attrs: { style: "font-size:15px" } });

    // Campañas en las que participa
    const info = Dom.crear("div", { clase: "info", attrs: { style: "background:var(--washi); color:var(--sumi-suave); flex-direction:column; align-items:flex-start; gap:6px" } });
    if (campanas.length) {
      info.append(Dom.crear("span", { clase: "sm semibold", texto: `${pj.nombre} participa en:` }));
      const lista = Dom.crear("ul", { clase: "sm", attrs: { style: "list-style:disc; padding-left:20px" } });
      campanas.forEach((c) => lista.append(Dom.crear("li", { texto: c.titulo })));
      info.append(lista, Dom.crear("span", { clase: "sm", texto: "Si solo quieres que deje de jugar, deshabilítalo: se queda en tu lista, en gris, con toda su ficha." }));
    } else {
      info.append(Dom.crear("span", { clase: "sm", texto: `${pj.nombre} no participa en ninguna campaña.` }));
    }

    const form = Dom.crear("form", { clase: "col g16", attrs: { novalidate: true } });
    const pdf = Dom.crear("label", { clase: "check" });
    const casilla = Dom.crear("input", { attrs: { type: "checkbox", name: "descargar_pdf" } });
    pdf.append(casilla, document.createTextNode(" Descargar antes su ficha en PDF"));

    const acciones = Dom.crear("div", { clase: "row end g12 wrap" });
    const cancelar = Dom.crear("button", { clase: "btn btn-secondary btn-r10", texto: "Cancelar", attrs: { type: "button" } });
    const deshabilitar = Dom.crear("button", { clase: "btn btn-secondary btn-r10", texto: "Deshabilitar", attrs: { type: "button" } });
    const borrar = Dom.crear("button", { clase: "btn btn-danger btn-r10", attrs: { type: "submit" } });
    borrar.append(Dom.crear("img", { attrs: { src: "../img/iconos/icono-papelera-blanco-18.svg", width: 18, height: 18, alt: "" } }), document.createTextNode("Borrar personaje"));
    acciones.append(cancelar);
    if (campanas.length && pj.activo) acciones.append(deshabilitar);
    acciones.append(borrar);
    form.append(pdf, acciones);

    modal.append(cabecera, explicacion, info, form);
    overlay.append(modal);
    document.body.append(overlay);
    cancelar.focus();

    const cerrar = () => {
      overlay.remove();
      document.removeEventListener("keydown", alPulsarTecla);
      anterior?.focus();
    };
    const alPulsarTecla = (e) => {
      if (e.key === "Escape") cerrar();
      // El foco no sale de la ventana
      if (e.key === "Tab") {
        const enfocables = Dom.$$("button, input", modal);
        const primero = enfocables[0];
        const ultimo = enfocables[enfocables.length - 1];
        if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
      }
    };
    document.addEventListener("keydown", alPulsarTecla);
    cancelar.addEventListener("click", cerrar);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) cerrar(); });

    deshabilitar.addEventListener("click", async () => {
      const datos = { accion: "deshabilitar", personaje_id: pj.id };
      Dom.mostrarJSON(datos);
      try {
        await Api.post("personajes.php", datos);
        cerrar();
        Notificacion.ok(`${pj.nombre} queda deshabilitado`);
        opciones.alTerminar?.("deshabilitado");
      } catch (e) {
        Notificacion.error(e.completo || e.message);
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (casilla.checked) window.open("imprimir-ficha.html?id=" + pj.id, "_blank");
      const datos = { accion: "borrar", personaje_id: pj.id, campanas: campanas.map((c) => c.id) };
      Dom.mostrarJSON(datos);
      borrar.disabled = true;
      try {
        await Api.borrar("personajes.php", { id: pj.id });
        cerrar();
        Notificacion.ok(`${pj.nombre} se ha borrado`);
        opciones.alTerminar?.("borrado");
      } catch (error) {
        borrar.disabled = false;
        Notificacion.error(error.completo || error.message);
      }
    });
  }

  window.DialogoBorrarPersonaje = { abrir };
})();
