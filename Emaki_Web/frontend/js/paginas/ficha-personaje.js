/**
 * js/paginas/ficha-personaje.js · página html/ficha-personaje.html?id=N
 * ------------------------------------------------------------------
 * Ficha completa de uno de mis personajes (GET personajes.php?id=N):
 * retrato, vida, experiencia, características, inventario, trasfondo y
 * notas privadas (se guardan con POST personajes.php, accion "notas").
 *
 * Si juega en una campaña, la cabecera es la de la campaña (con sus
 * pestañas) y «Modo partida» abre la próxima partida.
 * Botones: Editar ficha, Borrar personaje (confirmación con sus campañas
 * y opción de deshabilitar) y Volver a habilitar si está deshabilitado.
 */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const idPersonaje = Dom.parametro("id");
  const vista = document.getElementById("ficha");
  const zonaEstado = document.getElementById("estado-ficha");
  let ficha = null;
  let campana = null;

  /** Pinta la ficha y, si la hay, la cabecera de su campaña. */
  function pintar() {
    const p = ficha;
    const etiqueta = Formato.ESTADO_PERSONAJE[p.activo ? p.estado : "deshabilitado"];
    document.title = `${p.nombre} · Ficha · Emaki`;

    // Cabecera: la campaña si juega en una; si no, el propio personaje
    const cabecera = document.querySelector(".page-head");
    const volver = Dom.$("[data-volver]");
    if (campana) {
      Dom.$$('[data-campo="titulo"]').forEach((el) => (el.textContent = campana.titulo));
      Dom.rellenar(cabecera, { lead: [`GM: ${campana.gm.nombre}`, campana.sistema, `${campana.jugadores} jugadores`].filter(Boolean).join(" · ") });
      volver.textContent = "← " + campana.titulo;
      volver.href = "campana.html?id=" + campana.id;
      const pestanas = Dom.$("#pestanas");
      pestanas.hidden = false;
      Dom.$$("[data-pestana]", pestanas).forEach((tab) => {
        const pagina = tab.getAttribute("href").split("?")[0];
        tab.href = tab.dataset.pestana === "campana" ? `${pagina}?id=${campana.id}` : `${pagina}?campana=${campana.id}`;
      });
    } else {
      Dom.$$('[data-campo="titulo"]').forEach((el) => (el.textContent = p.nombre));
      Dom.rellenar(cabecera, { lead: p.campana ? p.campana.titulo : "Sin campaña" });
    }

    Dom.rellenar(vista, {
      nombre: p.nombre,
      estado: etiqueta.texto,
      clase: `${p.clase_oficio || "Sin clase"} · Nivel ${p.nivel}`,
      vida: `${p.vida_actual} / ${p.vida_max}`,
      xp: p.experiencia_siguiente ? `${p.experiencia} / ${p.experiencia_siguiente}` : String(p.experiencia),
      trasfondo: p.trasfondo || "Aún no has escrito su historia.",
    });
    const tag = Dom.$('[data-campo="estado"]', vista);
    tag.className = "tag " + etiqueta.clase;

    const retrato = Dom.$("#retrato");
    retrato.classList.toggle("con-imagen", Boolean(p.imagen_url));
    retrato.replaceChildren();
    if (p.imagen_url) retrato.append(Dom.crear("img", { attrs: { src: Dom.urlSubida(p.imagen_url), alt: "" } }));
    else retrato.textContent = "Sin retrato";

    barra(Dom.$("#barra-vida"), p.vida_actual, p.vida_max);
    barra(Dom.$("#barra-xp"), p.experiencia, p.experiencia_siguiente || p.experiencia || 1);

    // Características
    const caract = Dom.$("#caracteristicas");
    if (p.caracteristicas.length) {
      caract.replaceChildren(...p.caracteristicas.map((c) => {
        const caja = Dom.rellenar(Dom.plantilla("tpl-caracteristica"), { valor: String(c.valor_base), abreviatura: c.abreviatura });
        caja.title = c.nombre;
        return caja;
      }));
    } else {
      caract.replaceChildren(Dom.crear("p", { clase: "sm muted", texto: "Sin características. Añádelas al editar la ficha." }));
    }

    // Inventario
    const inv = Dom.$("#inventario");
    const TIPO = { arma: "Arma", consumible: "Consumible", objeto_mision: "Objeto de misión", objeto: "" };
    if (p.inventario.length) {
      inv.replaceChildren(...p.inventario.map((o) => {
        const fila = Dom.rellenar(Dom.plantilla("tpl-objeto"), {
          nombre: o.nombre,
          detalle: [TIPO[o.tipo], o.detalle].filter(Boolean).join(" · ") || null,
          cantidad: "×" + o.cantidad,
        });
        if (o.tipo === "objeto_mision") Dom.$(".tag", fila).className = "tag tag-sakura";
        return fila;
      }));
    } else {
      inv.replaceChildren(Dom.crear("p", { clase: "sm muted", texto: "El inventario está vacío.", attrs: { style: "padding:12px 0" } }));
    }

    // Botones
    Dom.$("#editar").href = "editar-personaje.html?id=" + p.id;
    Dom.$("#anadir-objeto").href = "editar-personaje.html?id=" + p.id + "#inventario";
    Dom.$("#imprimir").href = "imprimir-ficha.html?id=" + p.id;
    Dom.$("#habilitar").hidden = p.activo;
    if (campana) Dom.$("#enlace-notas").href = "notas-campana.html?campana=" + campana.id;

    const modo = Dom.$("#modo-partida");
    const proxima = campana && campana.proxima_partida;
    if (p.activo && proxima) {
      modo.href = "modo-partida.html?partida=" + proxima.id;
      modo.removeAttribute("aria-disabled");
      Dom.rellenar(vista, { "aviso-modo": `Próxima: Partida ${proxima.numero} · ${Formato.fechaCorta(proxima.inicio)}. El modo partida bloquea las características y deja editar vida, resistencia y modificadores.` });
    } else {
      modo.removeAttribute("href");
      modo.setAttribute("aria-disabled", "true");
      Dom.rellenar(vista, {
        "aviso-modo": !p.activo ? "Personaje deshabilitado: no puede jugar."
          : !p.campana ? "Para jugar, asigna este personaje a una campaña."
            : "No hay ninguna partida programada en su campaña.",
      });
    }

    const notas = Dom.$("#texto-notas");
    if (document.activeElement !== notas) notas.value = p.notas;

    vista.classList.toggle("is-deshabilitado", !p.activo);
    zonaEstado.replaceChildren();
    vista.hidden = false;
    if (location.hash === "#notas") notas.focus();
  }

  /**
   * Ajusta una barra de progreso del diseño (.hp).
   * @param {HTMLElement} el @param {number} valor @param {number} maximo
   */
  function barra(el, valor, maximo) {
    el.setAttribute("aria-valuenow", valor);
    el.setAttribute("aria-valuemax", maximo);
    el.firstElementChild.style.width = Formato.porcentaje(valor, maximo) + "%";
  }

  /** @param {{silencioso?: boolean}} [opciones] */
  async function cargar(opciones = {}) {
    if (!ficha && !opciones.silencioso) Estados.cargando(zonaEstado, "Cargando la ficha…");
    try {
      ficha = await Api.get("personajes.php", { id: idPersonaje });
      campana = null;
      if (ficha.campana) {
        try {
          campana = await Api.get("campanas.php", { id: ficha.campana.id });
        } catch (e) {
          campana = null; // si ya no está en la campaña, se enseña la ficha sin ella
        }
      }
      pintar();
    } catch (e) {
      if (opciones.silencioso) throw e;
      vista.hidden = true;
      if (e.estado === 404) {
        Estados.vacio(zonaEstado, "mis-personajes", { titulo: "Este personaje no existe", texto: e.mensaje, acciones: [{ texto: "Volver a Mis personajes", href: "mis-personajes.html" }] });
      } else {
        Estados.error(zonaEstado, e, () => cargar());
      }
    }
  }

  // Notas privadas
  Validacion.formulario(document.getElementById("form-notas"), {
    datos: () => ({ accion: "notas", personaje_id: ficha.id, notas: Dom.$("#texto-notas").value.trim() }),
    alEnviar: async (datos) => {
      try {
        await Api.post("personajes.php", datos);
        ficha.notas = datos.notas;
        Notificacion.ok("Notas guardadas");
      } catch (e) {
        Notificacion.error(e.completo || e.message);
      }
    },
  });

  Dom.$("#borrar").addEventListener("click", () => {
    DialogoBorrarPersonaje.abrir(ficha, {
      alTerminar: (accion) => {
        if (accion === "borrado") {
          Notificacion.despues(`${ficha.nombre} se ha borrado`);
          location.href = "mis-personajes.html";
        } else {
          cargar({ silencioso: true });
        }
      },
    });
  });

  Dom.$("#habilitar").addEventListener("click", async () => {
    const datos = { accion: "habilitar", personaje_id: ficha.id };
    Dom.mostrarJSON(datos);
    try {
      await Api.post("personajes.php", datos);
      Notificacion.ok(`${ficha.nombre} vuelve a estar disponible`);
      await cargar({ silencioso: true });
    } catch (e) {
      Notificacion.error(e.completo || e.message);
    }
  });

  if (!idPersonaje) {
    Estados.vacio(zonaEstado, "mis-personajes", { titulo: "Elige un personaje", texto: "Abre una ficha desde Mis personajes.", acciones: [{ texto: "Ir a Mis personajes", href: "mis-personajes.html" }] });
    return;
  }
  Sesion.lista.then((usuario) => usuario && cargar());
});
