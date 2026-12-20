/**
 * js/paginas/crear-personaje.js · página html/crear-personaje.html
 * ------------------------------------------------------------------
 * Formulario «Crear personaje» (estructura original de Breixo).
 *  - Validación en vivo de cada campo (al salir y, desde entonces, en cada
 *    tecla) y otra vez al enviar; los errores salen junto al campo.
 *  - El desplegable de campañas se rellena con las campañas en las que
 *    juego y todavía no tengo personaje (?campana=N la deja elegida).
 *  - El retrato se valida (JPG/PNG, 2 MB) y en el JSON viaja su nombre.
 *  - Al enviar: alert con el JSON, POST backend/api/personajes.php y
 *    vuelta a Mis personajes con el personaje nuevo resaltado.
 */
document.addEventListener("DOMContentLoaded", () => {

    const mensajeServidor = document.getElementById("mensajeServidor");

    // Validación en tiempo real (js/validacion.js): al salir del campo y,
    // desde entonces, en cada tecla. El error desaparece en cuanto se corrige.
    const nombre = document.getElementById("nombre");
    Validacion.enVivo(nombre, validarNombre, errorNombre);

    const clase = document.getElementById("clase");
    Validacion.enVivo(clase, validarClase, errorClase);

    const nivel = document.getElementById("nivel");
    Validacion.enVivo(nivel, validarNivel, errorNivel);

    const trasfondo = document.getElementById("trasfondo");
    Validacion.enVivo(trasfondo, validarTrasfondo, errorTrasfondo);

    const imagen = document.getElementById("imagen");
    Validacion.enVivo(imagen, validarImagen, errorImagen);

    const campana = document.getElementById("campana");
    cargarCampanas(campana);

    // Nombre del retrato elegido
    imagen.addEventListener("change", () => {
        const archivo = imagen.files[0];
        document.getElementById("img-n").textContent = archivo ? archivo.name : "Arrastra o pulsa para subir · JPG o PNG";
    });

    Validacion.enVivo(document.getElementById("sk-n"), validarNuevaHabilidad, errorHabilidad);
    Validacion.enVivo(document.getElementById("sk-b"), validarNuevaHabilidad, errorHabilidad);

    // Contadores −/+ e inventario: se revalida después de que el contador cambie
    document.querySelector("main form").addEventListener("click", (e) => {
        if (!e.target.closest(".counter button, [data-del], #inv-add")) return;
        setTimeout(() => {
            validarCaracteristicas();
            validarNiveles();
            validarInventario();
        }, 0);
    });

    // Al pulsar "Añadir" con la habilidad vacía o mal sale el mensaje y no se añade
    // (el "true" hace que esto se ejecute antes que el script que ya tiene el HTML)
    const anadirHabilidad = document.getElementById("sk-add");
    anadirHabilidad.addEventListener("click", (e) => {
        if (!validarNuevaHabilidad()) {
            e.stopImmediatePropagation();
        }
    }, true);

    const enviar = document.getElementById("enviar");

    enviar.addEventListener("click", async (e) => {
        e.preventDefault();

        let nombreok = validarNombre();
        let claseok = validarClase();
        let nivelok = validarNivel();
        let trasfondook = validarTrasfondo();
        let caracteristicasok = validarCaracteristicas();
        let nivelesok = validarNiveles();
        let inventariook = validarInventario();
        let imagenok = validarImagen();

        if (!(nombreok && claseok && nivelok && trasfondook && caracteristicasok && nivelesok && inventariook && imagenok)) {
            mensajeServidor.innerText = "Revisa los campos marcados en rojo";
            document.querySelector('[aria-invalid="true"]')?.focus();
            return;
        }

        // Mismos nombres que las columnas de la base de datos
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
        Dom.mostrarJSON(datosJSON);
        mensajeServidor.innerText = "";
        enviar.disabled = true;

        try {
            const creado = await Api.post("personajes.php", datosJSON);
            Notificacion.despues(`${creado.nombre} ya está en tu elenco`);
            window.location.href = "mis-personajes.html?nuevo=" + creado.id;
        } catch (error) {
            // El servidor manda el motivo y, si hay, la lista de errores
            mensajeServidor.innerText = error.completo || error.message;
            enviar.disabled = false;
        }
    });
});

