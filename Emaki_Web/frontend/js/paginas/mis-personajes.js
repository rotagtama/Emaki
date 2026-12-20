/**
 * js/paginas/mis-personajes.js · página html/mis-personajes.html
 * ------------------------------------------------------------------
 * Listado de mis personajes (GET personajes.php):
 *  - Tarjetas con estado, campaña y vida; los deshabilitados salen en gris.
 *  - Filtros por estado y búsqueda por nombre o campaña.
 *  - «Borrar» abre la confirmación (componentes/dialogo-borrar-personaje.js)
 *    y la lista se actualiza sin recargar.
 *  - ?nuevo=ID resalta el personaje recién creado o editado;
 *    ?borrar=ID abre directamente la confirmación de borrado.
 *  - Se actualiza sola cada 30 s.
 */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const lista = document.getElementById("lista-personajes");
  const buscar = document.getElementById("buscar");
  const estado = { personajes: [], filtro: "todos", cargada: false };

  /** Clave de filtro de un personaje. */
  const grupo = (p) => (p.activo ? p.estado : "deshabilitado");

  /**
   * Tarjeta de un personaje.
   * @param {Object} p Personaje de la API.
   * @returns {HTMLElement}
   */
  function tarjeta(p) {
    const t = Dom.plantilla("tpl-personaje");
    const etiqueta = Formato.ESTADO_PERSONAJE[grupo(p)];
    Dom.rellenar(t, {
      nombre: p.nombre,
      estado: etiqueta.texto,
      clase: `${p.clase_oficio || "Sin clase"} · Nivel ${p.nivel}`,
      campana: p.campana ? p.campana.titulo : "Sin campaña",
      vida: `${p.vida_actual} / ${p.vida_max}`,
    });
    Dom.$("[data-campo=estado]", t).classList.add(etiqueta.clase);

    // Retrato o, si no hay, sus iniciales
    const retrato = Dom.$(".portrait", t);
    if (p.imagen_url) {
      retrato.classList.add("con-imagen");
      retrato.append(Dom.crear("img", { attrs: { src: Dom.urlSubida(p.imagen_url), alt: "" } }));
    } else {
      retrato.textContent = Formato.iniciales(p.nombre);
    }

    const barra = Dom.$(".hp", t);
    barra.setAttribute("aria-valuenow", p.vida_actual);
    barra.setAttribute("aria-valuemax", p.vida_max);
    barra.firstElementChild.style.width = Formato.porcentaje(p.vida_actual, p.vida_max) + "%";

    Dom.$('[data-enlace="ficha"]', t).href = "ficha-personaje.html?id=" + p.id;
    Dom.$('[data-enlace="editar"]', t).href = "editar-personaje.html?id=" + p.id;
    Dom.$('[data-enlace="pdf"]', t).href = "imprimir-ficha.html?id=" + p.id;

    // Jugar: solo si está habilitado y tiene campaña (se elige la partida en la campaña)
    const jugar = Dom.$('[data-enlace="jugar"]', t);
    if (p.activo && p.campana && p.estado !== "retirado") {
      jugar.href = "campana.html?id=" + p.campana.id;
    } else {
      jugar.removeAttribute("href");
      jugar.setAttribute("aria-disabled", "true");
      jugar.title = p.activo ? "Asígnale una campaña para jugar" : "Personaje deshabilitado";
    }

    Dom.$("[data-borrar]", t).addEventListener("click", (e) => {
      e.preventDefault();
      DialogoBorrarPersonaje.abrir(p, { alTerminar: () => cargar({ silencioso: true }) });
    });

    if (!p.activo) t.classList.add("is-deshabilitado");
    t.dataset.id = p.id;
    return t;
  }

  /** Pinta la lista filtrada. */
  function pintar() {
    const cuentas = { todos: estado.personajes.length, activo: 0, en_pausa: 0, retirado: 0, deshabilitado: 0 };
    estado.personajes.forEach((p) => cuentas[grupo(p)]++);
    Object.entries(cuentas).forEach(([k, n]) => (Dom.$(`[data-cuenta="${k}"]`).textContent = n));
    Dom.$('[data-filtro="deshabilitado"]').hidden = cuentas.deshabilitado === 0;

    const campanas = new Set(estado.personajes.filter((p) => p.campana).map((p) => p.campana.id)).size;
    Dom.$('[data-campo="resumen"]').textContent = estado.personajes.length
      ? `${cuentas.todos} ${cuentas.todos === 1 ? "personaje" : "personajes"} en ${campanas} ${campanas === 1 ? "campaña" : "campañas"}`
      : "Tu elenco está vacío";

    const texto = buscar.value.trim().toLowerCase();
    const visibles = estado.personajes.filter((p) =>
      (estado.filtro === "todos" || grupo(p) === estado.filtro) &&
      (!texto || p.nombre.toLowerCase().includes(texto) || (p.campana && p.campana.titulo.toLowerCase().includes(texto)))
    );

    Estados.listo(lista);
    if (visibles.length) {
      lista.replaceChildren(...visibles.map(tarjeta));
      const nuevo = Dom.parametro("nuevo");
      if (nuevo) Dom.$(`[data-id="${nuevo}"]`, lista)?.classList.add("is-nuevo");
    } else {
      Estados.vacio(lista, estado.personajes.length ? "mis-personajes-filtro" : "mis-personajes");
    }
  }

  /** @param {{silencioso?: boolean}} [opciones] */
  async function cargar(opciones = {}) {
    if (!estado.cargada && !opciones.silencioso) Estados.cargando(lista, "Cargando tus personajes…");
    try {
      const datos = await Api.get("personajes.php");
      estado.personajes = datos.elementos;
      estado.cargada = true;
      pintar();
    } catch (e) {
      if (opciones.silencioso) throw e;
      Estados.error(lista, e, () => cargar());
    }
  }

  document.getElementById("filtros").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-filtro]");
    if (!boton) return;
    Dom.marcarFiltro(boton);
    estado.filtro = boton.dataset.filtro;
    pintar();
  });
  buscar.addEventListener("input", pintar);

  Sesion.lista.then(async (usuario) => {
    if (!usuario) return;
    await cargar();
    Sondeo.cada(Sondeo.INTERVALO, cargar);
    // Enlace directo a la confirmación de borrado (borrar-personaje.html redirige aquí)
    const aBorrar = estado.personajes.find((p) => p.id === Dom.parametro("borrar"));
    if (aBorrar) DialogoBorrarPersonaje.abrir(aBorrar, { alTerminar: () => cargar({ silencioso: true }) });
  });
});
