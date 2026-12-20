/**
 * js/paginas/mis-partidas.js · página html/mis-partidas.html
 * ------------------------------------------------------------------
 * Listado de las campañas en las que juego y de las propuestas de GM
 * pendientes (invitaciones).
 *
 *  - Pinta las tarjetas con GET campanas.php y GET invitaciones.php.
 *  - Aceptar / Rechazar una invitación: enseña el JSON, lo envía y la
 *    tarjeta pasa a la lista (aceptar) o desaparece (rechazar).
 *  - Unirse con el código de la mesa (validado en vivo).
 *  - Filtros por estado y «Ocultar terminadas».
 *  - Se actualiza sola cada 30 s mientras la pestaña está visible.
 */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const lista = document.getElementById("lista-campanas");
  const filtros = document.getElementById("filtros");
  const ocultar = document.getElementById("ocultar-terminadas");
  const avisoTerminadas = document.getElementById("aviso-terminadas");

  /** Estado de la página: lo último que mandó el servidor y el filtro elegido. */
  const estado = { campanas: [], invitaciones: [], filtro: "activa", cargada: false };

  /** Agrupa los estados de campaña en los tres filtros del diseño. */
  const grupo = (c) => (["terminada", "archivada"].includes(c.estado) ? "terminada" : c.estado === "en_pausa" ? "en_pausa" : "activa");

  /**
   * Tarjeta de una campaña.
   * @param {Object} c Campaña de GET campanas.php.
   * @returns {HTMLElement}
   */
  function tarjetaCampana(c) {
    const tarjeta = Dom.plantilla("tpl-campana");
    const etiqueta = Formato.ESTADO_CAMPANA[c.estado] || Formato.ESTADO_CAMPANA.activa;
    Dom.rellenar(tarjeta, {
      titulo: c.titulo,
      estado: etiqueta.texto,
      meta: `GM: ${c.gm}${c.sistema ? " · " + c.sistema : ""}`,
      proxima: c.proxima_partida ? "Próxima: " + Formato.fechaCorta(c.proxima_partida.inicio) : "Sin fecha",
      personaje: c.mi_personaje ? "Juegas con " + c.mi_personaje.nombre : "Aún no has elegido personaje",
    });
    Dom.$("[data-campo=estado]", tarjeta).classList.add(etiqueta.clase);
    Dom.$(".cover", tarjeta).style.background = c.color + "26"; // color de la campaña, muy suave
    Dom.$("[data-enlace]", tarjeta).href = "campana.html?id=" + c.id;
    tarjeta.dataset.id = c.id;
    return tarjeta;
  }

  /**
   * Tarjeta de una invitación pendiente con sus botones.
   * @param {Object} inv Invitación de GET invitaciones.php.
   * @returns {HTMLElement}
   */
  function tarjetaInvitacion(inv) {
    const tarjeta = Dom.plantilla("tpl-invitacion");
    Dom.rellenar(tarjeta, {
      titulo: inv.campana.titulo,
      meta: `GM: ${inv.campana.gm}${inv.campana.sistema ? " · " + inv.campana.sistema : ""}`,
      mensaje: inv.mensaje ? `«${inv.mensaje}»` : null,
    });
    tarjeta.dataset.invitacion = inv.id;
    Dom.$$("[data-responder]", tarjeta).forEach((boton) =>
      boton.addEventListener("click", () => responder(inv, boton.dataset.responder, tarjeta))
    );
    return tarjeta;
  }

  /** Pinta la lista con el filtro actual (o el estado vacío que toque). */
  function pintar() {
    const cuentas = { activa: 0, en_pausa: 0, terminada: 0 };
    estado.campanas.forEach((c) => cuentas[grupo(c)]++);
    Object.entries(cuentas).forEach(([k, n]) => (Dom.$(`[data-cuenta="${k}"]`).textContent = n));

    // Las terminadas salen con su filtro o, en los demás, si se apaga «Ocultar terminadas»
    const visibles = estado.campanas.filter((c) =>
      grupo(c) === estado.filtro || (!ocultar.checked && grupo(c) === "terminada")
    );

    avisoTerminadas.hidden = !(ocultar.checked && cuentas.terminada > 0 && estado.filtro !== "terminada");
    Dom.$("#num-terminadas").textContent = cuentas.terminada;

    const tarjetas = [
      ...(estado.filtro === "activa" ? estado.invitaciones.map(tarjetaInvitacion) : []),
      ...visibles.map(tarjetaCampana),
    ];
    Estados.listo(lista);
    if (tarjetas.length) {
      lista.replaceChildren(...tarjetas);
    } else if (!estado.campanas.length && !estado.invitaciones.length) {
      Estados.vacio(lista, "mis-partidas");
    } else {
      Estados.vacio(lista, "mis-partidas-filtro");
    }
  }

  /**
   * Pide campañas e invitaciones al servidor y repinta.
   * @param {{silencioso?: boolean}} [opciones] En las actualizaciones automáticas no se enseña «Cargando…».
   */
  async function cargar(opciones = {}) {
    if (!estado.cargada && !opciones.silencioso) Estados.cargando(lista, "Cargando tus campañas…");
    try {
      const [campanas, invitaciones] = await Promise.all([Api.get("campanas.php"), Api.get("invitaciones.php")]);
      estado.campanas = campanas.elementos;
      estado.invitaciones = invitaciones.elementos;
      estado.cargada = true;
      pintar();
    } catch (e) {
      if (!opciones.silencioso) Estados.error(lista, e, () => cargar());
      else throw e;
    }
  }

  /**
   * Acepta o rechaza una invitación.
   * @param {Object} inv
   * @param {"aceptar"|"rechazar"} respuesta
   * @param {HTMLElement} tarjeta
   */
  async function responder(inv, respuesta, tarjeta) {
    if (respuesta === "rechazar" && !confirm(`¿Rechazar la invitación a «${inv.campana.titulo}»?`)) return;
    const datos = { invitacion_id: inv.id, respuesta };
    Dom.mostrarJSON(datos);
    Dom.$$("button", tarjeta).forEach((b) => (b.disabled = true));
    try {
      const resultado = await Api.post("invitaciones.php", datos);
      Notificacion.ok(respuesta === "aceptar" ? `Te has unido a «${inv.campana.titulo}»` : "Invitación rechazada");
      estado.invitaciones = estado.invitaciones.filter((i) => i.id !== inv.id);
      if (resultado.aceptada) {
        await cargar({ silencioso: true }); // la campaña entra en la lista
        Dom.$(`[data-id="${resultado.campana_id}"]`, lista)?.classList.add("is-nuevo");
      } else {
        pintar();
      }
    } catch (e) {
      Notificacion.error(e.completo || e.message);
      Dom.$$("button", tarjeta).forEach((b) => (b.disabled = false));
    }
  }

  // Filtros
  filtros.addEventListener("click", (e) => {
    const boton = e.target.closest("[data-filtro]");
    if (!boton) return;
    Dom.marcarFiltro(boton);
    estado.filtro = boton.dataset.filtro;
    pintar();
  });
  ocultar.addEventListener("change", pintar);
  Dom.$("#mostrar-terminadas").addEventListener("click", () => {
    ocultar.checked = false;
    pintar();
  });

  // Unirse con un código (la validación en vivo la pone Validacion)
  const formCodigo = document.getElementById("form-codigo");
  Validacion.formulario(formCodigo, {
    datos: () => ({ accion: "unirse", codigo_mesa: Dom.$("#codigo").value.trim().toUpperCase() }),
    alEnviar: async (datos) => {
      // Validacion ya ha enseñado el JSON antes de llegar aquí
      try {
        const r = await Api.post("campanas.php", datos);
        Notificacion.despues(`Te has unido a «${r.titulo}»`);
        location.href = "campana.html?id=" + r.campana_id;
      } catch (e) {
        Notificacion.error(e.completo || e.message);
      }
    },
  });
  if (location.hash === "#codigo") Dom.$("#codigo").focus();

  Sesion.lista.then((usuario) => {
    if (!usuario) return;
    cargar();
    Sondeo.cada(Sondeo.INTERVALO, cargar);
  });
});
