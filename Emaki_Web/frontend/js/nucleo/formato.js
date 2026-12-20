/**
 * js/nucleo/formato.js
 * ------------------------------------------------------------------
 * Cómo se escriben fechas, estados e iniciales en la interfaz.
 * El servidor manda las fechas como "2026-12-27 17:00:00" (hora de Madrid).
 *
 *     Formato.fechaLarga("2026-12-27 17:00:00")  -> "Domingo 27 de diciembre · 17:00"
 *     Formato.fechaCorta("2026-12-27 17:00:00")  -> "dom 27 · 17:00"
 *     Formato.chip("2026-12-27 17:00:00")        -> { dia: "Dom", numero: "27", mes: "Dic" }
 */
(function () {
  "use strict";

  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
    "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  /**
   * Convierte "AAAA-MM-DD HH:MM:SS" en Date sin cambiar de zona horaria.
   * @param {string} texto
   * @returns {Date|null}
   */
  function aFecha(texto) {
    if (!texto) return null;
    const [f, h = "00:00:00"] = String(texto).split(/[ T]/);
    const [a, m, d] = f.split("-").map(Number);
    const [hh, mm] = h.split(":").map(Number);
    return new Date(a, m - 1, d, hh, mm);
  }

  const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const dosCifras = (n) => String(n).padStart(2, "0");

  /** @param {string} texto @returns {string} "17:00" */
  function hora(texto) {
    const f = aFecha(texto);
    return f ? `${dosCifras(f.getHours())}:${dosCifras(f.getMinutes())}` : "";
  }

  /** @param {string} texto @returns {string} "Domingo 27 de diciembre · 17:00" */
  function fechaLarga(texto) {
    const f = aFecha(texto);
    if (!f) return "";
    return `${mayuscula(DIAS[f.getDay()])} ${f.getDate()} de ${MESES[f.getMonth()]} · ${hora(texto)}`;
  }

  /** @param {string} texto @returns {string} "27 de diciembre de 2026" */
  function fechaSinHora(texto) {
    const f = aFecha(texto);
    return f ? `${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}` : "";
  }

  /** @param {string} texto @returns {string} "dom 27 · 17:00" */
  function fechaCorta(texto) {
    const f = aFecha(texto);
    return f ? `${DIAS[f.getDay()].slice(0, 3)} ${f.getDate()} · ${hora(texto)}` : "";
  }

  /**
   * Partes para el «date-chip» del diseño.
   * @param {string} texto
   * @returns {{dia: string, numero: string, mes: string}}
   */
  function chip(texto) {
    const f = aFecha(texto);
    if (!f) return { dia: "", numero: "", mes: "" };
    return {
      dia: mayuscula(DIAS[f.getDay()].slice(0, 3)),
      numero: String(f.getDate()),
      mes: mayuscula(MESES[f.getMonth()].slice(0, 3)),
    };
  }

  /**
   * "en 2 días", "mañana", "hoy", "hace 3 días".
   * @param {string} texto
   * @returns {string}
   */
  function relativa(texto) {
    const f = aFecha(texto);
    if (!f) return "";
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const dia = new Date(f);
    dia.setHours(0, 0, 0, 0);
    const dias = Math.round((dia - hoy) / 86400000);
    if (dias === 0) return "hoy";
    if (dias === 1) return "mañana";
    if (dias === -1) return "ayer";
    return dias > 0 ? `en ${dias} días` : `hace ${-dias} días`;
  }

  /** @param {string} nombre @returns {string} "RT" */
  function iniciales(nombre) {
    const partes = String(nombre || "").trim().split(/\s+/);
    const letras = partes.length > 1 ? partes[0][0] + partes[partes.length - 1][0] : partes[0].slice(0, 2);
    return letras.toUpperCase();
  }

  /** Modalidad legible. @param {string} m @returns {string} */
  const modalidad = (m) => (m === "en_linea" ? "En línea" : "Presencial");

  /** Estados de campaña: texto y clase de etiqueta del diseño. */
  const ESTADO_CAMPANA = {
    activa: { texto: "Activa", clase: "tag-matsuba" },
    borrador: { texto: "Borrador", clase: "tag-outline" },
    en_pausa: { texto: "En pausa", clase: "tag-outline" },
    terminada: { texto: "Terminada", clase: "tag-sakura" },
    archivada: { texto: "Archivada", clase: "tag-sakura" },
  };

  /** Estados de personaje (el femenino lo elige la interfaz si hace falta). */
  const ESTADO_PERSONAJE = {
    activo: { texto: "Activo", clase: "tag-matsuba" },
    en_pausa: { texto: "En pausa", clase: "tag-outline" },
    retirado: { texto: "Retirado", clase: "tag-sakura" },
    deshabilitado: { texto: "Deshabilitado", clase: "tag-outline" },
  };

  /**
   * Porcentaje para las barras de vida/experiencia (0–100).
   * @param {number} valor @param {number} maximo @returns {number}
   */
  const porcentaje = (valor, maximo) => (maximo > 0 ? Math.max(0, Math.min(100, Math.round((valor / maximo) * 100))) : 0);

  window.Formato = {
    aFecha, hora, fechaLarga, fechaCorta, fechaSinHora, chip, relativa, iniciales, modalidad, porcentaje,
    ESTADO_CAMPANA, ESTADO_PERSONAJE,
  };
})();