/**
 * Rellena el desplegable con las campañas en las que juego y aún no tengo
 * personaje. La primera opción es «Sin campaña».
 * @param {HTMLSelectElement} select
 */
async function cargarCampanas(select) {
    const elegida = Dom.parametro("campana");
    select.replaceChildren(Dom.crear("option", { texto: "Sin campaña (lo dejo preparado)", attrs: { value: "" } }));
    try {
        const datos = await Api.get("campanas.php");
        datos.elementos
            .filter((c) => !c.mi_personaje && !["terminada", "archivada"].includes(c.estado))
            .forEach((c) => select.append(Dom.crear("option", { texto: c.titulo, attrs: { value: c.id, selected: c.id === elegida } })));
    } catch (e) {
        // Sin servidor el formulario sigue funcionando sin campañas
    }
}


/** Nombre: obligatorio, de 2 a 80 caracteres. @returns {boolean} */
const validarNombre = () => {
    let valor = nombre.value.replace(/\s+/g, " ").trim();
    let nombreCorrecto = false;
    if (valor === "") {
        errorNombre.innerText = "El nombre es obligatorio";
    } else if (valor.length < 2) {
        errorNombre.innerText = "El nombre tiene que tener al menos 2 caracteres";
    } else if (valor.length > 80) {
        errorNombre.innerText = "El nombre no puede tener más de 80 caracteres";
    } else {
        errorNombre.innerText = "";
        nombreCorrecto = true;
    }
    return nombreCorrecto;
}

/** Clase u oficio: obligatoria, máximo 60 caracteres. @returns {boolean} */
function validarClase() {
    let valor = clase.value.replace(/\s+/g, " ").trim();
    let claseCorrecta = false;
    if (valor === "") {
        errorClase.innerText = "La clase u oficio es obligatoria";
    } else if (valor.length > 60) {
        errorClase.innerText = "La clase u oficio no puede tener más de 60 caracteres";
    } else {
        errorClase.innerText = "";
        claseCorrecta = true;
    }
    return claseCorrecta;
}

/** Nivel: entero de 1 a 20. @returns {boolean} */
function validarNivel() {
    let valor = nivel.value.trim();
    let nivelCorrecto = false;
    if (valor === "") {
        errorNivel.innerText = "El nivel es obligatorio";
    } else if (!/^\d+$/.test(valor) || Number(valor) < 1 || Number(valor) > 20) {
        errorNivel.innerText = "El nivel tiene que ser un número entre 1 y 20";
    } else {
        errorNivel.innerText = "";
        nivelCorrecto = true;
    }
    return nivelCorrecto;
}

/** Trasfondo: obligatorio, máximo 2000 caracteres. @returns {boolean} */
function validarTrasfondo() {
    let valor = trasfondo.value.trim();
    let trasfondoCorrecto = false;
    if (valor === "") {
        errorTrasfondo.innerText = "El trasfondo es obligatorio";
    } else if (valor.length > 2000) {
        errorTrasfondo.innerText = "El trasfondo no puede tener más de 2000 caracteres";
    } else {
        errorTrasfondo.innerText = "";
        trasfondoCorrecto = true;
    }
    return trasfondoCorrecto;
}

/** Características: cada valor entre 1 y 20. @returns {boolean} */
function validarCaracteristicas() {
    let caracteristicasCorrectas = true;
    leerCaracteristicas().forEach((c) => {
        if (caracteristicasCorrectas && (c.valor_base < 1 || c.valor_base > 20)) {
            errorCaracteristicas.innerText = c.nombre + " tiene que estar entre 1 y 20";
            caracteristicasCorrectas = false;
        }
    });
    if (caracteristicasCorrectas) {
        errorCaracteristicas.innerText = "";
    }
    return caracteristicasCorrectas;
}

