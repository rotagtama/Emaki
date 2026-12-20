/**
 * js/paginas/iniciar-sesion.js · página html/iniciar-sesion.html
 * ------------------------------------------------------------------
 * Inicio de sesión (estructura original de Breixo):
 *  - Valida correo y contraseña en vivo (js/nucleo/validacion.js, Validacion.enVivo):
 *    al salir del campo y, desde entonces, en cada tecla; y otra vez al enviar.
 *  - Envía { correo, contra } en JSON a backend/api/login.php.
 *  - Si va bien, entra al Inicio o a la página que pidió antes (?volver=).
 *    Una cuenta juega y dirige: el rol se decide en cada campaña.
 */
document.addEventListener("DOMContentLoaded", () => {
    const formulario = document.getElementById("formLogin");
    const correo = document.getElementById("correo");
    const contra = document.getElementById("contra");
    const enviar = document.getElementById("enviar");
    const mensajeServidor = document.getElementById("mensajeServidor");

    // Valida al salir del campo y, desde entonces, en cada tecla
    Validacion.enVivo(correo, validarCorreo, document.getElementById("errorCorreo"));
    Validacion.enVivo(contra, validarContra, document.getElementById("errorContra"));

    // El mensaje del servidor se borra en cuanto se corrige algo
    formulario.addEventListener("input", () => { mensajeServidor.innerText = ""; });

    formulario.addEventListener("submit", async (e) => {
        e.preventDefault();

        const correook = validarCorreo();
        const contraok = validarContra();

        if (!correook || !contraok) {
            (correook ? contra : correo).focus();
            return;
        }

        const datosJSON = {
            correo: correo.value.replace(/\s+/g, ""),
            contra: contra.value,
        };

        enviar.disabled = true;
        enviar.setAttribute("aria-busy", "true");
        try {
            const respuesta = await fetch("../../backend/api/login.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(datosJSON),
            });
            const resultado = await respuesta.json();

            if (resultado.ok) {
                // Una misma cuenta juega y dirige: el rol se decide en cada campaña,
                // así que siempre se entra al Inicio (la Mesa del GM está en el menú).
                sessionStorage.setItem("nombre", resultado.datos.nombre_visible);
                window.location.href = paginaDeVuelta();
            } else {
                mensajeServidor.innerText = resultado.mensaje;
                if (respuesta.status === 401) contra.select();
            }
        } catch (error) {
            mensajeServidor.innerText = "No hay conexión con el servidor. Inténtalo de nuevo en un momento.";
        } finally {
            enviar.disabled = false;
            enviar.removeAttribute("aria-busy");
        }
    });
});

/**
 * Página a la que volver tras el login: la de ?volver= si es una página de
 * la propia web (solo un nombre .html con su ?id=…), o el Inicio.
 * @returns {string}
 */
function paginaDeVuelta() {
    const volver = new URLSearchParams(location.search).get("volver") || "";
    return /^[a-z0-9-]+\.html(\?[\w=&%-]*)?$/i.test(volver) ? volver : "inicio.html";
}

/** Valida el correo y pinta el error junto al campo. @returns {boolean} */
function validarCorreo() {
    const valor = correo.value.replace(/\s+/g, "");
    const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    let mensaje = "";
    if (valor === "") {
        mensaje = "Escribe tu correo electrónico";
    } else if (!formatoCorreo.test(valor)) {
        mensaje = "El correo no es válido: tiene que ser como nombre@correo.com";
    }
    errorCorreo.innerText = mensaje;
    return mensaje === "";
}

/** Valida la contraseña y pinta el error junto al campo. @returns {boolean} */
function validarContra() {
    const valor = contra.value;
    let mensaje = "";
    if (valor.trim() === "") {
        mensaje = "Escribe tu contraseña";
    } else if (valor.length < 8) {
        mensaje = `La contraseña tiene al menos 8 caracteres (llevas ${valor.length})`;
    }
    errorContra.innerText = mensaje;
    return mensaje === "";
}
