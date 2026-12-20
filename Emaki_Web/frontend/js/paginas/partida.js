/**
 * js/paginas/partida.js · página html/partida.html?id=N
 * ------------------------------------------------------------------
 * Información de una partida para quien juega:
 *  - Por jugar: fecha, lugar, asistencia y el botón «Jugar partida»,
 *    que abre el Modo partida (modo-partida.html?partida=N).
 *  - Jugada: el resumen que escribió el jugador al guardar la partida
 *    y, si lo ha publicado, el del GM.
 * Datos: GET partidas.php?id=N.
 */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const idPartida = Dom.parametro("id");
  const vista = document.getElementById("partida");
  const zonaEstado = document.getElementById("estado-partida");
  let partida = null;

  /** Texto y clase de la píldora de estado (clases del diseño: ok, wait, done). */
  const PILDORA = {
    por_jugar: { texto: "Por jugar", clase: "wait" },
    jugada: { texto: "Jugada", clase: "done" },
    cancelada: { texto: "Cancelada", clase: "done" },
  };

  /** Pinta la partida. */
  function pintar() {
    const p = partida;
    const chip = Formato.chip(p.inicio);
    const nombre = p.tiene_titulo ? `Partida ${p.numero} · ${p.titulo}` : `Partida ${p.numero}`;
    document.title = `${nombre} · ${p.campana.titulo} · Emaki`;
    Dom.$$('[data-campo="titulo"]').forEach((el) => (el.textContent = nombre));

    const volver = Dom.$("[data-volver]");
    volver.textContent = "← " + p.campana.titulo;
    volver.href = "campana.html?id=" + p.campana.id;
    Dom.$(".m-back").href = volver.href;

    const pildora = PILDORA[p.estado];
    Dom.rellenar(document.querySelector(".page-head"), {
      lead: `${p.campana.titulo} · ${pildora.texto}`,
    });
    Dom.rellenar(vista, {
      dia: chip.dia, "numero-dia": chip.numero, mes: chip.mes,
      nombre,
      estado: pildora.texto,
      horario: Formato.hora(p.inicio) + (p.fin_previsto ? " – " + Formato.hora(p.fin_previsto) : ""),
      lugar: `${Formato.modalidad(p.modalidad)}${p.lugar ? " · " + p.lugar : ""}`,
      cuando: Formato.fechaLarga(p.inicio) + " · " + Formato.relativa(p.inicio),
    });
    const elPildora = Dom.$('[data-campo="estado"]', vista);
    elPildora.className = "pill " + pildora.clase;
    Dom.$(".fecha", vista).classList.toggle("prox", p.estado === "por_jugar");

    // Por jugar / jugada
    const porJugar = p.estado === "por_jugar";
    Dom.$("#por-jugar").hidden = !porJugar;
    Dom.$("#mi-resumen").hidden = porJugar;
    Dom.$("#resumen-gm").hidden = porJugar || !p.resumen_gm;

    const pj = p.mi_personaje;
    const puedeJugar = porJugar && pj && pj.activo && p.mi_rol !== "gm";
    const jugar = Dom.$("#jugar");
    jugar.hidden = !puedeJugar;
    jugar.href = `modo-partida.html?partida=${p.id}`;
    if (porJugar && !puedeJugar) {
      Dom.rellenar(vista, {
        "aviso-jugar": p.mi_rol === "gm"
          ? "Diriges esta campaña: la partida se lleva desde la Mesa del GM."
          : "Para jugar necesitas un personaje en esta campaña. Asígnalo desde la página de la campaña.",
      });
    }
    Dom.$("#asistire").hidden = Dom.$("#no-asistire").hidden = p.mi_rol === "gm";
    Dom.$("#asistire").setAttribute("aria-pressed", String(p.mi_asistencia === "confirmada"));
    Dom.$("#no-asistire").setAttribute("aria-pressed", String(p.mi_asistencia === "rechazada"));
    Dom.$("#asistire").textContent = p.mi_asistencia === "confirmada" ? "Asistiré ✓" : "Asistiré";
    Dom.$("#no-asistire").textContent = p.mi_asistencia === "rechazada" ? "No puedo ✓" : "No puedo";

    Dom.rellenar(vista, {
      resumen: p.mi_resumen || "No guardaste notas en esta partida.",
      "resumen-personaje": pj ? `Escrito con ${pj.nombre}` : null,
      "resumen-gm": p.resumen_gm,
    });

    // Personaje
    Dom.$("#pj").hidden = !pj;
    Dom.rellenar(vista, {
      "pj-iniciales": pj ? Formato.iniciales(pj.nombre) : "",
      "pj-nombre": pj ? pj.nombre : "",
      "pj-meta": pj ? `${pj.clase_oficio || "Sin clase"} · Vida ${pj.vida_actual}/${pj.vida_max}` : "",
      "sin-pj": pj ? null : "Aún no tienes personaje en esta campaña.",
    });

    // Asistentes
    const lista = Dom.$("#asistentes");
    if (!p.asistentes.length) {
      lista.replaceChildren(Dom.crear("p", { clase: "sm muted", texto: "Nadie ha respondido todavía." }));
    } else {
      const ESTADO = { confirmada: "Va", rechazada: "No puede", pendiente: "Sin responder", quiza: "Quizá" };
      lista.replaceChildren(...p.asistentes.map((a) => Dom.rellenar(Dom.plantilla("tpl-asistente"), {
        iniciales: Formato.iniciales(a.nombre),
        nombre: a.nombre,
        detalle: [a.personaje, ESTADO[a.estado]].filter(Boolean).join(" · "),
      })));
    }

    zonaEstado.replaceChildren();
    vista.hidden = false;
  }

  /** Pide la partida al servidor. @param {{silencioso?: boolean}} [opciones] */
  async function cargar(opciones = {}) {
    if (!partida && !opciones.silencioso) Estados.cargando(zonaEstado, "Cargando la partida…");
    try {
      partida = await Api.get("partidas.php", { id: idPartida });
      pintar();
    } catch (e) {
      if (opciones.silencioso) throw e;
      vista.hidden = true;
      if (e.estado === 403 || e.estado === 404) {
        Estados.vacio(zonaEstado, "campana-sin-partidas", {
          titulo: "No puedes ver esta partida", texto: e.mensaje,
          acciones: [{ texto: "Volver a Mis partidas", href: "mis-partidas.html" }],
        });
      } else {
        Estados.error(zonaEstado, e, () => cargar());
      }
    }
  }

  /** @param {boolean} asistire */
  async function enviarAsistencia(asistire) {
    const datos = { accion: "asistencia", partida_id: partida.id, asistencia: asistire };
    Dom.mostrarJSON(datos);
    try {
      const r = await Api.post("partidas.php", datos);
      partida.mi_asistencia = r.asistencia;
      await cargar({ silencioso: true });
      Notificacion.ok(asistire ? "Has confirmado tu asistencia" : "Has avisado de que no puedes ir");
    } catch (e) {
      Notificacion.error(e.completo || e.message);
    }
  }
  Dom.$("#asistire").addEventListener("click", () => enviarAsistencia(true));
  Dom.$("#no-asistire").addEventListener("click", () => enviarAsistencia(false));

  if (!idPartida) {
    Estados.vacio(zonaEstado, "campana-sin-partidas", {
      titulo: "Elige una partida", texto: "Abre una partida desde el registro de partidas de tu campaña.",
      acciones: [{ texto: "Ir a Mis partidas", href: "mis-partidas.html" }],
    });
    return;
  }
  Sesion.lista.then((usuario) => {
    if (!usuario) return;
    cargar();
    Sondeo.cada(Sondeo.INTERVALO, cargar);
  });
});
