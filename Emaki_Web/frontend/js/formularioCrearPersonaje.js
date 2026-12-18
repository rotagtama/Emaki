// Validaciones del formulario de crear personaje (crear-personaje.html)
// Igual que en el login: cada campo tiene debajo un <span id="errorX">
// donde se escribe el mensaje en rojo.

// El script se carga al final del <body>, así que los elementos ya existen.
const formulario = document.getElementById("formCrearPersonaje");
const mensajeFormulario = document.getElementById("mensajeFormulario");

const nombre = document.getElementById("nombre");
const errorNombre = document.getElementById("errorNombre");
const clase = document.getElementById("clase");
const errorClase = document.getElementById("errorClase");
const nivel = document.getElementById("nivel");
const errorNivel = document.getElementById("errorNivel");
const trasfondo = document.getElementById("trasfondo");
const errorTrasfondo = document.getElementById("errorTrasfondo");
const imagen = document.getElementById("imagen");
const errorImagen = document.getElementById("errorImagen");
const errorHabilidad = document.getElementById("errorHabilidad");
const errorInventario = document.getElementById("errorInventario");

document.addEventListener("DOMContentLoaded", () => {

    nombre.addEventListener("blur", validarNombre);
    clase.addEventListener("blur", validarClase);
    nivel.addEventListener("blur", validarNivel);
    trasfondo.addEventListener("blur", validarTrasfondo);
    imagen.addEventListener("change", validarImagen);

    // Habilidades: botón "Añadir" y Enter en los campos
    document.getElementById("sk-add").addEventListener("click", anadirHabilidad);
    document.getElementById("sk-n").addEventListener("keydown", enterAnade);
    document.getElementById("sk-b").addEventListener("keydown", enterAnade);

    // Inventario: botón "Añadir objeto"
    document.getElementById("inv-add").addEventListener("click", anadirObjeto);

    formulario.addEventListener("submit", (e) => {
        let nombreok = validarNombre();
        let claseok = validarClase();
        let nivelok = validarNivel();
        let trasfondook = validarTrasfondo();
        let imagenok = validarImagen();

        console.log("Resultado de validaciones", { nombreok, claseok, nivelok, trasfondook, imagenok });

        if (!(nombreok && claseok && nivelok && trasfondook && imagenok)) {
            e.preventDefault();
            mensajeFormulario.innerText = "Revisa los campos marcados en rojo";
            // Lleva al primer campo con error
            const primero = formulario.querySelector('[aria-invalid="true"]');
            if (primero) primero.focus();
        } else {
            mensajeFormulario.innerText = "";
            nombre.value = limpiar(nombre.value);
            clase.value = limpiar(clase.value);
            trasfondo.value = trasfondo.value.trim();
        }
    });
});


// ---------- Utilidades ----------