/** Vida y resistencia máximas dentro de su rango. @returns {boolean} */
function validarNiveles() {
    let nivelesCorrectos = false;
    if (leerNivel("Vida máxima") < 1) {
        errorNiveles.innerText = "La vida máxima tiene que ser al menos 1";
    } else if (leerNivel("Vida máxima") > 999 || leerNivel("Resistencia máxima") > 999) {
        errorNiveles.innerText = "La vida y la resistencia no pueden pasar de 999";
    } else {
        errorNiveles.innerText = "";
        nivelesCorrectos = true;
    }
    return nivelesCorrectos;
}

/** Habilidad que se va a añadir: nombre y bonificador válidos. @returns {boolean} */
function validarNuevaHabilidad() {
    let valor = document.getElementById("sk-n").value.trim();
    let bonificador = document.getElementById("sk-b").value.replace(/\s+/g, "");
    let habilidadCorrecta = false;
    if (valor === "") {
        errorHabilidad.innerText = "El nombre de la habilidad es obligatorio";
    } else if (valor.length > 60) {
        errorHabilidad.innerText = "La habilidad no puede tener más de 60 caracteres";
    } else if (!/^[+-]?\d{1,2}$/.test(bonificador)) {
        errorHabilidad.innerText = "El bonificador tiene que ser un número, por ejemplo +2";
    } else {
        errorHabilidad.innerText = "";
        habilidadCorrecta = true;
    }
    return habilidadCorrecta;
}

/** Inventario: cada objeto con al menos 1 unidad. @returns {boolean} */
function validarInventario() {
    let inventarioCorrecto = true;
    leerInventario().forEach((o) => {
        if (inventarioCorrecto && o.cantidad < 1) {
            errorInventario.innerText = "La cantidad de " + o.nombre + " tiene que ser al menos 1 (si no, quítalo)";
            inventarioCorrecto = false;
        }
    });
    if (inventarioCorrecto) {
        errorInventario.innerText = "";
    }
    return inventarioCorrecto;
}

/** Retrato (opcional): JPG o PNG de hasta 2 MB. @returns {boolean} */
function validarImagen() {
    let archivo = imagen.files[0];
    let imagenCorrecta = false;
    if (archivo && !["image/jpeg", "image/png"].includes(archivo.type)) {
        errorImagen.innerText = "La imagen tiene que ser JPG o PNG";
    } else if (archivo && archivo.size > 2 * 1024 * 1024) {
        errorImagen.innerText = "La imagen no puede pesar más de 2 MB";
    } else {
        // La imagen es opcional
        errorImagen.innerText = "";
        imagenCorrecta = true;
    }
    return imagenCorrecta;
}


// ---- Leer los datos de la página para mandarlos al servidor ----

// [{ nombre: "Fuerza", valor_base: 10 }, ...]
function leerCaracteristicas() {
    return [...document.querySelectorAll(".attr-box")].map((caja) => ({
        nombre: caja.querySelector("span").innerText.trim(),
        valor_base: Number(caja.querySelector("output").innerText),
    }));
}

// Valor del contador de "Vida máxima" o "Resistencia máxima"
function leerNivel(etiqueta) {
    const contador = document.querySelector('.lvl-box .counter[aria-label="' + etiqueta + '"]');
    return Number(contador.querySelector("output").innerText);
}

// "Supervivencia +3" -> { nombre: "Supervivencia", bonificador: 3 }
function leerHabilidades() {
    return [...document.querySelectorAll("#skills .skill")].map((s) => {
        const texto = s.firstChild.textContent.trim();
        const partes = texto.match(/^(.*?)\s*([+-]?\d+)?$/);
        return { nombre: partes[1], bonificador: Number(partes[2] || 0) };
    });
}

// [{ nombre: "Cuerda de cáñamo", cantidad: 1 }, ...]
function leerInventario() {
    return [...document.querySelectorAll("#inv .inv-row")].map((fila) => ({
        nombre: fila.querySelector("span").innerText.trim(),
        cantidad: Number(fila.querySelector("output").innerText),
    }));
}
