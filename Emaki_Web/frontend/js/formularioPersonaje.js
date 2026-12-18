(() => {
    "use strict";

    // ---------- Límites ----------
    const LIMITES = {
        nombre: { min: 2, max: 80 },
        clase: { max: 60 },
        nivel: { min: 1, max: 20 }, 
        trasfondo: { max: 2000 },
        caracteristica: { min: 1, max: 20 },
        vidaMax: { min: 1, max: 999 },
        resistenciaMax: { min: 0, max: 999 },
        experiencia: { min: 0, max: 9999999 },
        habilidadNombre: { max: 60 },
        bonificador: { min: -20, max: 20 },
        maxHabilidades: 30,
        objetoNombre: { max: 80 },
        cantidad: { min: 0, max: 999 },
        cantidadCrear: { min: 1, max: 999 },
        maxObjetos: 50,
        imagenBytes: 2 * 1024 * 1024,
    };
    const TIPOS_IMAGEN = ["image/jpeg", "image/png"];
    // Letras (incluidos acentos y kanji), números, espacios y signos habituales
    const RE_TEXTO = /^[\p{L}\p{M}\p{N} .,'’ºª()\-:;!¡¿?"«»]+$/u;
    const RE_BONIFICADOR = /^[+-]?\d{1,2}$/;

    const form = document.querySelector("main form");
    const esCrear = document.body.classList.contains("pg-crear-personaje");
    const esEditar = document.body.classList.contains("pg-editar-personaje");
    if (!form || (!esCrear && !esEditar)) return;

    form.noValidate = true; // los mensajes los pone este script

    // ---------- Utilidades ----------
    const limpiar = (texto) => texto.replace(/\s+/g, " ").trim();

    /** Busca el control de un label.field por el texto de su etiqueta. */
    function campo(...etiquetas) {
        for (const label of form.querySelectorAll("label.field")) {
            const texto = label.querySelector(".label")?.textContent.trim();
            if (etiquetas.includes(texto)) return label.querySelector("input, select, textarea");
        }
        return null;
    }

    let contadorErrores = 0;
    const spans = new WeakMap();

    /** Muestra (o borra, si msg está vacío) el error de un control. */
    function marcar(el, msg) {
        if (!el) return !msg;
        let span = spans.get(el);
        if (!span) {
            span = document.createElement("span");
            span.className = "hint error-personaje";
            span.id = "error-personaje-" + ++contadorErrores;
            span.setAttribute("role", "alert");
            span.style.color = "var(--error)";
            span.style.fontWeight = "500";

            const dentro = el.closest("label.field, .attr-box, .lvl-box, .attr");
            if (el.type === "file") el.closest("label").after(span);
            else if (dentro) dentro.append(span);
            else (el.closest(".row") || el).after(span);

            spans.set(el, span);
            el.setAttribute("aria-describedby", span.id);
        }
        span.textContent = msg;
        span.hidden = !msg;

        const borde = el.closest(".counter") || (el.tagName === "OUTPUT" ? el.closest(".attr") : null) || el;
        borde.style.outline = msg ? "2px solid var(--error)" : "";
        borde.style.outlineOffset = msg ? "2px" : "";
        if (el.matches("input, select, textarea")) el.setAttribute("aria-invalid", msg ? "true" : "false");
        return !msg;
    }

    function errorTexto(valor, { etiqueta, obligatorio = false, min = 0, max }) {
        if (valor === "") return obligatorio ? `${etiqueta} es obligatorio` : "";
        if (valor.length < min) return `${etiqueta} debe tener al menos ${min} caracteres`;
        if (max && valor.length > max) return `${etiqueta} no puede superar los ${max} caracteres`;
        if (!RE_TEXTO.test(valor)) return `${etiqueta} contiene caracteres no permitidos`;
        return "";
    }

    function errorEntero(valor, { etiqueta, min, max, obligatorio = true }) {
        const texto = String(valor).trim();
        if (texto === "") return obligatorio ? `${etiqueta} es obligatorio` : "";
        if (!/^-?\d+$/.test(texto)) return `${etiqueta} debe ser un número entero`;
        const n = Number(texto);
        if (n < min || n > max) return `${etiqueta} debe estar entre ${min} y ${max}`;
        return "";
    }

    /** Valor de un input numérico; si el navegador lo considera mal escrito, devuelve "x". */
    const valorNumero = (input) => (input.validity?.badInput ? "x" : input.value);

    // ---------- Campos comunes ----------
    const nombre = campo("Nombre");
    const clase = campo("Clase u oficio", "Clase o arquetipo");
    const nivel = campo("Nivel");
    const campana = campo("Campaña (opcional)", "Campaña");
    const trasfondo = campo("Trasfondo", "Historia y notas");
    const imagen = form.querySelector('input[type="file"]');

    [nivel].forEach((i) => i && Object.assign(i, { min: LIMITES.nivel.min, max: LIMITES.nivel.max, step: 1 }));
    nombre?.setAttribute("maxlength", LIMITES.nombre.max);
    clase?.setAttribute("maxlength", LIMITES.clase.max);
    trasfondo?.setAttribute("maxlength", LIMITES.trasfondo.max);

    const validarNombre = () =>
        marcar(nombre, errorTexto(limpiar(nombre.value), { etiqueta: "El nombre", obligatorio: true, ...LIMITES.nombre }));
    const validarClase = () =>
        marcar(clase, errorTexto(limpiar(clase.value), { etiqueta: "La clase", ...LIMITES.clase }));
    const validarNivel = () =>
        marcar(nivel, errorEntero(valorNumero(nivel), { etiqueta: "El nivel", ...LIMITES.nivel }));
    const validarTrasfondo = () => {
        const v = trasfondo.value.trim();
        return marcar(trasfondo, v.length > LIMITES.trasfondo.max
            ? `El trasfondo no puede superar los ${LIMITES.trasfondo.max} caracteres (ahora ${v.length})` : "");
    };
    const validarCampana = () => {
        if (!campana) return true;
        const opciones = [...campana.options].map((o) => o.value);
        if (!opciones.includes(campana.value)) return marcar(campana, "Elige una campaña de la lista");
        if (esEditar && campana.value === "") return marcar(campana, "Elige una campaña");
        return marcar(campana, "");
    };

    function validarImagen() {
        if (!imagen) return true;
        const archivo = imagen.files[0];
        if (!archivo) return marcar(imagen, "");
        let msg = "";
        if (!TIPOS_IMAGEN.includes(archivo.type) && !/\.(jpe?g|png)$/i.test(archivo.name)) {
            msg = "La imagen debe ser JPG o PNG";
        } else if (archivo.size > LIMITES.imagenBytes) {
            msg = `La imagen pesa ${(archivo.size / 1048576).toFixed(1)} MB; el máximo es 2 MB`;
        } else if (archivo.size === 0) {
            msg = "El archivo de imagen está vacío";
        }
        if (msg) {
            imagen.value = "";
            const nombreImg = document.getElementById("img-n");
            if (nombreImg) nombreImg.textContent = "Arrastra o pulsa para subir · JPG o PNG";
        }
        return marcar(imagen, msg);
    }

    nombre?.addEventListener("blur", validarNombre);
    clase?.addEventListener("blur", validarClase);
    nivel?.addEventListener("blur", validarNivel);
    trasfondo?.addEventListener("input", validarTrasfondo);
    campana?.addEventListener("change", validarCampana);
    imagen?.addEventListener("change", validarImagen);

    // ==========================================================
    //  CREAR PERSONAJE
    // ==========================================================
    function limitesContador(counter) {
        if (counter.closest(".attr-box")) return { ...LIMITES.caracteristica, etiqueta: counter.getAttribute("aria-label") };
        if (counter.closest(".lvl-box")) {
            const et = counter.getAttribute("aria-label");
            return { ...(/resistencia/i.test(et) ? LIMITES.resistenciaMax : LIMITES.vidaMax), etiqueta: et };
        }
        if (counter.closest(".inv-row")) return { ...LIMITES.cantidadCrear, etiqueta: "La cantidad" };
        return null;
    }

    function validarContador(output) {
        const lim = limitesContador(output.closest(".counter"));
        return lim ? marcar(output, errorEntero(output.textContent, lim)) : true;
    }

    /** Nombre de una habilidad ya añadida ("Sigilo +2×" -> "sigilo"). */
    const nombreHabilidad = (span) =>
        limpiar(span.firstChild.textContent).replace(/\s[+-]?\d+$/, "").toLowerCase();

    function validarNuevaHabilidad() {
        const n = document.getElementById("sk-n");
        const b = document.getElementById("sk-b");
        const valor = limpiar(n.value);
        const lista = [...document.querySelectorAll("#skills .skill")];

        let msgN = errorTexto(valor, { etiqueta: "La habilidad", obligatorio: true, min: 2, ...LIMITES.habilidadNombre });
        if (!msgN && lista.some((s) => nombreHabilidad(s) === valor.toLowerCase())) msgN = "Esa habilidad ya está añadida";
        if (!msgN && lista.length >= LIMITES.maxHabilidades) msgN = `Máximo ${LIMITES.maxHabilidades} habilidades`;

        const bo = b.value.replace(/\s+/g, "");
        let msgB = "";
        if (!RE_BONIFICADOR.test(bo)) msgB = "Usa un número, p. ej. +2 o -1";
        else if (+bo < LIMITES.bonificador.min || +bo > LIMITES.bonificador.max)
            msgB = `Entre ${LIMITES.bonificador.min} y +${LIMITES.bonificador.max}`;

        const ok = marcar(n, msgN) & marcar(b, msgB);
        if (ok) {
            n.value = valor;
            b.value = (+bo >= 0 ? "+" : "") + Number(bo); // normaliza "2" -> "+2"
        }
        return !!ok;
    }

    function anadirObjeto() {
        const inv = document.getElementById("inv");
        const filas = inv.querySelectorAll(".inv-row");
        if (filas.length >= LIMITES.maxObjetos) return alert(`Máximo ${LIMITES.maxObjetos} objetos en el inventario`);

        let texto = "";
        for (;;) {
            const r = prompt("Nombre del objeto" + (texto ? `\n\n⚠ ${texto}` : ""));
            if (r === null) return; // cancelado
            const valor = limpiar(r);
            texto = errorTexto(valor, { etiqueta: "El nombre del objeto", obligatorio: true, ...LIMITES.objetoNombre });
            if (!texto && [...filas].some((f) => limpiar(f.querySelector("span").textContent).toLowerCase() === valor.toLowerCase()))
                texto = "Ese objeto ya está en el inventario; sube su cantidad";
            if (!texto) {
                const base = filas[0] || null;
                if (!base) return; // sin fila modelo que clonar
                const fila = base.cloneNode(true);
                fila.querySelector("span").textContent = valor;
                fila.querySelector("output").textContent = 1;
                fila.querySelector(".counter").setAttribute("aria-label", `Cantidad de ${valor}`);
                fila.querySelector("[data-del]").setAttribute("aria-label", `Quitar ${valor}`);
                fila.querySelectorAll("[aria-invalid], [aria-describedby]").forEach((e) => e.removeAttribute("aria-describedby"));
                inv.append(fila);
                return;
            }
        }
    }

    if (esCrear) {
        // Se escucha en fase de captura para actuar ANTES que el script de la página.
        document.addEventListener("click", (e) => {
            // Contadores: no dejar salir de los límites
            const boton = e.target.closest(".counter button");
            if (boton) {
                const counter = boton.closest(".counter");
                const lim = limitesContador(counter);
                if (!lim) return;
                const output = counter.querySelector("output");
                const nuevo = Number(output.textContent) + Number(boton.dataset.d);
                if (nuevo < lim.min || nuevo > lim.max) {
                    e.stopImmediatePropagation();
                    marcar(output, `${lim.etiqueta}: entre ${lim.min} y ${lim.max}`);
                } else {
                    marcar(output, "");
                }
                return;
            }
            // Añadir habilidad: si no es válida, el script de la página no llega a ejecutarse
            if (e.target.closest("#sk-add")) {
                if (!validarNuevaHabilidad()) {
                    e.stopImmediatePropagation();
                    document.getElementById("sk-n").focus();
                }
                return;
            }
            // Añadir objeto: se sustituye por una versión con validación
            if (e.target.closest("#inv-add")) {
                e.stopImmediatePropagation();
                anadirObjeto();
            }
        }, true);

        // Enter en "Nueva habilidad" añade en vez de enviar el formulario
        ["sk-n", "sk-b"].forEach((id) =>
            document.getElementById(id)?.addEventListener("keydown", (e) => {
                if (e.key === "Enter") { e.preventDefault(); document.getElementById("sk-add").click(); }
            })
        );
    }

    // ==========================================================
    //  EDITAR PERSONAJE
    // ==========================================================
    const vidaActual = campo("Puntos de vida actuales");
    const vidaMax = campo("Puntos de vida máximos");
    const experiencia = campo("Experiencia");

    if (esEditar) {
        Object.assign(vidaMax ?? {}, { min: LIMITES.vidaMax.min, max: LIMITES.vidaMax.max, step: 1 });
        Object.assign(vidaActual ?? {}, { min: 0, max: LIMITES.vidaMax.max, step: 1 });
        Object.assign(experiencia ?? {}, { min: 0, max: LIMITES.experiencia.max, step: 1 });
        form.querySelectorAll("input.qty").forEach((q) => Object.assign(q, { max: LIMITES.cantidad.max, step: 1 }));

        [vidaActual, vidaMax].forEach((i) => i?.addEventListener("blur", validarVida));
        experiencia?.addEventListener("blur", validarExperiencia);
        form.addEventListener("blur", (e) => { if (e.target.matches("input.qty")) validarCantidad(e.target); }, true);
    }

    function validarVida() {
        const okMax = marcar(vidaMax, errorEntero(valorNumero(vidaMax), { etiqueta: "La vida máxima", ...LIMITES.vidaMax }));
        let msg = errorEntero(valorNumero(vidaActual), { etiqueta: "La vida actual", min: 0, max: LIMITES.vidaMax.max });
        if (!msg && okMax && Number(vidaActual.value) > Number(vidaMax.value))
            msg = "La vida actual no puede superar la vida máxima"; // ck_pj_vida
        return marcar(vidaActual, msg) && okMax;
    }

    function validarExperiencia() {
        return marcar(experiencia, errorEntero(valorNumero(experiencia), { etiqueta: "La experiencia", ...LIMITES.experiencia }));
    }

    function validarCantidad(q) {
        return marcar(q, errorEntero(valorNumero(q), { etiqueta: "La cantidad", ...LIMITES.cantidad }));
    }

    function validarEstado() {
        const grupo = form.querySelector('[role="radiogroup"]');
        if (!grupo) return true;
        const elegido = grupo.querySelector('[role="radio"][aria-checked="true"]');
        return marcar(grupo.querySelector('[role="radio"]'), elegido ? "" : "Elige un estado");
    }

    // ==========================================================
    //  ENVÍO
    // ==========================================================
    function validarTodo() {
        const resultados = [
            validarNombre(), validarClase(), validarNivel(), validarCampana(), validarTrasfondo(), validarImagen(),
        ];
        if (esCrear) {
            form.querySelectorAll(".attr-box output, .lvl-box output, #inv .inv-row output")
                .forEach((o) => resultados.push(validarContador(o)));
        }
        if (esEditar) {
            form.querySelectorAll("#atributos .attr .v").forEach((o) =>
                resultados.push(marcar(o, errorEntero(o.value || o.textContent, { etiqueta: o.closest(".attr").querySelector(".k").textContent, ...LIMITES.caracteristica })))
            );
            resultados.push(validarVida(), validarExperiencia(), validarEstado());
            form.querySelectorAll("input.qty").forEach((q) => resultados.push(validarCantidad(q)));
        }
        return resultados.every(Boolean);
    }

    // Aviso general junto al botón de enviar
    const botonEnviar = form.querySelector('button[type="submit"]');
    const aviso = document.createElement("p");
    aviso.className = "sm";
    aviso.setAttribute("role", "alert");
    aviso.style.color = "var(--error)";
    aviso.hidden = true;
    botonEnviar?.before(aviso);

    form.addEventListener("submit", (e) => {
        // El campo "Nueva habilidad" no se envía: si está a medio escribir se avisa
        const skN = document.getElementById("sk-n");
        if (skN && skN.value.trim() && !confirm("Has escrito una habilidad sin pulsar «Añadir». ¿Continuar sin ella?")) {
            e.preventDefault();
            skN.focus();
            return;
        }
        if (skN) { marcar(skN, ""); marcar(document.getElementById("sk-b"), ""); }

        if (!validarTodo()) {
            e.preventDefault();
            const n = form.querySelectorAll(".error-personaje:not([hidden])").length;
            aviso.textContent = `Revisa ${n === 1 ? "el campo marcado" : `los ${n} campos marcados`} antes de guardar.`;
            aviso.hidden = false;
            const primero = form.querySelector(".error-personaje:not([hidden])");
            primero?.scrollIntoView({ behavior: "smooth", block: "center" });
            const control = primero && form.querySelector(`[aria-describedby="${primero.id}"]`);
            if (control?.focus) control.focus({ preventScroll: true });
            return;
        }
        aviso.hidden = true;

        // Normaliza los textos antes de enviar
        [nombre, clase].forEach((i) => i && (i.value = limpiar(i.value)));
        if (trasfondo) trasfondo.value = trasfondo.value.trim();
    });
})();
