/* document.addEventListener("DOMContentLoaded", (e)=>{
    e.preventDefault;

    const nombre = document.getElementById("nombre");
    const clase = document.getElementById("clase");
    const nivel = document.getElementById("nivel");
    const vida = document.getElementById("vida");
    const vidaMax = document.getElementById("vidaMax");
    const xp = document.getElementById("xp");

}) */



    document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("form.row.start.g32");
    if (!form) return;

    const nombre = document.getElementById("nombre");
    const clase = document.getElementById("clase");
    const nivel = document.getElementById("nivel");
    const campana = form.querySelector("select.select");

    const retratoInput = form.querySelector('input[type="file"]');
    const vida = document.getElementById("vida");
    const vidaMax = document.getElementById("vidaMax");
    const xp = document.getElementById("xp");
    const historia = form.querySelector("textarea.textarea");
    const cantidades = Array.from(form.querySelectorAll("input.qty"));

    const mensajeServidor = document.getElementById("mensajeServidor");

    // --- Helpers de feedback visual (misma idea que errorCorreo en login) ---
    function obtenerContenedorError(campo) {
        const padre = campo.closest(".field") || campo.parentElement;
        let elError = padre.querySelector(".error-campo");
        if (!elError) {
            elError = document.createElement("small");
            elError.className = "error-campo";
            elError.style.color = "var(--error, #b91c1c)";
            padre.appendChild(elError);
        }
        // aria-invalid y aria-describedby automáticos (js/validacion.js)
        Validacion.vincular(campo, elError);
        return elError;
    }

    function marcarError(campo, mensaje) {
        const elError = obtenerContenedorError(campo);
        elError.innerText = mensaje;
    }

    function limpiarError(campo) {
        const elError = obtenerContenedorError(campo);
        elError.innerText = "";
    }

    // --- Validaciones individuales (devuelven true/false) ---
    function validarNombre() {
        const valor = nombre.value.trim();
        if (valor === "") {
            marcarError(nombre, "El nombre del personaje es obligatorio");
            return false;
        }
        if (valor.length < 2 || valor.length > 80) {
            marcarError(nombre, "El nombre debe tener entre 2 y 80 caracteres");
            return false;
        }
        limpiarError(nombre);
        return true;
    }

    function validarClase() {
        const valor = clase.value.trim();
        if (valor === "") {
            marcarError(clase, "La clase o arquetipo es obligatoria");
            return false;
        }
        if (valor.length > 60) {
            marcarError(clase, "La clase no puede superar los 60 caracteres");
            return false;
        }
        limpiarError(clase);
        return true;
    }

    function validarNivel() {
        const valor = Number(nivel.value);
        if (!Number.isInteger(valor) || valor < 1 || valor > 20) {
            marcarError(nivel, "El nivel debe ser un número entero entre 1 y 20");
            return false;
        }
        limpiarError(nivel);
        return true;
    }

    function validarCampana() {
        if (!campana || campana.value.trim() === "") {
            marcarError(campana, "Debes seleccionar una campaña");
            return false;
        }
        limpiarError(campana);
        return true;
    }

    function validarVidaYMax() {
    const rawActual = vida.value.trim();
    const rawMaxima = vidaMax.value.trim();

    if (rawActual === "") {
        marcarError(vida, "Los puntos de vida actuales son obligatorios");
        limpiarError(vidaMax);
        return false;
    }
    if (rawMaxima === "") {
        marcarError(vidaMax, "Los puntos de vida máximos son obligatorios");
        limpiarError(vida);
        return false;
    }

    const actual = Number(rawActual);
    const maxima = Number(rawMaxima);

    if (!Number.isInteger(actual) || actual < 0) {
        marcarError(vida, "Los PV actuales deben ser un entero 0 o mayor");
        return false;
    }
    if (!Number.isInteger(maxima) || maxima < 1) {
        marcarError(vidaMax, "Los PV máximos deben ser un entero al menos 1");
        return false;
    }
    if (actual > maxima) {
        marcarError(vida, "Los PV actuales no pueden superar a los PV máximos");
        return false;
    }

    limpiarError(vida);
    limpiarError(vidaMax);
    return true;
}

    function validarXp() {
        const valor = Number(xp.value);
        if (!Number.isInteger(valor) || valor < 0) {
            marcarError(xp, "La experiencia no puede ser negativa");
            return false;
        }
        limpiarError(xp);
        return true;
    }

    function validarRetrato() {
        if (!retratoInput || !retratoInput.files || retratoInput.files.length === 0) {
            return true; // Opcional al editar
        }
        const archivo = retratoInput.files[0];
        const tiposPermitidos = ["image/jpeg", "image/png"];
        const maxBytes = 2 * 1024 * 1024; // 2 MB

        if (!tiposPermitidos.includes(archivo.type)) {
            marcarError(retratoInput, "El retrato debe ser JPG o PNG");
            return false;
        }
        if (archivo.size > maxBytes) {
            marcarError(retratoInput, "El retrato no puede superar los 2 MB");
            return false;
        }
        limpiarError(retratoInput);
        return true;
    }

    function validarInventario() {
        let todoOk = true;
        for (const qty of cantidades) {
            if (!qty.isConnected) continue; // Por si borraste la fila con "Quitar"
            const valor = Number(qty.value);
            const mal = qty.value.trim() === "" || !Number.isInteger(valor) || valor < 0 || valor > 999;
            qty.setAttribute("aria-invalid", mal ? "true" : "false");
            if (mal) todoOk = false;
        }
        const elError = document.getElementById("errorInventario");
        if (elError) elError.innerText = todoOk ? "" : "Las cantidades tienen que ser números enteros entre 0 y 999";
        return todoOk;
    }

    function validarHistoria() {
        if (!historia) return true;
        if (historia.value.trim().length > 2000) {
            marcarError(historia, "La historia no puede superar los 2000 caracteres");
            return false;
        }
        limpiarError(historia);
        return true;
    }

    // --- Validación en tiempo real: al salir del campo y, desde entonces, en cada tecla ---
    Validacion.enVivo(nombre, validarNombre);
    Validacion.enVivo(clase, validarClase);
    Validacion.enVivo(nivel, validarNivel);
    Validacion.enVivo(campana, validarCampana);
    Validacion.enVivo(vida, validarVidaYMax);
    Validacion.enVivo(vidaMax, validarVidaYMax);
    Validacion.enVivo(xp, validarXp);
    Validacion.enVivo(retratoInput, validarRetrato);
    Validacion.enVivo(historia, validarHistoria);
    cantidades.forEach((qty) => Validacion.enVivo(qty, validarInventario));

    // --- Envío del formulario ---
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (mensajeServidor) mensajeServidor.innerText = "";

        const validaciones = [
            validarNombre(),
            validarClase(),
            validarNivel(),
            validarCampana(),
            validarVidaYMax(),
            validarXp(),
            validarRetrato(),
            validarInventario(),
            validarHistoria(),
        ];

        const todoOk = validaciones.every(Boolean);
        if (!todoOk) {
            if (mensajeServidor) mensajeServidor.innerText = "Revisa los campos marcados en rojo";
            form.querySelector('[aria-invalid="true"]')?.focus();
            return;
        }

        const estadoActivo = form.querySelector('[role="radio"][aria-checked="true"]')?.textContent.trim() || "Activo";
        const estados = { "Activo": "activo", "En pausa": "en_pausa", "Retirado": "retirado" };

        // Mismos nombres que la base de datos y que crear personaje
        const datosJSON = {
            personaje_id: Number(new URLSearchParams(location.search).get("id")) || 1,
            nombre: nombre.value.replace(/\s+/g, " ").trim(),
            clase_oficio: clase.value.replace(/\s+/g, " ").trim(),
            nivel: Number(nivel.value),
            campana_id: Number(campana.value) || null,
            estado: estados[estadoActivo] || "activo",
            caracteristicas: Array.from(form.querySelectorAll("#atributos .attr")).map((attr) => ({
                nombre: attr.querySelector(".k").textContent.trim(),
                valor_base: Number(attr.querySelector(".v").value),
            })),
            vida_actual: Number(vida.value),
            vida_max: Number(vidaMax.value),
            experiencia: Number(xp.value),
            inventario: cantidades.filter((q) => q.isConnected).map((q) => ({
                nombre: q.getAttribute("aria-label").replace(/^Cantidad de /, ""),
                cantidad: Number(q.value),
            })),
            trasfondo: historia ? historia.value.trim() : "",
            retrato: retratoInput && retratoInput.files[0] ? retratoInput.files[0].name : null,
        };

        // Sprint 1: se muestra el JSON que se enviará al servidor
        alert(JSON.stringify(datosJSON, null, 2));

        //Quitar esto cuando haya conexión con la bbdd
        window.location.href = "mis-personajes.html";

        /* try {
            const respuesta = await fetch("../../backend/api/personajes.php", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(datosJSON),
            });
            const resultado = await respuesta.json();

            if (resultado.ok) {
                window.location.href = "mis-personajes.html";
            } else if (mensajeServidor) {
                mensajeServidor.innerText = resultado.mensaje || "No se pudieron guardar los cambios";
            }
        } catch (error) {
            if (mensajeServidor) {
                mensajeServidor.innerText = "Error de conexión con el servidor";
            }
        } */
    });
});
