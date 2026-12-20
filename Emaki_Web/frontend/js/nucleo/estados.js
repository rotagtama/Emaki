/**
 * js/nucleo/estados.js
 * ------------------------------------------------------------------
 * Estados de una zona de la página que no muestra datos: vacía, cargando,
 * con error o «en construcción».
 *
 * Los textos de los estados vacíos son los de Figma («Estados vacíos ·
 * escritorio»). Están todos aquí para que cada pantalla use el mismo
 * componente (.estado-vacio en css/componentes/estados.css).
 *
 * Uso desde JavaScript:
 *     Estados.vacio(contenedor, "mis-personajes");
 *     Estados.cargando(contenedor);
 *     Estados.error(contenedor, error, () => cargar());
 *
 * Uso en HTML, sin JavaScript propio (se pinta al cargar la página):
 *     <div data-estado-vacio="calendario"></div>
 *     <div data-estado-vacio="misiones" data-compacto></div>
 */
(function () {
  "use strict";

  /**
   * Catálogo de estados vacíos.
   * Cada uno: rotulo, titulo, texto, mascota (archivo de img/mascotas) y acciones
   * ({ texto, href, secundaria }).
   */
  const CATALOGO = {
    inicio: {
      rotulo: "Primeros pasos", mascota: "sapo-saltando",
      titulo: "Aún no tienes partidas",
      texto: "Cuando te unas a una campaña o crees la tuya, aquí verás tus próximas partidas, avisos y misiones.",
      acciones: [{ texto: "Unirme con un código", href: "mis-partidas.html#codigo" }, { texto: "Crear una campaña", href: "crear-campana.html", secundaria: true }],
    },
    "mis-partidas": {
      rotulo: "Mis partidas", mascota: "sapo-con-farolillo",
      titulo: "Aún no juegas en ninguna campaña",
      texto: "Pide a tu GM el código de la mesa y escríbelo arriba, o revisa si te ha llegado una invitación.",
      acciones: [{ texto: "Ver mis avisos", href: "avisos.html", secundaria: true }],
    },
    "mis-partidas-filtro": {
      rotulo: "Mis partidas", mascota: "sapo-tomando-te",
      titulo: "No hay campañas con este filtro",
      texto: "Prueba con otro estado o muestra también las campañas terminadas.",
      acciones: [],
    },
    "mis-personajes": {
      rotulo: "Tu elenco", mascota: "sapo-reverencia",
      titulo: "Todavía no tienes personajes",
      texto: "Crea tu primer personaje para una campaña concreta o tenlo preparado para la próxima mesa.",
      acciones: [{ texto: "Crear personaje", href: "crear-personaje.html" }],
    },
    "mis-personajes-filtro": {
      rotulo: "Tu elenco", mascota: "sapo-tomando-te",
      titulo: "Ningún personaje coincide",
      texto: "Cambia el filtro o borra la búsqueda para ver todo tu elenco.",
      acciones: [],
    },
    "mesa-gm": {
      rotulo: "Mesa del GM", mascota: "sapo-contando-historia",
      titulo: "Aún no diriges ninguna campaña",
      texto: "Crea una campaña, invita a tu grupo y prepara la primera partida desde aquí.",
      acciones: [{ texto: "Crear campaña", href: "crear-campana.html" }],
    },
    calendario: {
      rotulo: "Calendario", mascota: "sapo-tomando-te",
      titulo: "Nada agendado este mes",
      texto: "Cuando tu GM programe una partida o abra una votación de fecha, aparecerá en el calendario.",
      acciones: [{ texto: "Ir a Mis partidas", href: "mis-partidas.html", secundaria: true }],
    },
    avisos: {
      rotulo: "Avisos", mascota: "sapo-de-frente",
      titulo: "Todo al día",
      texto: "No tienes invitaciones pendientes ni avisos nuevos. Te avisaremos cuando tu GM publique algo.",
      acciones: [],
    },
    buscador: {
      rotulo: "Buscador", mascota: "sapo-con-farolillo",
      titulo: "No encontramos nada",
      texto: "Prueba con otra palabra: el nombre de una campaña, un personaje o una entrada del diario.",
      acciones: [],
    },
    "campana-sin-partidas": {
      rotulo: "Partidas", mascota: "sapo-con-dado",
      titulo: "Esta campaña aún no tiene partidas",
      texto: "Cuando el GM programe la primera, la verás aquí con su fecha y podrás confirmar si vas.",
      acciones: [],
    },
    "campana-sin-partidas-gm": {
      rotulo: "Partidas", mascota: "sapo-con-dado",
      titulo: "Esta campaña aún no tiene partidas",
      texto: "Programa la primera partida y tu grupo recibirá el aviso para confirmar asistencia.",
      acciones: [{ texto: "Crear la primera partida", href: "crear-partida.html" }],
    },
    "campana-sin-jugadores": {
      rotulo: "Jugadores", mascota: "sapo-reverencia",
      titulo: "Tu mesa está vacía",
      texto: "Comparte el código de la mesa con tu grupo o invita a cada jugador por su correo.",
      acciones: [{ texto: "Invitar jugador", href: "grupo-visibilidad.html" }],
    },
    comunicados: {
      rotulo: "Comunicados", mascota: "sapo-escriba",
      titulo: "Aún no has enviado comunicados",
      texto: "Avisa a tu grupo de cambios de hora, material que traer o lo que necesites.",
      acciones: [{ texto: "Escribir comunicado", href: "comunicados.html#nuevo" }],
    },
    diario: {
      rotulo: "Diario", mascota: "sapo-escriba",
      titulo: "El diario está en blanco",
      texto: "Después de cada partida, el GM y el grupo pueden contar aquí lo que pasó.",
      acciones: [],
    },
    misiones: {
      rotulo: "Misiones y pistas", mascota: "sapo-con-farolillo",
      titulo: "Aún no hay misiones ni pistas",
      texto: "Cuando el GM comparta una misión o una pista con el grupo, aparecerá aquí.",
      acciones: [],
    },
    recursos: {
      rotulo: "Recursos", mascota: "sapo-contando-historia",
      titulo: "Todavía no se ha revelado nada",
      texto: "Los mapas, cartas e imágenes que el GM revele durante las partidas se guardan aquí.",
      acciones: [],
    },
    notas: {
      rotulo: "Notas de campaña", mascota: "sapo-escriba",
      titulo: "Tus notas están en blanco",
      texto: "Apunta nombres, lugares y pistas. Solo tú ves estas notas.",
      acciones: [{ texto: "Empezar a escribir", href: "ficha-personaje.html#notas" }],
    },
    estadisticas: {
      rotulo: "Estadísticas", mascota: "sapo-con-dado",
      titulo: "Aún no hay nada que contar",
      texto: "Juega tus primeras partidas y aquí verás tus horas de mesa, campañas y logros.",
      acciones: [{ texto: "Ir a Mis partidas", href: "mis-partidas.html", secundaria: true }],
    },
    "en-construccion-gm": {
      rotulo: "En construcción", mascota: "sapo-contando-historia",
      titulo: "La Mesa del GM se está preparando",
      texto: "Gestionar campañas, programar partidas y dirigirlas llega en el Sprint 2. Puedes crear una campaña y ver las tuyas desde Inicio.",
      acciones: [{ texto: "Crear campaña", href: "crear-campana.html" }, { texto: "Volver al inicio", href: "inicio.html", secundaria: true }],
    },
    "en-construccion": {
      rotulo: "En construcción", mascota: "sapo-escriba",
      titulo: "Este tramo del rollo aún se está pintando",
      texto: "Esta sección llegará en el próximo sprint. Mientras tanto, puedes seguir con tus partidas y personajes.",
      acciones: [{ texto: "Volver al inicio", href: "inicio.html" }, { texto: "Mis partidas", href: "mis-partidas.html", secundaria: true }],
    },
  };

  /**
   * Pinta un estado vacío dentro del contenedor (sustituye lo que hubiera).
   *
   * @param {HTMLElement} contenedor Donde va el estado.
   * @param {string} clave           Clave del CATALOGO.
   * @param {Object} [cambios]       Sobrescribe titulo, texto, acciones o compacto.
   * @returns {HTMLElement} La sección creada.
   */
  function vacio(contenedor, clave, cambios = {}) {
    const base = CATALOGO[clave];
    if (!base) throw new Error(`No hay estado vacío «${clave}»`);
    const e = { ...base, ...cambios };

    const seccion = Dom.crear("section", { clase: "estado-vacio" + (e.compacto ? " estado-vacio--compacto" : ""), attrs: { role: "status" } });
    const ilustracion = Dom.crear("div", { clase: "estado-vacio__ilustracion", attrs: { "aria-hidden": "true" } });
    ilustracion.append(Dom.crear("img", { attrs: { src: `../img/mascotas/${e.mascota}.svg`, alt: "" } }));
    seccion.append(
      ilustracion,
      Dom.crear("p", { clase: "estado-vacio__rotulo", texto: e.rotulo }),
      Dom.crear("h2", { clase: "estado-vacio__titulo", texto: e.titulo }),
      Dom.crear("p", { clase: "estado-vacio__texto", texto: e.texto })
    );

    if (e.acciones && e.acciones.length) {
      const fila = Dom.crear("div", { clase: "estado-vacio__acciones" });
      e.acciones.forEach((a) => {
        const boton = Dom.crear(a.href ? "a" : "button", {
          clase: "btn btn-r10 " + (a.secundaria ? "btn-secondary" : "btn-primary"),
          texto: a.texto,
          attrs: a.href ? { href: a.href } : { type: "button" },
        });
        if (a.alPulsar) boton.addEventListener("click", a.alPulsar);
        fila.append(boton);
      });
      seccion.append(fila);
    }

    contenedor.replaceChildren(seccion);
    contenedor.hidden = false;
    return seccion;
  }

  /**
   * Indicador de carga accesible.
   * @param {HTMLElement} contenedor
   * @param {string} [texto="Cargando…"]
   */
  function cargando(contenedor, texto = "Cargando…") {
    contenedor.setAttribute("aria-busy", "true");
    contenedor.replaceChildren(Dom.crear("p", { clase: "estado-cargando sm muted", texto, attrs: { role: "status" } }));
  }

  /** Quita la marca de carga. @param {HTMLElement} contenedor */
  function listo(contenedor) {
    contenedor.removeAttribute("aria-busy");
  }

  /**
   * Mensaje de error con botón para reintentar.
   * @param {HTMLElement} contenedor
   * @param {Error} error           Normalmente un Api.Error.
   * @param {Function} [reintentar] Si se pasa, aparece el botón «Reintentar».
   */
  function error(contenedor, error, reintentar) {
    listo(contenedor);
    const caja = Dom.crear("div", { clase: "estado-error", attrs: { role: "alert" } });
    caja.append(
      Dom.crear("p", { clase: "semibold", texto: "No se ha podido cargar esta sección" }),
      Dom.crear("p", { clase: "sm muted", texto: error.mensaje || error.message || String(error) })
    );
    if (reintentar) {
      const boton = Dom.crear("button", { clase: "btn btn-secondary btn-sm btn-r10", texto: "Reintentar", attrs: { type: "button" } });
      boton.addEventListener("click", reintentar);
      caja.append(boton);
    }
    contenedor.replaceChildren(caja);
  }

  // Estados declarados en el HTML
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-estado-vacio]").forEach((el) => {
      vacio(el, el.dataset.estadoVacio, el.hasAttribute("data-compacto") ? { compacto: true } : {});
    });
  });

  window.Estados = { vacio, cargando, listo, error, CATALOGO };
})();
