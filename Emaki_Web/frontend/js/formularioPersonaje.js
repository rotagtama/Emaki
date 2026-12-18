document.addEventListener("DOMContentLoaded", (e) => {
    e.preventDefault();

    console.log("Conexion con js buena");

    const mensajeServidor = document.getElementById("mensajeServidor");

    const nombre = document.getElementById("nombre");
    nombre.addEventListener("blur", validarNombre);

    const clase = document.getElementById("clase");
    clase.addEventListener("blur", validarClase);

    const nivel = document.getElementById("nivel");
    nivel.addEventListener("blur", validarNivel);

    const trasfondo = document.getElementById("trasfondo");
    trasfondo.addEventListener("blur", validarTrasfondo);

    const imagen = document.getElementById("imagen");
    imagen.addEventListener("change", validarImagen);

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

        console.log("Se ha detectado el click");

        let nombreok = validarNombre();
        let claseok = validarClase();
        let nivelok = validarNivel();
        let trasfondook = validarTrasfondo();
        let caracteristicasok = validarCaracteristicas();
        let nivelesok = validarNiveles();
        let inventariook = validarInventario();
        let imagenok = validarImagen();

        console.log("Resultado de validaciones", {
            nombreok, claseok, nivelok, trasfondook, caracteristicasok, nivelesok, inventariook, imagenok
        });

        if (nombreok && claseok && nivelok && trasfondook && caracteristicasok && nivelesok && inventariook && imagenok) {
            window.location.href = "../html/mis-personajes.html";
        }else{
            mensajeServidor.innerText = "Revisa los campos marcados en rojo";
        }

        

        /* if (nombreok && claseok && nivelok && trasfondook && caracteristicasok && nivelesok && inventariook && imagenok) {
            const datosJSON = {
                nombre: nombre.value.replace(/\s+/g, " ").trim(),
                clase_oficio: clase.value.replace(/\s+/g, " ").trim(),
                nivel: Number(nivel.value),
                campana: document.getElementById("campana").value,
                trasfondo: trasfondo.value.trim(),
                caracteristicas: leerCaracteristicas(),
                vida_max: leerNivel("Vida máxima"),
                resistencia_max: leerNivel("Resistencia máxima"),
                habilidades: leerHabilidades(),
                inventario: leerInventario(),
            };

            try {
                console.log(datosJSON);
                const respuesta = await fetch("../../backend/api/personajes.php", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(datosJSON),
                });
                console.log("Fetch enviado");

                const resultado = await respuesta.json();
                console.log(resultado);
                const datos = resultado.datos;

                if (resultado.ok) {
                    mensajeServidor.innerText = "";
                    window.location.href = "../html/ficha-personaje.html?id=" + datos.id;
                } else if (respuesta.status === 401) {
                    // Sin sesión: al login
                    window.location.href = "../html/iniciar-sesion.html";
                } else {
                    // El servidor manda el motivo y, si hay, la lista de errores
                    mensajeServidor.innerText = [resultado.mensaje, ...resultado.errores].join("\n");
                }
            } catch (error) {
                mensajeServidor.innerText = "Error de conexión con el servidor";
            }
        } else {
            mensajeServidor.innerText = "Revisa los campos marcados en rojo";
        } */
    });
});


const validarNombre = () => {
    let valor = nombre.value.replace(/\s+/g, " ").trim();
    let nombreCorrecto = false;
    if (valor === "") {
        errorNombre.innerText = "El nombre es obligatorio";
        errorNombre.style.border = "2px solid var(--error)";
    } else if (valor.length < 2) {
        errorNombre.innerText = "El nombre tiene que tener al menos 2 caracteres";
        errorNombre.style.border = "2px solid var(--error)";
    } else if (valor.length > 80) {
        errorNombre.innerText = "El nombre no puede tener más de 80 caracteres";
        errorNombre.style.border = "2px solid var(--error)";
    } else {
        errorNombre.innerText = "";
        errorNombre.style.border = "";
        nombreCorrecto = true;
    }
    return nombreCorrecto;
}

function validarClase() {
    let valor = clase.value.replace(/\s+/g, " ").trim();
    let claseCorrecta = false;
    if (valor === "") {
        errorClase.innerText = "La clase u oficio es obligatoria";
        errorClase.style.border = "2px solid var(--error)";
    } else if (valor.length > 60) {
        errorClase.innerText = "La clase u oficio no puede tener más de 60 caracteres";
        errorClase.style.border = "2px solid var(--error)";
    } else {
        errorClase.innerText = "";
        errorClase.style.border = "";
        claseCorrecta = true;
    }
    return claseCorrecta;
}

