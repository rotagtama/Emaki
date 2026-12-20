/**
 * js/paginas/editar-personaje.js · página html/editar-personaje.html?id=N
 * ------------------------------------------------------------------
 * Formulario de edición relleno con la ficha actual del personaje.
 *
 *  - Carga la ficha (GET personajes.php?id=N) y las campañas en las que
 *    puedo llevarlo (GET campanas.php).
 *  - Validación en vivo con js/nucleo/validacion.js: las reglas están en
 *    el HTML (required, min, max, data-no-mayor-que…). Los errores salen
 *    junto al campo y desaparecen al corregirlos.
 *  - Retrato nuevo opcional (JPG/PNG, 2 MB) con vista previa; en el JSON
 *    viaja su nombre (la subida al servidor es del Sprint 2).
 *  - Al guardar: alert con el JSON, PUT personajes.php y vuelta a Mis
 *    personajes con la tarjeta resaltada.
 */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const idPersonaje = Dom.parametro("id");
  const form = document.getElementById("form-editar");
  const zonaEstado = document.getElementById("estado-editar");
  const mensajeServidor = document.getElementById("mensajeServidor");
  let ficha = null;
  let retratoNuevo = null; // vista previa del retrato elegido (no se envía)

  // ------------------------------------------------------------ estado (radios)
  const grupoEstado = document.getElementById("estado");
  /** Marca el estado elegido. @param {string} valor */
  function elegirEstado(valor) {
    Dom.$$('[role="radio"]', grupoEstado).forEach((r) => {
      const activo = r.dataset.estado === valor;
      r.setAttribute("aria-checked", String(activo));
      r.tabIndex = activo ? 0 : -1;
      r.classList.toggle("tag-granate", activo);
      r.classList.toggle("tag-outline", !activo);
    });
  }
  grupoEstado.addEventListener("click", (e) => {
    const r = e.target.closest('[role="radio"]');
    if (r) elegirEstado(r.dataset.estado);
  });
  // Flechas del teclado, como en un grupo de radios
  grupoEstado.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const radios = Dom.$$('[role="radio"]', grupoEstado);
    const i = radios.findIndex((r) => r.getAttribute("aria-checked") === "true");
    const siguiente = radios[(i + (e.key === "ArrowRight" ? 1 : radios.length - 1)) % radios.length];
    elegirEstado(siguiente.dataset.estado);
    siguiente.focus();
  });
  const estadoElegido = () => Dom.$('[aria-checked="true"]', grupoEstado).dataset.estado;

  // ------------------------------------------------------------ atributos
  /** Pinta los atributos con botones −/＋ (1 a 30). */
  function pintarAtributos() {
    Dom.$("#atributos").replaceChildren(...ficha.caracteristicas.map((c) => {
      const caja = Dom.plantilla("tpl-atributo");
      Dom.rellenar(caja, { abreviatura: c.abreviatura, valor: String(c.valor_base) });
      caja.dataset.nombre = c.nombre;
      caja.title = c.nombre;
      Dom.$$(".step-btn", caja).forEach((b) => b.setAttribute("aria-label", `${b.dataset.d < 0 ? "Bajar" : "Subir"} ${c.nombre}`));
      return caja;
    }));
  }
  Dom.$("#atributos").addEventListener("click", (e) => {
    const b = e.target.closest(".step-btn");
    if (!b) return;
    const salida = b.closest(".attr").querySelector(".v");
    salida.textContent = Math.max(1, Math.min(30, Number(salida.textContent) + Number(b.dataset.d)));
  });

  // ------------------------------------------------------------ inventario
  /**
   * Añade una fila de objeto.
   * @param {{nombre: string, detalle?: string, tipo?: string, cantidad: number}} o
   */
  function filaObjeto(o) {
    const fila = Dom.plantilla("tpl-objeto");
    Dom.rellenar(fila, { nombre: o.nombre, detalle: o.detalle || null });
    const cantidad = Dom.$("input", fila);
    cantidad.value = o.cantidad;
    cantidad.name = "cantidad_" + Math.random().toString(36).slice(2, 8);
    cantidad.setAttribute("aria-label", "Cantidad de " + o.nombre);
    fila.dataset.objeto = JSON.stringify({ nombre: o.nombre, detalle: o.detalle || null, tipo: o.tipo || "objeto" });
    Dom.$(".link-danger", fila).addEventListener("click", () => {
      fila.remove();
      pintarInventarioVacio();
    });
    Validacion.enVivo(cantidad);
    Dom.$("#objetos").append(fila);
    pintarInventarioVacio();
  }
  /** Mensaje si no queda ningún objeto. */
  function pintarInventarioVacio() {
    const contenedor = Dom.$("#objetos");
    Dom.$("[data-sin-objetos]", contenedor)?.remove();
    if (!Dom.$("[data-objeto]", contenedor)) {
      contenedor.append(Dom.crear("p", { clase: "sm muted", texto: "El inventario está vacío.", attrs: { "data-sin-objetos": "", style: "padding:8px 0" } }));
    }
  }
  Dom.$("#anadir-objeto").addEventListener("click", () => {
    const nombre = (prompt("Nombre del objeto") || "").replace(/\s+/g, " ").trim();
    if (!nombre) return;
    if (nombre.length > 80) return alert("El nombre del objeto no puede pasar de 80 caracteres");
    filaObjeto({ nombre, cantidad: 1 });
  });

  // ------------------------------------------------------------ retrato
  const retratoInput = document.getElementById("retrato-input");
  retratoInput.addEventListener("change", () => {
    retratoNuevo = null;
    const archivo = retratoInput.files[0];
    if (!archivo || !Validacion.validarCampo(retratoInput)) return;
    const lector = new FileReader();
    lector.onload = () => {
      retratoNuevo = lector.result;
      pintarRetrato(retratoNuevo);
    };
    lector.readAsDataURL(archivo);
  });
  /** @param {string|null} src */
  function pintarRetrato(src) {
    const retrato = Dom.$("#retrato");
    retrato.classList.toggle("con-imagen", Boolean(src));
    retrato.replaceChildren();
    if (src) retrato.append(Dom.crear("img", { attrs: { src, alt: "" } }));
    else retrato.textContent = "Retrato del personaje";
  }

  // ------------------------------------------------------------ carga
  /** Rellena el desplegable de campañas: la actual y las que no tienen personaje mío. */
  async function cargarCampanas() {
    const select = Dom.$("#campana");
    select.replaceChildren(Dom.crear("option", { texto: "Sin campaña", attrs: { value: "" } }));
    let campanas = [];
    try {
      campanas = (await Api.get("campanas.php")).elementos;
    } catch (e) {
      /* sin campañas se puede editar igual */
    }
    campanas
      .filter((c) => !c.mi_personaje || c.mi_personaje.id === ficha.id || (ficha.campana && c.id === ficha.campana.id))
      .forEach((c) => select.append(Dom.crear("option", { texto: c.titulo, attrs: { value: c.id } })));
    if (ficha.campana && !Dom.$(`option[value="${ficha.campana.id}"]`, select)) {
      select.append(Dom.crear("option", { texto: ficha.campana.titulo, attrs: { value: ficha.campana.id } }));
    }
    select.value = ficha.campana ? String(ficha.campana.id) : "";
  }

  /** Copia la ficha en el formulario. */
  function rellenar() {
    const p = ficha;
    Dom.rellenar(document.querySelector(".page-head"), { lead: [p.nombre, p.campana ? p.campana.titulo : "Sin campaña"].join(" · ") });
    Dom.$("[data-volver]").href = "ficha-personaje.html?id=" + p.id;
    Dom.$("[data-volver]").textContent = "← Ficha de " + p.nombre;
    Dom.$("#descartar").href = "ficha-personaje.html?id=" + p.id;
    Dom.$("#nombre").value = p.nombre;
    Dom.$("#clase").value = p.clase_oficio || "";
    Dom.$("#nivel").value = p.nivel;
    Dom.$("#vida").value = p.vida_actual;
    Dom.$("#vidaMax").value = p.vida_max;
    Dom.$("#xp").value = p.experiencia;
    Dom.$("#trasfondo").value = p.trasfondo || "";
    elegirEstado(p.estado);
    pintarRetrato(Dom.urlSubida(p.imagen_url));
    pintarAtributos();
    Dom.$("#objetos").replaceChildren();
    p.inventario.forEach(filaObjeto);
    pintarInventarioVacio();
  }

  /** Lo que se envía con PUT. @returns {Object} */
  function leerFormulario() {
    return {
      personaje_id: ficha.id,
      nombre: Dom.$("#nombre").value.replace(/\s+/g, " ").trim(),
      clase_oficio: Dom.$("#clase").value.replace(/\s+/g, " ").trim(),
      nivel: Number(Dom.$("#nivel").value),
      campana_id: Number(Dom.$("#campana").value) || null,
      estado: estadoElegido(),
      vida_actual: Number(Dom.$("#vida").value),
      vida_max: Number(Dom.$("#vidaMax").value),
      experiencia: Number(Dom.$("#xp").value),
      caracteristicas: Dom.$$("#atributos .attr").map((caja, i) => ({
        nombre: caja.dataset.nombre,
        abreviatura: ficha.caracteristicas[i]?.abreviatura || null,
        valor_base: Number(Dom.$(".v", caja).textContent),
      })),
      inventario: Dom.$$("#objetos [data-objeto]").map((fila) => ({
        ...JSON.parse(fila.dataset.objeto),
        cantidad: Number(Dom.$("input", fila).value),
      })),
      trasfondo: Dom.$("#trasfondo").value.trim(),
      imagen: retratoInput.files[0] ? retratoInput.files[0].name : null, // se sube en el Sprint 2
    };
  }

  /** Envía los cambios. @param {Object} datos */
  async function guardar(datos) {
    mensajeServidor.textContent = "";
    const boton = Dom.$('button[type="submit"]', form);
    boton.disabled = true;
    try {
      await Api.put("personajes.php", datos);
      Notificacion.despues("Cambios guardados");
      location.href = "mis-personajes.html?nuevo=" + ficha.id;
    } catch (e) {
      mensajeServidor.textContent = e.completo || e.message;
      boton.disabled = false;
    }
  }

  /** Carga la ficha y las campañas, rellena el formulario y activa la validación. */
  async function cargar() {
    Estados.cargando(zonaEstado, "Cargando la ficha…");
    try {
      ficha = await Api.get("personajes.php", { id: idPersonaje });
      await cargarCampanas();
      rellenar();
      zonaEstado.replaceChildren();
      form.hidden = false;
      Validacion.formulario(form, {
        datos: leerFormulario,
        alEnviar: guardar,
      });
      if (location.hash === "#inventario") Dom.$("#inventario").scrollIntoView();
    } catch (e) {
      if (e.estado === 404) {
        Estados.vacio(zonaEstado, "mis-personajes", { titulo: "Este personaje no existe", texto: e.mensaje, acciones: [{ texto: "Volver a Mis personajes", href: "mis-personajes.html" }] });
      } else {
        Estados.error(zonaEstado, e, cargar);
      }
    }
  }

  if (!idPersonaje) {
    Estados.vacio(zonaEstado, "mis-personajes", { titulo: "Elige un personaje para editar", texto: "Abre la ficha desde Mis personajes y pulsa «Editar».", acciones: [{ texto: "Ir a Mis personajes", href: "mis-personajes.html" }] });
    return;
  }
  Sesion.lista.then((usuario) => usuario && cargar());
});
