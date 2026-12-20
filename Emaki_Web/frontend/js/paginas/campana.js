/**
 * js/paginas/campana.js · página html/campana.html?id=N
 * ------------------------------------------------------------------
 * Información de una campaña para quien juega en ella:
 *  - Resumen, grupo y registro de partidas (ordenadas por fecha; cada
 *    tramo abre la página de la partida).
 *  - Próxima partida con «Asistiré / No puedo».
 *  - Mi personaje en la campaña o, si no tengo, un selector para asignar
 *    uno de mis personajes libres.
 *  - «Salir de la campaña» con confirmación: me saca y vuelvo a Mis partidas.
 * Todo lo que va al servidor enseña antes su JSON. La página se actualiza
 * sola cada 30 s (nuevas partidas, cambios en el grupo…).
 */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const idCampana = Dom.parametro("id");
  const vista = document.getElementById("campana");
  const zonaEstado = document.getElementById("contenido-campana");
  let campana = null;
  let sondeo = null;

  /** Pinta todos los bloques con los datos de GET campanas.php?id=. */
  function pintar() {
    const c = campana;
    document.title = `${c.titulo} · Campaña · Emaki`;
    Dom.$$('[data-campo="titulo"]').forEach((el) => (el.textContent = c.titulo));
    Dom.rellenar(document.querySelector(".page-head"), {
      meta: [`GM: ${c.gm.nombre}`, c.sistema, `${c.jugadores} ${c.jugadores === 1 ? "jugador" : "jugadores"}`].filter(Boolean).join(" · "),
    });
    Dom.rellenar(vista, { resumen: c.resumen || "El GM aún no ha escrito el resumen de esta campaña." });
    Dom.$("[data-cabecera]").style.background = c.color + "2e";

    // Pestañas con el id de la campaña (y de mi personaje)
    Dom.$$("[data-pestana]").forEach((tab) => {
      const pagina = tab.getAttribute("href").split("?")[0];
      tab.href = tab.dataset.pestana === "personaje" && c.mi_personaje
        ? `${pagina}?id=${c.mi_personaje.id}`
        : `${pagina}?campana=${c.id}`;
    });

    pintarPartidas();
    pintarProxima();
    pintarPersonaje();
    pintarGrupo();

    // El GM no sale de su campaña (la borra desde Ajustes)
    Dom.$("#abandonarCampana").hidden = c.mi_rol === "gm";
    zonaEstado.replaceChildren();
    vista.hidden = false;
  }

  /** Rollo de partidas: una tramo por partida, por fecha. */
  function pintarPartidas() {
    const contenedor = Dom.$("#partidas");
    const partidas = campana.partidas;
    if (!partidas.length) {
      Estados.vacio(contenedor, campana.mi_rol === "jugador" ? "campana-sin-partidas" : "campana-sin-partidas-gm", { compacto: true });
      Dom.rellenar(vista, { "resumen-partidas": null });
      return;
    }
    contenedor.replaceChildren(...partidas.map((p) => {
      const tramo = Dom.plantilla("tpl-tramo");
      Dom.rellenar(tramo, {
        numero: `Partida ${p.numero}`,
        titulo: p.estado === "jugada" ? p.titulo : p.tiene_titulo ? p.titulo : "Por jugar",
        fecha: Formato.fechaCorta(p.inicio),
      });
      tramo.href = "partida.html?id=" + p.id;
      tramo.classList.toggle("pending", p.estado !== "jugada");
      if (p.estado === "cancelada") tramo.style.opacity = ".5";
      return tramo;
    }));
    const jugadas = partidas.filter((p) => p.estado === "jugada").length;
    Dom.rellenar(vista, { "resumen-partidas": `${jugadas} jugadas · ${partidas.length - jugadas} por jugar` });
  }

  /** Tarjeta «Próxima partida» con la asistencia. */
  function pintarProxima() {
    const caja = Dom.$("#proxima");
    const p = campana.proxima_partida;
    if (!p) {
      Dom.rellenar(caja, { "proxima-fecha": "Sin fecha todavía", "proxima-meta": "El GM aún no ha programado la siguiente partida." });
      Dom.$("#confirmarAsistencia").hidden = true;
      Dom.$("#botones-asistencia").hidden = true;
      Dom.$("[data-enlace-proxima]").hidden = true;
      return;
    }
    Dom.rellenar(caja, {
      "proxima-fecha": Formato.fechaLarga(p.inicio),
      "proxima-meta": `${Formato.modalidad(p.modalidad)}${p.lugar ? " · " + p.lugar : ""} · Partida ${p.numero}`,
    });
    const enlace = Dom.$("[data-enlace-proxima]");
    enlace.hidden = false;
    enlace.href = "partida.html?id=" + p.id;

    const esJugador = campana.mi_rol !== "gm";
    Dom.$("#botones-asistencia").hidden = !esJugador;
    const texto = Dom.$("#confirmarAsistencia");
    texto.hidden = !esJugador;
    const respuesta = p.mi_asistencia;
    texto.innerHTML = respuesta === "confirmada" ? "<strong>Has confirmado tu asistencia</strong>"
      : respuesta === "rechazada" ? "<strong>Has avisado de que no puedes ir</strong>" : "¿Vas a venir?";
    Dom.$("#asistire").setAttribute("aria-pressed", String(respuesta === "confirmada"));
    Dom.$("#noAsistire").setAttribute("aria-pressed", String(respuesta === "rechazada"));
  }

  /** Mi personaje o el selector para asignar uno. */
  function pintarPersonaje() {
    const caja = Dom.$("#mi-personaje");
    if (campana.mi_rol === "gm") {
      caja.hidden = true;
      return;
    }
    caja.hidden = false;
    const pj = campana.mi_personaje;
    const jugable = pj && pj.activo;
    Dom.$$("[data-con-personaje]", caja).forEach((el) => (el.hidden = !pj));
    Dom.$$("[data-sin-personaje]", caja).forEach((el) => (el.hidden = jugable));

    if (pj) {
      Dom.rellenar(caja, {
        "pj-iniciales": Formato.iniciales(pj.nombre),
        "pj-nombre": pj.nombre,
        "pj-meta": pj.activo ? `${pj.clase_oficio || "Sin clase"} · Nivel ${pj.nivel}` : "Deshabilitado: ya no puede jugar",
      });
      Dom.$("[data-enlace-ficha]", caja).href = "ficha-personaje.html?id=" + pj.id;
    }
    if (!jugable) {
      const select = Dom.$("#elegir-personaje");
      const libres = campana.personajes_libres;
      select.replaceChildren(...libres.map((l) => Dom.crear("option", { texto: `${l.nombre} · ${l.clase_oficio || "Sin clase"} · Nv ${l.nivel}`, attrs: { value: l.id } })));
      const hay = libres.length > 0;
      select.closest("label").hidden = !hay;
      Dom.$("#asignar-personaje").hidden = !hay;
      Dom.rellenar(caja, {
        "pj-aviso": hay
          ? (pj ? "Elige otro personaje para seguir jugando." : "Aún no juegas con ningún personaje en esta campaña.")
          : "No tienes personajes libres. Crea uno nuevo para esta campaña.",
      });
      Dom.$("[data-crear-personaje]", caja).href = "crear-personaje.html?campana=" + campana.id;
    }
  }

  /** Lista del grupo (GM primero). */
  function pintarGrupo() {
    const contenedor = Dom.$("#miembros");
    if (campana.grupo.length <= 1) {
      Estados.vacio(contenedor, "campana-sin-jugadores", { compacto: true, acciones: [] });
      return;
    }
    contenedor.replaceChildren(...campana.grupo.map((m) => Dom.rellenar(Dom.plantilla("tpl-miembro"), {
      iniciales: m.iniciales,
      nombre: m.soy_yo ? `${m.nombre} (tú)` : m.nombre,
      papel: m.papel,
    })));
  }

  /**
   * Pide la campaña y repinta.
   * @param {{silencioso?: boolean}} [opciones]
   */
  async function cargar(opciones = {}) {
    if (!campana && !opciones.silencioso) Estados.cargando(zonaEstado, "Cargando la campaña…");
    try {
      campana = await Api.get("campanas.php", { id: idCampana });
      pintar();
    } catch (e) {
      if (opciones.silencioso) throw e;
      vista.hidden = true;
      if (e.estado === 403 || e.estado === 404) {
        Estados.vacio(zonaEstado, "mis-partidas", {
          titulo: e.estado === 403 ? "Ya no estás en esta campaña" : "Esta campaña no existe",
          texto: e.mensaje,
          acciones: [{ texto: "Volver a Mis partidas", href: "mis-partidas.html" }],
        });
      } else {
        Estados.error(zonaEstado, e, () => cargar());
      }
    }
  }

  /**
   * Envía la asistencia a la próxima partida.
   * @param {boolean} asistire
   */
  async function enviarAsistencia(asistire) {
    const datos = { accion: "asistencia", partida_id: campana.proxima_partida.id, asistencia: asistire };
    Dom.mostrarJSON(datos);
    try {
      const r = await Api.post("partidas.php", datos);
      campana.proxima_partida.mi_asistencia = r.asistencia;
      pintarProxima();
      Notificacion.ok(asistire ? "Has confirmado tu asistencia" : "Has avisado al GM de que no puedes ir");
    } catch (e) {
      Notificacion.error(e.completo || e.message);
    }
  }

  Dom.$("#asistire").addEventListener("click", () => enviarAsistencia(true));
  Dom.$("#noAsistire").addEventListener("click", () => enviarAsistencia(false));

  Dom.$("#asignar-personaje").addEventListener("click", async () => {
    const select = Dom.$("#elegir-personaje");
    const datos = { accion: "asignar_personaje", campana_id: campana.id, personaje_id: Number(select.value) };
    Dom.mostrarJSON(datos);
    try {
      const pj = await Api.post("campanas.php", datos);
      Notificacion.ok(`${pj.nombre} ya juega en «${campana.titulo}»`);
      await sondeo.ahora();
    } catch (e) {
      Notificacion.error(e.completo || e.message);
    }
  });

  Dom.$("#abandonarCampana").addEventListener("click", async () => {
    const pj = campana.mi_personaje;
    const aviso = `¿Seguro que quieres salir de «${campana.titulo}»?` +
      (pj ? `\n\n${pj.nombre} quedará libre para otra campaña.` : "") +
      "\nPara volver necesitarás el código de la mesa o una invitación del GM.";
    if (!confirm(aviso)) return;
    const datos = { accion: "abandonar", campana_id: campana.id };
    Dom.mostrarJSON(datos);
    try {
      await Api.post("campanas.php", datos);
      Notificacion.despues(`Has salido de «${campana.titulo}»`);
      location.href = "mis-partidas.html";
    } catch (e) {
      Notificacion.error(e.completo || e.message);
    }
  });

  if (!idCampana) {
    Estados.vacio(zonaEstado, "mis-partidas", {
      titulo: "Elige una campaña", texto: "Entra en una campaña desde Mis partidas.",
      acciones: [{ texto: "Ir a Mis partidas", href: "mis-partidas.html" }],
    });
    return;
  }
  Sesion.lista.then((usuario) => {
    if (!usuario) return;
    cargar();
    sondeo = Sondeo.cada(Sondeo.INTERVALO, cargar);
  });
});
