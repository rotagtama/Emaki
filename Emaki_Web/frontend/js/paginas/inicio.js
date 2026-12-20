/**
 * js/paginas/inicio.js · página html/inicio.html (dashboard)
 * ------------------------------------------------------------------
 *  - Saludo con el nombre de la sesión según la hora.
 *  - Próxima partida destacada y lista de próximas partidas de todas mis
 *    campañas (como jugador y como GM).
 *  - Avisos: invitaciones pendientes.
 *  - «Tus mesas»: cuántas campañas juego y dirijo.
 *  - Cuenta nueva (sin campañas ni invitaciones): estado vacío «Inicio».
 *  - Se actualiza sola cada 30 s.
 */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  /** Saludo según la hora. @param {string|null} nombre */
  function saludar(nombre) {
    const hora = new Date().getHours();
    const saludo = hora < 14 ? "Buenos días" : hora < 21 ? "Buenas tardes" : "Buenas noches";
    document.getElementById("bienvenida").textContent = nombre ? `${saludo}, ${nombre}` : saludo;
  }
  saludar(sessionStorage.getItem("nombre"));

  /**
   * Junta la próxima partida de cada campaña y las ordena por fecha.
   * @param {Object[]} jugador Campañas en las que juego.
   * @param {Object[]} gm      Campañas que dirijo.
   * @returns {Object[]} [{partida, campana, dirijo}]
   */
  function proximas(jugador, gm) {
    const lista = [
      ...jugador.filter((c) => c.proxima_partida).map((c) => ({ partida: c.proxima_partida, campana: c, dirijo: false })),
      ...gm.filter((c) => c.proxima_partida).map((c) => ({ partida: c.proxima_partida, campana: c, dirijo: true })),
    ];
    return lista.sort((a, b) => a.partida.inicio.localeCompare(b.partida.inicio));
  }

  /** Fila de «Próximas partidas». @param {{partida: Object, campana: Object, dirijo: boolean}} item */
  function filaProxima({ partida, campana, dirijo }) {
    const fila = Dom.plantilla("tpl-proxima");
    const chip = Formato.chip(partida.inicio);
    Dom.rellenar(fila, {
      dia: chip.dia, numero: chip.numero, mes: chip.mes,
      titulo: `${campana.titulo} · Partida ${partida.numero}`,
      hora: Formato.hora(partida.inicio),
      lugar: `${Formato.modalidad(partida.modalidad)}${partida.lugar ? " · " + partida.lugar : ""}`,
    });
    fila.href = dirijo ? "gestionar-campana.html?id=" + campana.id : "partida.html?id=" + partida.id;
    const quien = Dom.$("[data-quien]", fila);
    if (dirijo) {
      quien.append(Dom.crear("span", { clase: "tag tag-granate", texto: "Diriges tú · GM" }));
    } else if (campana.mi_personaje) {
      const col = Dom.crear("span", { clase: "col" });
      col.append(Dom.crear("span", { clase: "xs muted", texto: "Juegas con" }), Dom.crear("span", { clase: "sm medium", texto: campana.mi_personaje.nombre, attrs: { style: "line-height:1.3" } }));
      quien.append(Dom.crear("span", { clase: "avatar", texto: Formato.iniciales(campana.mi_personaje.nombre) }), col);
    }
    return fila;
  }

  /** @param {{silencioso?: boolean}} [opciones] */
  async function cargar(opciones = {}) {
    let jugador, gm, invitaciones;
    try {
      [jugador, gm, invitaciones] = await Promise.all([
        Api.get("campanas.php"), Api.get("campanas.php", { rol: "gm" }), Api.get("invitaciones.php"),
      ]);
    } catch (e) {
      if (opciones.silencioso) throw e;
      Estados.error(Dom.$("#inicio-vacio"), e, () => cargar());
      Dom.$("#inicio-vacio").hidden = false;
      return;
    }

    // Cuenta nueva: nada que enseñar todavía
    const nueva = !jugador.total && !gm.total && !invitaciones.total;
    Dom.$("#inicio-vacio").hidden = !nueva;
    Dom.$("#bloques-inicio").hidden = nueva;
    if (nueva) {
      Estados.vacio(Dom.$("#inicio-vacio"), "inicio");
      Dom.$("#destacada").hidden = Dom.$("#bloque-proximas").hidden = true;
      return;
    }

    // Próxima partida y lista
    const lista = proximas(jugador.elementos, gm.elementos);
    const destacada = Dom.$("#destacada");
    destacada.hidden = !lista.length;
    if (lista.length) {
      const { partida, campana, dirijo } = lista[0];
      Dom.rellenar(destacada, {
        cuando: `Próxima partida · ${Formato.relativa(partida.inicio)}`,
        titulo: `${campana.titulo} · Partida ${partida.numero}`,
        detalle: `${Formato.fechaLarga(partida.inicio)} · ${Formato.modalidad(partida.modalidad)}${dirijo ? " · Diriges tú" : ""}`,
      });
      Dom.$("[data-enlace-campana]", destacada).href = dirijo ? "gestionar-campana.html?id=" + campana.id : "campana.html?id=" + campana.id;
    }
    Dom.$("#bloque-proximas").hidden = lista.length < 2;
    Dom.$("#proximas").replaceChildren(...lista.slice(1, 6).map(filaProxima));

    // Avisos: invitaciones pendientes
    const avisos = Dom.$("#avisos-inicio");
    if (invitaciones.total) {
      avisos.replaceChildren(...invitaciones.elementos.map((inv) => Dom.rellenar(Dom.plantilla("tpl-aviso"), {
        titulo: `${inv.invitado_por} te invita a «${inv.campana.titulo}»`,
        detalle: [inv.campana.sistema, inv.campana.ambientacion].filter(Boolean).join(" · "),
      })));
    } else {
      Estados.vacio(avisos, "avisos", { compacto: true });
    }

    // Tus mesas
    const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
    Dom.rellenar(Dom.$("#bloques-inicio"), {
      "mesas-jugador": plural(jugador.total, "campaña como jugador", "campañas como jugador"),
      "mesas-gm": plural(gm.total, "campaña como GM", "campañas como GM"),
    });
  }

  Sesion.lista.then((usuario) => {
    if (!usuario) return;
    saludar(usuario.nombre_visible);
    cargar();
    Sondeo.cada(Sondeo.INTERVALO, cargar);
  });
});
