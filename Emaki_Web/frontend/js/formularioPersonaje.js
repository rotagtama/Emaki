// Validaciones de crear personaje (crear-personaje.html).
// Misma estructura que editar-personaje.js.

document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("main form");
    if (!form) return;

    const nombre = document.getElementById("nombre");
    const clase = document.getElementById("clase");
    const nivel = document.getElementById("nivel");
    const campana = document.getElementById("campana");
    const trasfondo = document.getElementById("trasfondo");
    const imagen = document.getElementById("imagen");
    const habilidadNombre = document.getElementById("sk-n");
    const habilidadBono = document.getElementById("sk-b");

    const errorCaracteristicas = document.getElementById("errorCaracteristicas");
    const errorNiveles = document.getElementById("errorNiveles");
    const errorHabilidad = document.getElementById("errorHabilidad");
    const errorInventario = document.getElementById("errorInventario");
    const mensajeServidor = document.getElementById("mensajeServidor");

    // --- Helpers de feedback visual (igual que en editar-personaje.js) ---
    function obtenerContenedorError(campo) {
        const padre = campo.closest(".field") || campo.parentElement;
        // Dentro del campo o justo después (la imagen tiene el error debajo de la zona de subida)
        let elError = padre.querySelector(".error-campo")
            || (padre.nextElementSibling?.matches(".error-campo") ? padre.nextElementSibling : null);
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

    // aria-invalid se pone aquí mismo y no solo desde validacion.js
    // (que lo hace un instante después), para que al enviar se pueda
    // llevar el foco al primer campo con error
    function marcarError(campo, mensaje) {
        const elError = obtenerContenedorError(campo);
        elError.innerText = mensaje;
        campo.setAttribute("aria-invalid", "true");
    }

    function limpiarError(campo) {
        const elError = obtenerContenedorError(campo);
        elError.innerText = "";
        campo.setAttribute("aria-invalid", "false");
    }

    // --- Leer los datos de la página ---

    // [{ nombre: "Fuerza", valor_base: 10 }, ...]
    function leerCaracteristicas() {
        return Array.from(form.querySelectorAll(".attr-box")).map((caja) => ({
            nombre: caja.querySelector("span").textContent.trim(),
            valor_base: Number(caja.querySelector("output").textContent),
        }));
    }

    // Valor del contador de "Vida máxima" o "Resistencia máxima"
    function leerNivel(etiqueta) {
        const contador = form.querySelector('.lvl-box .counter[aria-label="' + etiqueta + '"]');
        return Number(contador.querySelector("output").textContent);
    }

    // "Supervivencia +3" -> { nombre: "Supervivencia", bonificador: 3 }
    function leerHabilidades() {
        return Array.from(form.querySelectorAll("#skills .skill")).map((s) => {
            const partes = s.firstChild.textContent.trim().match(/^(.*?)\s*([+-]?\d+)?$/);
            return { nombre: partes[1], bonificador: Number(partes[2] || 0) };
        });
    }

    // [{ nombre: "Cuerda de cáñamo", cantidad: 1 }, ...]
    function leerInventario() {
        return Array.from(form.querySelectorAll("#inv .inv-row")).map((fila) => ({
            nombre: fila.querySelector("span").textContent.trim(),
            cantidad: Number(fila.querySelector("output").textContent),
        }));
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
            marcarError(clase, "La clase u oficio es obligatoria");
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
        if (nivel.value.trim() === "" || !Number.isInteger(valor) || valor < 1 || valor > 20) {
            marcarError(nivel, "El nivel debe ser un número entero entre 1 y 20");
            return false;
        }
        limpiarError(nivel);
        return true;
    }

    function validarCampana() {
        // Opcional al crear: vale "Sin campaña" o cualquiera de la lista
        const opciones = Array.from(campana.options).map((o) => o.value);
        if (!opciones.includes(campana.value)) {
            marcarError(campana, "Elige una campaña de la lista");
            return false;
        }
        limpiarError(campana);
        return true;
    }

    function validarTrasfondo() {
        const valor = trasfondo.value.trim();
        if (valor === "") {
            marcarError(trasfondo, "El trasfondo es obligatorio");
            return false;
        }
        if (valor.length > 2000) {
            marcarError(trasfondo, "El trasfondo no puede superar los 2000 caracteres");
            return false;
        }
        limpiarError(trasfondo);
        return true;
    }

    function validarImagen() {
        if (!imagen.files || imagen.files.length === 0) {
            limpiarError(imagen);
            return true; // Opcional al crear
        }
        const archivo = imagen.files[0];
        const tiposPermitidos = ["image/jpeg", "image/png"];
        const maxBytes = 2 * 1024 * 1024; // 2 MB

        if (!tiposPermitidos.includes(archivo.type)) {
            marcarError(imagen, "La imagen debe ser JPG o PNG");
            return false;
        }
        if (archivo.size > maxBytes) {
            marcarError(imagen, "La imagen no puede superar los 2 MB");
            return false;
        }
        limpiarError(imagen);
        return true;
    }

    function validarCaracteristicas() {
        const mal = leerCaracteristicas().find((c) => c.valor_base < 1 || c.valor_base > 20);
        errorCaracteristicas.innerText = mal ? mal.nombre + " debe estar entre 1 y 20" : "";
        return !mal;
    }

    function validarNiveles() {
        const vidaMax = leerNivel("Vida máxima");
        const resistenciaMax = leerNivel("Resistencia máxima");
        let mensaje = "";
        if (vidaMax < 1) {
            mensaje = "La vida máxima tiene que ser al menos 1";
        } else if (vidaMax > 999 || resistenciaMax > 999) {
            mensaje = "La vida y la resistencia no pueden pasar de 999";
        }
        errorNiveles.innerText = mensaje;
        return mensaje === "";
    }

    function validarInventario() {
        const mal = leerInventario().find((o) => o.cantidad < 1 || o.cantidad > 999);
        errorInventario.innerText = mal
            ? "La cantidad de " + mal.nombre + " tiene que estar entre 1 y 999 (si no, quítalo)"
            : "";
        return !mal;
    }

    // La nueva habilidad tiene un solo mensaje para sus dos campos:
    // se marca en rojo solo el que está mal (como las cantidades en editar).
    function validarNuevaHabilidad() {
        const valor = habilidadNombre.value.trim();
        const bono = habilidadBono.value.replace(/\s+/g, "");
        let mensaje = "";
        let campoMal = null;

        if (valor === "") {
            mensaje = "El nombre de la habilidad es obligatorio";
            campoMal = habilidadNombre;
        } else if (valor.length > 60) {
            mensaje = "La habilidad no puede superar los 60 caracteres";
            campoMal = habilidadNombre;
        } else if (!/^[+-]?\d{1,2}$/.test(bono)) {
            mensaje = "El bonificador tiene que ser un número, por ejemplo +2";
            campoMal = habilidadBono;
        }

        habilidadNombre.setAttribute("aria-invalid", campoMal === habilidadNombre ? "true" : "false");
        habilidadBono.setAttribute("aria-invalid", campoMal === habilidadBono ? "true" : "false");
        errorHabilidad.innerText = mensaje;
        return mensaje === "";
    }

    // --- Validación en tiempo real: al salir del campo y, desde entonces, en cada tecla ---
    Validacion.enVivo(nombre, validarNombre);
    Validacion.enVivo(clase, validarClase);
    Validacion.enVivo(nivel, validarNivel);
    Validacion.enVivo(campana, validarCampana);
    Validacion.enVivo(trasfondo, validarTrasfondo);
    Validacion.enVivo(imagen, validarImagen);

    // Contadores −/+ e inventario: se revalida después de que el contador cambie
    form.addEventListener("click", (e) => {
        if (!e.target.closest(".counter button, [data-del], #inv-add")) return;
        setTimeout(() => {
            validarCaracteristicas();
            validarNiveles();
            validarInventario();
        }, 0);
    });

    // "Añadir" habilidad: si está mal, sale el mensaje y no se añade
    // (en fase de captura, para ir antes que el script del HTML)
    document.getElementById("sk-add").addEventListener("click", (e) => {
        if (!validarNuevaHabilidad()) {
            e.stopImmediatePropagation();
            form.querySelector('#sk-n[aria-invalid="true"], #sk-b[aria-invalid="true"]')?.focus();
        }
    }, true);

    // Enter en la nueva habilidad la añade en vez de enviar el formulario
    [habilidadNombre, habilidadBono].forEach((campo) => {
        campo.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                document.getElementById("sk-add").click();
            }
        });
        // Si tenía error, se quita en cuanto se corrige
        campo.addEventListener("input", () => {
            if (errorHabilidad.innerText !== "") validarNuevaHabilidad();
        });
    });

    // --- Envío del formulario ---
    // Con "submit" se valida también al pulsar Enter en cualquier campo
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (mensajeServidor) mensajeServidor.innerText = "";

        const validaciones = [
            validarNombre(),
            validarClase(),
            validarNivel(),
            validarCampana(),
            validarTrasfondo(),
            validarImagen(),
            validarCaracteristicas(),
            validarNiveles(),
            validarInventario(),
        ];

        const todoOk = validaciones.every(Boolean);
        if (!todoOk) {
            if (mensajeServidor) mensajeServidor.innerText = "Revisa los campos marcados en rojo";
            form.querySelector('[aria-invalid="true"]')?.focus();
            return;
        }

        // Mismos nombres que la base de datos y que editar personaje
        const datosJSON = {
            nombre: nombre.value.replace(/\s+/g, " ").trim(),
            clase_oficio: clase.value.replace(/\s+/g, " ").trim(),
            nivel: Number(nivel.value),
            campana_id: Number(campana.value) || null,
            trasfondo: trasfondo.value.trim(),
            caracteristicas: leerCaracteristicas(),
            vida_max: leerNivel("Vida máxima"),
            resistencia_max: leerNivel("Resistencia máxima"),
            habilidades: leerHabilidades(),
            inventario: leerInventario(),
            imagen: imagen.files[0] ? imagen.files[0].name : null,
        };

        // Sprint 1: se muestra el JSON que se enviará al servidor
        alert(JSON.stringify(datosJSON, null, 2));

        try {
            const respuesta = await fetch("../../backend/api/personajes.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(datosJSON),
            });
            const resultado = await respuesta.json();

            if (resultado.ok) {
                window.location.href = "mis-personajes.html";
            } else if (respuesta.status === 401) {
                // Sin sesión: al login
                window.location.href = "iniciar-sesion.html";
            } else if (mensajeServidor) {
                // El servidor manda el motivo y, si hay, la lista de errores
                mensajeServidor.innerText = [resultado.mensaje, ...(resultado.errores || [])].join("\n");
            }
        } catch (error) {
            // Sin servidor (por ejemplo, abriendo el HTML suelto) se sigue como en el prototipo
            window.location.href = "mis-personajes.html";
        }
    });
});
