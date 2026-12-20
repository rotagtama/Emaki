/* ==========================================================================
   js/nucleo/validacion.js · Emaki · Validación de formularios en tiempo real
   --------------------------------------------------------------------------
   Un solo archivo para todos los formularios de la web.

   1) Formularios sin JavaScript propio: basta con
        <form data-validar novalidate> … </form>
        <script src="../js/nucleo/validacion.js"></script>
      y poner las reglas como atributos en cada campo (con su name):
        required, minlength, maxlength, min, max, step, pattern,
        type="email|number|date|time|file"
      Reglas extra de Emaki:
        data-sin-pasado            la fecha no puede ser anterior a hoy
        data-despues-de="#id"      la hora/fecha tiene que ser posterior a la de #id
        data-igual-a="#id"         tiene que coincidir con #id (repetir contraseña)
        data-no-mayor-que="#id"    número que no puede pasar del de #id (vida actual ≤ máxima)
        data-texto-exacto="…"      hay que escribir exactamente ese texto
        data-obligatorio-si="#id"  obligatorio solo si #id (casilla o radio) está marcado
        data-tipos="image/jpeg,image/png" y data-max-mb="2"   (archivos)
        data-letra-y-numero        al menos una letra y un número (contraseñas)
      Mensajes propios: data-msg-required, data-msg-pattern, data-msg-min…
      Al enviar: valida todo, lleva el foco al primer error y, si está
      todo bien, muestra en un alert el JSON que se mandará al servidor.

   2) Formularios con JavaScript propio (login, personajes):
        Validacion.enVivo(campo, validarCampo)
      convierte una función de validación de blur en validación en vivo.

   Comportamiento (igual en todos):
     · texto: valida al salir del campo y, desde entonces, en cada tecla;
       si el campo ya tenía error, se corrige en cuanto se escribe bien.
     · select, casillas, radios, fechas y archivos: valida al cambiar.
     · el campo con error lleva aria-invalid="true" y su mensaje queda
       enlazado con aria-describedby y anunciado con aria-live.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- Utilidades ---------- */

  const limpiar = (texto) => String(texto ?? "").replace(/\s+/g, " ").trim();
  const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let contador = 0;

  /** Id estable del campo para enlazar su caja de error. @param {HTMLElement} campo @returns {string} */
  function idDe(campo) {
    if (!campo.id) campo.id = "campo-" + (campo.name || "x") + "-" + (++contador);
    return campo.id;
  }

  /** ¿El campo forma parte de un grupo de casillas con el mismo name? @param {HTMLInputElement} campo @returns {boolean} */
  function esGrupo(campo) {
    return campo.type === "radio" || (campo.type === "checkbox" && campo.form &&
      campo.form.querySelectorAll(`input[type="checkbox"][name="${campo.name}"]`).length > 1);
  }

  /** Caja donde se pinta el error de un campo (la crea si no existe). */
  function cajaError(campo) {
    if (campo._cajaError) return campo._cajaError;
    const contenedor = campo.closest(".field, .attr-mod, [role='radiogroup'], fieldset") || campo.parentElement;
    // Reutiliza los <span id="errorX"> que ya existen en las páginas
    let caja = contenedor.querySelector(":scope > [id^='error'], :scope > .error-campo");
    if (!caja) {
      caja = document.createElement("span");
      caja.id = "error-" + idDe(campo);
      if (campo.closest("label.check")) {
        campo.closest("label.check").insertAdjacentElement("afterend", caja);
      } else {
        contenedor.appendChild(caja);
      }
    }
    caja.classList.add("error-campo");
    caja.setAttribute("aria-live", "polite");
    vincular(campo, caja);
    campo._cajaError = caja;
    return caja;
  }

  /**
   * Enlaza un campo con su mensaje de error: aria-describedby y,
   * mientras el mensaje tenga texto, aria-invalid="true".
   * Sirve también para las funciones de validación que ya escriben
   * en un <span id="errorX">.
   */
  function vincular(campo, caja) {
    if (!campo || !caja || caja._vinculado === campo) return;
    caja._vinculado = campo;
    caja.classList.add("error-campo");
    caja.setAttribute("aria-live", "polite");
    caja.style.removeProperty("border");
    const ids = new Set((campo.getAttribute("aria-describedby") || "").split(" ").filter(Boolean));
    if (!caja.id) caja.id = "error-" + idDe(campo);
    ids.add(caja.id);
    campo.setAttribute("aria-describedby", [...ids].join(" "));
    const sincronizar = () => {
      const hayError = caja.textContent.trim() !== "";
      campo.setAttribute("aria-invalid", hayError ? "true" : "false");
      campo.classList.toggle("campo-ok", !hayError && campo._tocado === true && campo.value !== "");
      caja.style.removeProperty("border");
    };
    new MutationObserver(sincronizar).observe(caja, { childList: true, characterData: true, subtree: true });
    sincronizar();
  }

  /* ---------- Reglas ---------- */

  function etiquetaDe(campo) {
    const label = campo.closest("label");
    const texto = label?.querySelector(".label")?.textContent || campo.getAttribute("aria-label") || "";
    return limpiar(texto).replace(/\s*\(opcional\)\s*$/i, "");
  }

  /** Mensaje propio del campo (data-msg-REGLA) o el de por defecto. @param {HTMLElement} campo @param {string} regla @param {string} porDefecto @returns {string} */
  function mensaje(campo, regla, porDefecto) {
    return campo.dataset["msg" + regla.charAt(0).toUpperCase() + regla.slice(1)] || porDefecto;
  }

  /** Devuelve el mensaje de error del campo, o "" si está bien. */
  function errorDe(campo) {
    const form = campo.form;
    const tipo = campo.type;
    const valor = tipo === "file" ? "" : (tipo === "password" ? campo.value : limpiar(campo.value));
    const obligatorioSi = campo.dataset.obligatorioSi ? document.querySelector(campo.dataset.obligatorioSi) : null;
    const obligatorio = campo.required || (obligatorioSi && obligatorioSi.checked);

    // Grupos de radios y de casillas
    if (tipo === "radio" || (tipo === "checkbox" && esGrupo(campo))) {
      const marcados = form.querySelectorAll(`input[name="${campo.name}"]:checked`).length;
      const algunoObligatorio = [...form.querySelectorAll(`input[name="${campo.name}"]`)].some((c) => c.required);
      if (algunoObligatorio && marcados === 0) return mensaje(campo, "required", "Elige una opción");
      return "";
    }
    if (tipo === "checkbox") {
      return campo.required && !campo.checked ? mensaje(campo, "required", "Marca esta casilla para seguir") : "";
    }

    if (tipo === "file") {
      const archivo = campo.files && campo.files[0];
      if (!archivo) return obligatorio ? mensaje(campo, "required", "Sube un archivo") : "";
      const tipos = (campo.dataset.tipos || "").split(",").map((t) => t.trim()).filter(Boolean);
      if (tipos.length && !tipos.includes(archivo.type)) {
        return mensaje(campo, "tipos", "El archivo tiene que ser " + tipos.map((t) => t.split("/")[1].toUpperCase().replace("JPEG", "JPG")).join(" o "));
      }
      const maxMb = Number(campo.dataset.maxMb || 0);
      if (maxMb && archivo.size > maxMb * 1024 * 1024) return mensaje(campo, "maxMb", `No puede pesar más de ${maxMb} MB`);
      return "";
    }

    if (valor === "") {
      if (!obligatorio) return "";
      return mensaje(campo, "required", campo.tagName === "SELECT" ? "Elige una opción" : "Rellena este campo");
    }

    const min = campo.getAttribute("minlength");
    if (min && valor.length < Number(min)) {
      return mensaje(campo, "minlength", `Escribe al menos ${min} caracteres (llevas ${valor.length})`);
    }
    const max = campo.getAttribute("maxlength");
    if (max && valor.length > Number(max)) {
      return mensaje(campo, "maxlength", `Máximo ${max} caracteres (llevas ${valor.length})`);
    }

    if (tipo === "email" && !FORMATO_CORREO.test(valor.replace(/\s/g, ""))) {
      return mensaje(campo, "email", "Escribe un correo válido, como nombre@correo.com");
    }

    if (tipo === "number") {
      const n = Number(valor.replace(",", "."));
      if (valor === "" || Number.isNaN(n)) return mensaje(campo, "number", "Escribe un número");
      const paso = campo.getAttribute("step");
      if ((!paso || paso === "1") && !Number.isInteger(n)) return mensaje(campo, "step", "Escribe un número entero");
      const vMin = campo.getAttribute("min"), vMax = campo.getAttribute("max");
      if (vMin !== null && vMax !== null && (n < Number(vMin) || n > Number(vMax))) {
        return mensaje(campo, "rango", `Tiene que estar entre ${vMin} y ${vMax}`);
      }
      if (vMin !== null && n < Number(vMin)) return mensaje(campo, "min", `Como mínimo ${vMin}`);
      if (vMax !== null && n > Number(vMax)) return mensaje(campo, "max", `Como máximo ${vMax}`);
    }

    if (tipo === "date") {
      const fecha = new Date(valor + "T00:00");
      if (Number.isNaN(fecha.getTime())) return mensaje(campo, "date", "Elige una fecha válida");
      if (campo.hasAttribute("data-sin-pasado")) {
        const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
        if (fecha < hoy) return mensaje(campo, "sinPasado", "La fecha no puede ser anterior a hoy");
      }
    }

    if (campo.dataset.noMayorQue) {
      const otro = document.querySelector(campo.dataset.noMayorQue);
      if (otro && otro.value !== "" && Number(valor) > Number(otro.value)) {
        return mensaje(campo, "noMayorQue", `No puede ser mayor que ${limpiar(etiquetaDe(otro)).toLowerCase() || "el máximo"}`);
      }
    }

    if (campo.dataset.despuesDe) {
      const otro = document.querySelector(campo.dataset.despuesDe);
      if (otro && otro.value && valor <= otro.value) {
        return mensaje(campo, "despuesDe", `Tiene que ser posterior a ${limpiar(etiquetaDe(otro)).toLowerCase() || "la anterior"}`);
      }
    }

    if (campo.hasAttribute("data-letra-y-numero") && !(/[A-Za-zÀ-ÿ]/.test(valor) && /\d/.test(valor))) {
      return mensaje(campo, "letraYNumero", "Usa al menos una letra y un número");
    }

    const patron = campo.getAttribute("pattern");
    if (patron && !new RegExp("^(?:" + patron + ")$", "u").test(valor)) {
      return mensaje(campo, "pattern", "El formato no es válido");
    }

    if (campo.dataset.igualA) {
      const otro = document.querySelector(campo.dataset.igualA);
      if (otro && valor !== (otro.type === "password" ? otro.value : limpiar(otro.value))) {
        return mensaje(campo, "igualA", "No coincide");
      }
    }

    if (campo.dataset.textoExacto !== undefined && valor !== campo.dataset.textoExacto) {
      return mensaje(campo, "textoExacto", `Escribe exactamente «${campo.dataset.textoExacto}»`);
    }

    return "";
  }

  /** Valida un campo, pinta el mensaje y devuelve true si está bien. */
  function validarCampo(campo) {
    if (campo.disabled || campo.type === "hidden" || campo.type === "submit" || campo.type === "button") return true;
    const texto = errorDe(campo);
    // En los grupos, el error se pinta una sola vez (en el primero)
    const destino = (campo.type === "radio" || (campo.type === "checkbox" && esGrupo(campo)))
      ? campo.form.querySelector(`input[name="${campo.name}"]`) : campo;
    const caja = cajaError(destino);
    caja.textContent = texto;
    if (destino !== campo) campo.setAttribute("aria-invalid", texto ? "true" : "false");
    return texto === "";
  }

  /* ---------- Escucha en vivo ---------- */

  const AL_CAMBIAR = ["select-one", "select-multiple", "checkbox", "radio", "file", "date", "time"];

  /**
   * Validación en vivo para cualquier función que devuelva true/false.
   *   Validacion.enVivo(document.getElementById("nombre"), validarNombre);
   */
  function enVivo(campo, validar = () => validarCampo(campo), caja = null) {
    if (!campo) return;
    if (caja) vincular(campo, caja);
    else {
      const existente = (campo.closest(".field") || campo.parentElement)?.querySelector("[id^='error']");
      if (existente) vincular(campo, existente);
    }
    if (AL_CAMBIAR.includes(campo.type) || campo.tagName === "SELECT") {
      campo.addEventListener("change", () => { campo._tocado = true; validar(); });
      return;
    }
    campo.addEventListener("blur", () => {
      if (campo.value === "" && !campo._tocado) return; // no regañar al pasar por un campo vacío
      campo._tocado = true; validar();
    });
    campo.addEventListener("input", () => {
      if (campo._tocado || campo.getAttribute("aria-invalid") === "true") validar();
    });
  }

  /* ---------- Datos del formulario ---------- */

  /** Convierte el formulario en un objeto listo para JSON.stringify. */
  function leerDatos(form) {
    const datos = {};
    const vistos = new Set();
    for (const campo of form.elements) {
      const nombre = campo.name;
      if (!nombre || campo.disabled || vistos.has(nombre) || ["submit", "button", "reset"].includes(campo.type)) continue;
      vistos.add(nombre);
      const grupo = form.querySelectorAll(`[name="${nombre}"]`);
      if (campo.type === "radio") {
        datos[nombre] = form.querySelector(`[name="${nombre}"]:checked`)?.value ?? null;
      } else if (campo.type === "checkbox") {
        datos[nombre] = grupo.length > 1
          ? [...grupo].filter((c) => c.checked).map((c) => c.value)
          : campo.checked;
      } else if (campo.type === "number" || campo.dataset.numero !== undefined) {
        datos[nombre] = campo.value === "" ? null : Number(String(campo.value).replace(",", ".").replace("−", "-"));
      } else if (campo.type === "file") {
        const f = campo.files && campo.files[0];
        datos[nombre] = f ? { nombre: f.name, tipo: f.type, bytes: f.size } : null;
      } else if (campo.tagName === "SELECT" && campo.multiple) {
        datos[nombre] = [...campo.selectedOptions].map((o) => o.value);
      } else {
        datos[nombre] = campo.type === "password" ? campo.value : limpiar(campo.value);
      }
    }
    return datos;
  }

  /**
   * Muestra el JSON completo que se enviaría al servidor (requisito del Sprint 1).
   * Las contraseñas no se enseñan en pantalla: se sustituyen por puntos.
   */
  function mostrarJSON(datos, form) {
    const copia = { ...datos };
    if (form) {
      form.querySelectorAll('input[type="password"][name]').forEach((c) => {
        if (copia[c.name]) copia[c.name] = "•".repeat(8) + " (oculta)";
      });
    }
    alert("JSON que se envía al servidor:\n\n" + JSON.stringify(copia, null, 2));
  }

  /* ---------- Formularios ---------- */

  function campos(form) {
    return [...form.elements].filter((c) => c.name && !["submit", "button", "reset", "hidden"].includes(c.type) && !c.disabled);
  }

  /** Caja «Revisa N campos» junto al botón de enviar. @param {HTMLFormElement} form @returns {HTMLElement} */
  function resumen(form) {
    let caja = form.querySelector("[data-resumen-errores]");
    if (!caja) {
      caja = document.createElement("p");
      caja.className = "resumen-errores";
      caja.setAttribute("data-resumen-errores", "");
      caja.setAttribute("role", "alert");
      const boton = form.querySelector('[type="submit"]');
      (boton?.parentElement || form).insertBefore(caja, boton ? boton.nextSibling : null);
    }
    return caja;
  }

  /** Valida todos los campos; devuelve true si no hay errores. */
  function validarTodo(form) {
    const lista = campos(form);
    lista.forEach((c) => { c._tocado = true; });
    const malos = lista.filter((c) => !validarCampo(c));
    const caja = resumen(form);
    if (malos.length) {
      const n = new Set(malos.map((c) => c.name)).size;
      caja.textContent = n === 1 ? "Revisa el campo marcado en rojo." : `Revisa los ${n} campos marcados en rojo.`;
      malos[0].focus();
      return false;
    }
    caja.textContent = "";
    return true;
  }

  /**
   * Activa la validación en vivo de un formulario.
   * opciones.datos(form)          → objeto a enviar (por defecto, leerDatos)
   * opciones.alEnviar(datos, form) → qué hacer si todo está bien
   *                                  (por defecto: alert con el JSON y seguir el action)
   * opciones.alert                 → false para no mostrar el alert
   */
  function formulario(form, opciones = {}) {
    if (!form || form._validacion) return;
    form._validacion = true;
    form.noValidate = true; // los mensajes los pone Emaki, no el navegador
    campos(form).forEach((campo) => {
      cajaError(campo.type === "radio" ? form.querySelector(`input[name="${campo.name}"]`) : campo);
      enVivo(campo, () => validarCampo(campo));
    });
    // Revalidar los campos que dependen de otro cuando este cambia
    form.querySelectorAll("[data-despues-de], [data-igual-a], [data-obligatorio-si], [data-no-mayor-que]").forEach((dep) => {
      const ref = document.querySelector(dep.dataset.despuesDe || dep.dataset.igualA || dep.dataset.obligatorioSi || dep.dataset.noMayorQue);
      ref?.addEventListener(ref.type === "radio" ? "change" : "input", () => { if (dep._tocado) validarCampo(dep); });
      if (ref?.type === "radio") {
        form.querySelectorAll(`input[name="${ref.name}"]`).forEach((r) => r.addEventListener("change", () => { if (dep._tocado) validarCampo(dep); }));
      }
    });

    // En fase de captura: si hay errores, ningún otro manejador del submit se ejecuta
    form.addEventListener("submit", async (e) => {
      if (!validarTodo(form)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      const datos = (opciones.datos || leerDatos)(form);
      if (opciones.alert !== false) mostrarJSON(datos, form);
      if (opciones.alEnviar) {
        e.preventDefault();
        e.stopImmediatePropagation();
        await opciones.alEnviar(datos, form);
        return;
      }
      // Con contraseñas no se sigue el action por GET (irían en la URL)
      if (form.querySelector('input[type="password"]') && form.getAttribute("action")) {
        e.preventDefault();
        location.href = form.getAttribute("action");
      }
    }, true);
  }

  /** Activa la validación en todos los form[data-validar] de la página. */
  function iniciar() {
    document.querySelectorAll("form[data-validar]").forEach((f) => formulario(f));
  }

  window.Validacion = { formulario, enVivo, validarCampo, validarTodo, leerDatos, mostrarJSON, vincular };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