function validarNivel() {
    let valor = nivel.value.trim();
    let nivelCorrecto = false;
    if (valor === "") {
        errorNivel.innerText = "El nivel es obligatorio";
        errorNivel.style.border = "2px solid var(--error)";
    } else if (!/^\d+$/.test(valor) || Number(valor) < 1 || Number(valor) > 20) {
        errorNivel.innerText = "El nivel tiene que ser un número entre 1 y 20";
        errorNivel.style.border = "2px solid var(--error)";
    } else {
        errorNivel.innerText = "";
        errorNivel.style.border = "";
        nivelCorrecto = true;
    }
    return nivelCorrecto;
}

function validarTrasfondo() {
    let valor = trasfondo.value.trim();
    let trasfondoCorrecto = false;
    if (valor === "") {
        errorTrasfondo.innerText = "El trasfondo es obligatorio";
        errorTrasfondo.style.border = "2px solid var(--error)";
    } else if (valor.length > 2000) {
        errorTrasfondo.innerText = "El trasfondo no puede tener más de 2000 caracteres";
        errorTrasfondo.style.border = "2px solid var(--error)";
    } else {
        errorTrasfondo.innerText = "";
        errorTrasfondo.style.border = "";
        trasfondoCorrecto = true;
    }
    return trasfondoCorrecto;
}

function validarCaracteristicas() {
    let caracteristicasCorrectas = true;
    leerCaracteristicas().forEach((c) => {
        if (caracteristicasCorrectas && (c.valor_base < 1 || c.valor_base > 20)) {
            errorCaracteristicas.innerText = c.nombre + " tiene que estar entre 1 y 20";
            errorCaracteristicas.style.border = "2px solid var(--error)";
            caracteristicasCorrectas = false;
        }
    });
    if (caracteristicasCorrectas) {
        errorCaracteristicas.innerText = "";
        errorCaracteristicas.style.border = "";
    }
    return caracteristicasCorrectas;
}

function validarNiveles() {
    let nivelesCorrectos = false;
    if (leerNivel("Vida máxima") < 1) {
        errorNiveles.innerText = "La vida máxima tiene que ser al menos 1";
        errorNiveles.style.border = "2px solid var(--error)";
    } else if (leerNivel("Vida máxima") > 999 || leerNivel("Resistencia máxima") > 999) {
        errorNiveles.innerText = "La vida y la resistencia no pueden pasar de 999";
        errorNiveles.style.border = "2px solid var(--error)";
    } else {
        errorNiveles.innerText = "";
        errorNiveles.style.border = "";
        nivelesCorrectos = true;
    }
    return nivelesCorrectos;
}

function validarNuevaHabilidad() {
    let valor = document.getElementById("sk-n").value.trim();
    let bonificador = document.getElementById("sk-b").value.replace(/\s+/g, "");
    let habilidadCorrecta = false;
    if (valor === "") {
        errorHabilidad.innerText = "El nombre de la habilidad es obligatorio";
        errorHabilidad.style.border = "2px solid var(--error)";
    } else if (valor.length > 60) {
        errorHabilidad.innerText = "La habilidad no puede tener más de 60 caracteres";
        errorHabilidad.style.border = "2px solid var(--error)";
    } else if (!/^[+-]?\d{1,2}$/.test(bonificador)) {
        errorHabilidad.innerText = "El bonificador tiene que ser un número, por ejemplo +2";
        errorHabilidad.style.border = "2px solid var(--error)";
    } else {
        errorHabilidad.innerText = "";
        errorHabilidad.style.border = "";
        habilidadCorrecta = true;
    }
    return habilidadCorrecta;
}

function validarInventario() {
    let inventarioCorrecto = true;
    leerInventario().forEach((o) => {
        if (inventarioCorrecto && o.cantidad < 1) {
            errorInventario.innerText = "La cantidad de " + o.nombre + " tiene que ser al menos 1 (si no, quítalo)";
            errorInventario.style.border = "2px solid var(--error)";
            inventarioCorrecto = false;
        }
    });
    if (inventarioCorrecto) {
        errorInventario.innerText = "";
        errorInventario.style.border = "";
    }
    return inventarioCorrecto;
}

function validarImagen() {
    let archivo = imagen.files[0];
    let imagenCorrecta = false;
    if (archivo && !["image/jpeg", "image/png"].includes(archivo.type)) {
        errorImagen.innerText = "La imagen tiene que ser JPG o PNG";
        errorImagen.style.border = "2px solid var(--error)";
    } else if (archivo && archivo.size > 2 * 1024 * 1024) {
        errorImagen.innerText = "La imagen no puede pesar más de 2 MB";
        errorImagen.style.border = "2px solid var(--error)";
    } else {
        // La imagen es opcional
        errorImagen.innerText = "";
        errorImagen.style.border = "";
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
