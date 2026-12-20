/**
 * js/paginas/modo-partida.js · página html/modo-partida.html?partida=N
 * ------------------------------------------------------------------
 * «Jugar partida»: la hoja del personaje con lo que cambia durante la
 * sesión y un cuaderno de notas.
 *
 *  - Carga la partida (GET partidas.php?id=N) y la ficha del personaje
 *    que juega en esa campaña (GET personajes.php?id=P).
 *  - Vida y resistencia con contadores (nunca por debajo de 0 ni por
 *    encima del máximo), modificadores de cada característica validados
 *    en vivo (−9 a +9), modificadores activos, inventario rápido y notas.
 *  - «Guardar partida»: valida, enseña el JSON y lo envía
 *    (POST partidas.php, accion "guardar"). La partida pasa a «jugada».
 *  - «Salir sin guardar»: pide confirmación y vuelve a la partida.
 */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const idPartida = Dom.parametro("partida");
  const form = document.getElementById("f-jugar");
  const zonaEstado = document.getElementById("estado-modo");
  let partida = null;
  let ficha = null;
  let cambios = false; // para avisar si se cierra la pestaña sin guardar

  /** "+2" / "−1" / "+0" a partir de un número. @param {number} n */
  const conSigno = (n) => (n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "+0");
  /** Lee "+2", "-1" o "−1". @param {string} texto @returns {number} */
  const leerNumero = (texto) => parseInt(String(texto).replace("−", "-"), 10) || 0;

  /** Modificadores activos en pantalla: [{caracteristica, valor, descripcion, duracion}]. */
  let modificadores = [];

  // ------------------------------------------------------------ vida y resistencia
  /**
   * Prepara un bloque de vida o resistencia.
   * @param {HTMLElement} bloque  section.vstat
   * @param {number} actual
   * @param {number} maximo
   */
  function prepararContador(bloque, actual, maximo) {
    const salida = Dom.$("output", bloque);
    const barra = Dom.$(".bar", bloque);
    Dom.$("[data-max]", bloque).textContent = maximo;
    barra.setAttribute("aria-valuemax", maximo);
    const fijar = (n) => {
      n = Math.max(0, Math.min(maximo, n));
      salida.textContent = Dom.$("[data-v]", bloque).textContent = n;
      barra.setAttribute("aria-valuenow", n);
      barra.firstElementChild.style.width = Formato.porcentaje(n, maximo) + "%";
    };
    bloque.addEventListener("click", (e) => {
      const b = e.target.closest("[data-d]");
      if (!b) return;
      fijar(Number(salida.textContent) + Number(b.dataset.d));
      cambios = true;
    });
    fijar(actual);
  }

  // ------------------------------------------------------------ características
  /** Pinta las características con su modificador total. */
  function pintarCaracteristicas() {
    const contenedor = Dom.$("#attrs");
    contenedor.replaceChildren(...ficha.caracteristicas.map((c) => {
      const caja = Dom.plantilla("tpl-atributo");
      caja.dataset.base = c.valor_base;
      caja.dataset.caracteristica = c.nombre;
      Dom.rellenar(caja, { nombre: c.nombre, base: String(c.valor_base), etiqueta: "Modificador de " + c.nombre });
      const input = Dom.$("input", caja);
      input.name = "mod_" + c.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W+/g, "_");
      input.setAttribute("aria-label", "Modificador de " + c.nombre);
      input.value = conSigno(sumaModificadores(c.nombre));
      const total = () => (Dom.$("[data-t]", caja).textContent = c.valor_base + leerNumero(input.value));
      input.addEventListener("input", () => { total(); cambios = true; });
      total();
      return caja;
    }));
  }

  /** Suma de los modificadores activos de una característica. @param {string} nombre */
  function sumaModificadores(nombre) {
    return modificadores
      .filter((m) => m.caracteristica.toLowerCase() === nombre.toLowerCase())
      .reduce((total, m) => total + m.valor, 0);
  }

  /** Recalcula los campos de modificador después de añadir o quitar uno. */
  function sincronizarCaracteristicas() {
    Dom.$$("#attrs .attr-mod").forEach((caja) => {
      const input = Dom.$("input", caja);
      input.value = conSigno(sumaModificadores(caja.dataset.caracteristica));
      input.dispatchEvent(new Event("input"));
    });
  }

  // ------------------------------------------------------------ modificadores activos
  function pintarModificadores() {
    Dom.$("#mods").replaceChildren(...modificadores.map((m, i) => {
      const fila = Dom.plantilla("tpl-mod");
      Dom.rellenar(fila, { texto: `${conSigno(m.valor)} ${m.caracteristica} · ${m.descripcion}`, duracion: m.duracion || "Sin duración fija" });
      Dom.$("button", fila).addEventListener("click", () => {
        modificadores.splice(i, 1);
        cambios = true;
        pintarModificadores();
        sincronizarCaracteristicas();
      });
      return fila;
    }));
    Dom.$("#sin-mods").hidden = modificadores.length > 0;
  }

  Dom.$("#mod-add").addEventListener("click", () => {
    const nombres = ficha.caracteristicas.map((c) => c.nombre);
    const texto = prompt(`Modificador (ej.: +1 ${nombres[0] || "Mente"} · Té de jengibre)`);
    if (!texto) return;
    const m = texto.trim().match(/^([+\-−]?\d)\s+(.+?)\s*·\s*(.+)$/);
    const caracteristica = m && nombres.find((n) => n.toLowerCase() === m[2].trim().toLowerCase());
    if (!m || !caracteristica) {
      alert(`No se ha añadido. Escríbelo así: «+1 ${nombres[0]} · Motivo».\nCaracterísticas: ${nombres.join(", ")}.`);
      return;
    }
    const valor = leerNumero(m[1]);
    if (valor === 0 || m[3].trim().length > 100) {
      alert("El modificador tiene que ir de −9 a +9 (sin ser 0) y el motivo no puede pasar de 100 caracteres.");
      return;
    }
    modificadores.push({ caracteristica, valor, descripcion: m[3].trim(), duracion: "Hasta el final de la escena" });
    cambios = true;
    pintarModificadores();
    sincronizarCaracteristicas();
  });

  // ------------------------------------------------------------ inventario
  function pintarInventario() {
    const contenedor = Dom.$("#inventario");
    if (!ficha.inventario.length) {
      contenedor.replaceChildren(Dom.crear("p", { clase: "sm muted", texto: "El inventario está vacío.", attrs: { style: "padding:8px 0" } }));
      return;
    }
    contenedor.replaceChildren(...ficha.inventario.map((o) => {
      const fila = Dom.plantilla("tpl-objeto");
      Dom.rellenar(fila, { nombre: o.nombre });
      fila.dataset.id = o.id;
      const contador = Dom.$(".counter", fila);
      contador.setAttribute("aria-label", o.nombre);
      const salida = Dom.$("output", fila);
      salida.textContent = o.cantidad;
      contador.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        salida.textContent = Math.max(0, Math.min(999, Number(salida.textContent) + Number(b.dataset.d)));
        cambios = true;
      });
      return fila;
    }));
  }

  // ------------------------------------------------------------ notas
  Dom.$("#nota-ok").addEventListener("click", () => {
    const area = Dom.$("#nota");
    const texto = area.value.trim();
    if (!texto) return area.focus();
    if (texto.length > 500) return Validacion.validarCampo(area);
    const ahora = new Date();
    const hora = `${String(ahora.getHours()).padStart(2, "0")}:${String(ahora.getMinutes()).padStart(2, "0")}`;
    Dom.$("#notas").prepend(Dom.crear("p", { clase: "sm muted", texto: `${hora} · ${texto}` }));
    area.value = "";
    cambios = true;
  });

  /** Texto del resumen: las notas en orden de escritura y la nota rápida sin guardar. */
  function resumen() {
    const notas = Dom.$$("#notas p").map((p) => p.textContent.trim()).reverse();
    const rapida = Dom.$("#nota").value.trim();
    return [...notas, rapida].filter(Boolean).join("\n");
  }

  // ------------------------------------------------------------ carga y guardado
  /** Pinta la hoja completa. */
  function pintar() {
    const pj = ficha;
    Dom.rellenar(document.querySelector(".page-head"), {
      lead: `${pj.nombre} · ${partida.campana.titulo} · Partida ${partida.numero} en curso`,
    });
    const volver = Dom.$("[data-volver]");
    volver.textContent = "← Volver a la partida";
    volver.href = "partida.html?id=" + partida.id;
    Dom.$(".m-back") && (Dom.$(".m-back").href = volver.href);
    Dom.rellenar(form, { salud: pj.estado_salud });

    modificadores = pj.modificadores.map((m) => ({ ...m }));
    prepararContador(Dom.$("#vida"), pj.vida_actual, pj.vida_max);
    prepararContador(Dom.$("#resistencia"), pj.resistencia_actual, pj.resistencia_max);
    pintarCaracteristicas();
    pintarModificadores();
    pintarInventario();

    zonaEstado.replaceChildren();
    form.hidden = false;

    // Validación en vivo (al salir del campo y al guardar) y JSON antes de enviar
    Validacion.formulario(form, { datos: leerFormulario, alEnviar: guardar });
  }

  /** Lo que se envía al servidor. @returns {Object} */
  function leerFormulario() {
    return {
      accion: "guardar",
      partida_id: partida.id,
      personaje_id: ficha.id,
      vida_actual: Number(Dom.$("#vida output").textContent),
      resistencia_actual: Number(Dom.$("#resistencia output").textContent),
      modificadores_activos: modificadores,
      ajustes: Dom.$$("#attrs .attr-mod").map((caja) => ({
        caracteristica: caja.dataset.caracteristica,
        modificador: leerNumero(Dom.$("input", caja).value),
      })),
      inventario: Dom.$$("#inventario [data-id]").map((fila) => ({
        id: Number(fila.dataset.id),
        nombre: Dom.$("[data-campo=nombre]", fila).textContent,
        cantidad: Number(Dom.$("output", fila).textContent),
      })),
      resumen: resumen(),
    };
  }

  /** Envía la partida (el JSON ya se ha enseñado). @param {Object} datos */
  async function guardar(datos) {
    const boton = Dom.$('button[type="submit"]', form);
    boton.disabled = true;
    try {
      await Api.post("partidas.php", datos);
      cambios = false;
      Notificacion.despues("Partida guardada: ya figura como jugada");
      location.href = "partida.html?id=" + partida.id;
    } catch (e) {
      Notificacion.error(e.completo || e.message);
      boton.disabled = false;
    }
  }

  Dom.$("#salir-sin-guardar").addEventListener("click", () => {
    if (confirm("¿Salir sin guardar? Se perderán los cambios de esta partida.")) {
      cambios = false;
      location.href = partida ? "partida.html?id=" + partida.id : "mis-partidas.html";
    }
  });
  window.addEventListener("beforeunload", (e) => {
    if (cambios) e.preventDefault();
  });

  /** Muestra por qué no se puede jugar. @param {string} titulo @param {string} texto */
  function noSePuede(titulo, texto) {
    Estados.vacio(zonaEstado, "campana-sin-partidas", {
      titulo, texto,
      acciones: [{ texto: partida ? "Volver a la partida" : "Ir a Mis partidas", href: partida ? "partida.html?id=" + partida.id : "mis-partidas.html" }],
    });
  }

  /** Carga la partida y la ficha del personaje y pinta la hoja. */
  async function cargar() {
    Estados.cargando(zonaEstado, "Preparando la hoja de personaje…");
    try {
      partida = await Api.get("partidas.php", { id: idPartida });
      if (partida.estado !== "por_jugar") return noSePuede("Esta partida ya se jugó", "Puedes leer su resumen en la página de la partida.");
      if (!partida.mi_personaje) return noSePuede("No tienes personaje en esta campaña", "Asigna uno de tus personajes desde la página de la campaña.");
      if (!partida.mi_personaje.activo) return noSePuede("Tu personaje está deshabilitado", "Elige otro personaje en la página de la campaña.");
      ficha = await Api.get("personajes.php", { id: partida.mi_personaje.id });
      pintar();
    } catch (e) {
      Estados.error(zonaEstado, e, cargar);
    }
  }

  if (!idPartida) {
    noSePuede("Elige una partida para jugar", "Abre una partida por jugar desde tu campaña y pulsa «Jugar partida».");
    return;
  }
  Sesion.lista.then((usuario) => usuario && cargar());
});