// Letras (con tildes, ñ, kanji...), números, espacios y signos habituales
const formatoTexto = /^[\p{L}\p{M}\p{N} .,'’ºª()\-:;!¡¿?"«»]+$/u;

// Quita espacios repetidos y los de los extremos
const limpiar = (texto) => texto.replace(/\s+/g, " ").trim();

// Pone el mensaje en rojo debajo del campo y le marca el borde.
// Si el mensaje está vacío, lo quita. Devuelve true si no hay error.
function mostrarError(campo, spanError, mensaje) {
    spanError.innerText = mensaje;
    if (campo) {
        campo.style.border = mensaje ? "2px solid var(--error)" : "";
        campo.setAttribute("aria-invalid", mensaje ? "true" : "false");
    }
    return mensaje === "";
}


// ---------- Identidad ----------

function validarNombre() {
    let valor = limpiar(nombre.value);
    let mensaje = "";
    if (valor === "") {
        mensaje = "El nombre es obligatorio";
    } else if (valor.length < 2) {
        mensaje = "El nombre tiene que tener al menos 2 caracteres";
    } else if (valor.length > 80) {
        mensaje = "El nombre no puede tener más de 80 caracteres";
    } else if (!formatoTexto.test(valor)) {
        mensaje = "El nombre tiene caracteres no permitidos";
    }
    return mostrarError(nombre, errorNombre, mensaje);
}

function validarClase() {
    let valor = limpiar(clase.value);
    let mensaje = "";
    if (valor === "") {
        mensaje = "La clase u oficio es obligatoria";
    } else if (valor.length < 2) {
        mensaje = "La clase u oficio tiene que tener al menos 2 caracteres";
    } else if (valor.length > 60) {
        mensaje = "La clase u oficio no puede tener más de 60 caracteres";
    } else if (!formatoTexto.test(valor)) {
        mensaje = "La clase u oficio tiene caracteres no permitidos";
    }
    return mostrarError(clase, errorClase, mensaje);
}

function validarNivel() {
    let valor = nivel.value.trim();
    let mensaje = "";
    if (nivel.validity.badInput) {
        mensaje = "El nivel tiene que ser un número";
    } else if (valor === "") {
        mensaje = "El nivel es obligatorio";
    } else if (!/^\d+$/.test(valor)) {
        mensaje = "El nivel tiene que ser un número entero";
    } else if (Number(valor) < 1 || Number(valor) > 20) {
        mensaje = "El nivel tiene que estar entre 1 y 20";
    }
    return mostrarError(nivel, errorNivel, mensaje);
}

function validarTrasfondo() {
    let valor = trasfondo.value.trim();
    let mensaje = "";
    if (valor === "") {
        mensaje = "El trasfondo es obligatorio";
    } else if (valor.length < 10) {
        mensaje = "El trasfondo tiene que tener al menos 10 caracteres";
    } else if (valor.length > 2000) {
        mensaje = "El trasfondo no puede tener más de 2000 caracteres";
    }
    return mostrarError(trasfondo, errorTrasfondo, mensaje);
}


// ---------- Imagen (opcional) ----------

function validarImagen() {
    const textoImagen = document.getElementById("img-n");
    const archivo = imagen.files[0];
    let mensaje = "";

    if (archivo) {
        if (!["image/jpeg", "image/png"].includes(archivo.type)) {
            mensaje = "La imagen tiene que ser JPG o PNG";
        } else if (archivo.size > 2 * 1024 * 1024) {
            mensaje = "La imagen no puede pesar más de 2 MB";
        }
    }

    if (mensaje) {
        imagen.value = "";
        textoImagen.innerText = "Arrastra o pulsa para subir · JPG o PNG";
    } else if (archivo) {
        textoImagen.innerText = archivo.name;
    }
    // El input está oculto: el borde rojo se pone en la zona de subida
    mostrarError(imagen.closest("label"), errorImagen, mensaje);
    return mensaje === "";
}


// ---------- Habilidades ----------

function enterAnade(e) {
    if (e.key === "Enter") {
        e.preventDefault();
        anadirHabilidad();
    }
}

function anadirHabilidad() {
    const nombreHab = document.getElementById("sk-n");
    const bonificador = document.getElementById("sk-b");
    const lista = document.getElementById("skills");

    let valor = limpiar(nombreHab.value);
    let bono = bonificador.value.replace(/\s+/g, "");

    // Nombres que ya están ("Sigilo +2" -> "sigilo")
    const existentes = [...lista.querySelectorAll(".skill")].map((s) =>
        limpiar(s.firstChild.textContent).replace(/\s[+-]?\d+$/, "").toLowerCase()
    );

    let mensaje = "";
    let campoMal = nombreHab;
    if (valor === "") {
        mensaje = "El nombre de la habilidad es obligatorio";
    } else if (valor.length > 60) {
        mensaje = "La habilidad no puede tener más de 60 caracteres";
    } else if (!formatoTexto.test(valor)) {
        mensaje = "La habilidad tiene caracteres no permitidos";
    } else if (existentes.includes(valor.toLowerCase())) {
        mensaje = "Esa habilidad ya está añadida";
    } else if (existentes.length >= 30) {
        mensaje = "No puedes añadir más de 30 habilidades";
    } else if (bono === "") {
        mensaje = "El bonificador es obligatorio";
        campoMal = bonificador;
    } else if (!/^[+-]?\d{1,2}$/.test(bono) || Number(bono) < -20 || Number(bono) > 20) {
        mensaje = "El bonificador tiene que ser un número entre -20 y +20 (ej.: +2)";
        campoMal = bonificador;
    }

    // Limpia el borde de los dos campos y marca solo el que falla
    mostrarError(nombreHab, errorHabilidad, "");
    mostrarError(bonificador, errorHabilidad, "");
    if (mensaje) {
        mostrarError(campoMal, errorHabilidad, mensaje);
        campoMal.focus();
        return;
    }

    if (Number(bono) >= 0) bono = "+" + Number(bono); // "2" -> "+2"

    const s = document.createElement("span");
    s.className = "skill";
    s.textContent = `${valor} ${bono}`;
    const x = document.createElement("button");
    x.type = "button";
    x.textContent = "×";
    x.setAttribute("aria-label", "Quitar " + valor);
    s.append(x);
    lista.append(s);

    nombreHab.value = "";
    bonificador.value = "+1";
    nombreHab.focus();
}


// ---------- Inventario ----------

function anadirObjeto() {
    const inv = document.getElementById("inv");
    const filas = [...inv.querySelectorAll(".inv-row")];

    if (filas.length >= 50) {
        mostrarError(null, errorInventario, "No puedes llevar más de 50 objetos");
        return;
    }

    const respuesta = prompt("Nombre del objeto");
    if (respuesta === null) return; // ha pulsado Cancelar

    let valor = limpiar(respuesta);
    let mensaje = "";
    if (valor === "") {
        mensaje = "El nombre del objeto es obligatorio";
    } else if (valor.length > 80) {
        mensaje = "El nombre del objeto no puede tener más de 80 caracteres";
    } else if (!formatoTexto.test(valor)) {
        mensaje = "El nombre del objeto tiene caracteres no permitidos";
    } else if (filas.some((f) => limpiar(f.querySelector("span").textContent).toLowerCase() === valor.toLowerCase())) {
        mensaje = "Ese objeto ya está en el inventario; sube su cantidad";
    }
    if (!mostrarError(null, errorInventario, mensaje)) return;

    const fila = document.createElement("div");
    fila.className = "row g12 inv-row";
    fila.innerHTML = `
        <span class="grow" style="font-size:15px"></span>
        <div class="counter xs" role="group"><button type="button" data-d="-1" aria-label="Restar">−</button><output>1</output><button type="button" data-d="1" aria-label="Sumar">+</button></div>
        <button class="mini-btn" type="button" data-del><img src="../img/iconos/icono-papelera-gris-18.svg" width="18" height="18" alt=""></button>`;
    fila.querySelector("span").textContent = valor; // textContent: evita meter HTML
    fila.querySelector(".counter").setAttribute("aria-label", "Cantidad de " + valor);
    fila.querySelector("[data-del]").setAttribute("aria-label", "Quitar " + valor);
    inv.append(fila);
}
