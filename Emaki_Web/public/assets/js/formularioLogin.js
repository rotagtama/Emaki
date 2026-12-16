document.addEventListener("DOMContentLoaded", (e) => {
    e.preventDefault();

    console.log("Conexion con js buena");

    const mensajeServidor = document.getElementById("mensajeServidor");
    const correo = document.getElementById("correo");
    const errorCorreo = document.getElementById("errorCorreo");

    correo.addEventListener("blur", () => {
        let valor = correo.value.replace(/\s+/g, "");
        let formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        console.log(valor);
        if (valor === "") {
            errorCorreo.innerText = "El correo electrónico es obligatorio";
            errorCorreo.style.border = "2px solid red";
        } else if (!formatoCorreo.test(valor)) {
            errorCorreo.innerText = "El correo electrónico no es válido";
            errorCorreo.style.border = "2px solid red";
        } else {
            errorCorreo.innerText = "";
            errorCorreo.style.border = "";
        }
    });

    const contra = document.getElementById("contra");
    const errorContra = document.getElementById("errorContra");

    contra.addEventListener("blur", () => {
        let valor = contra.value.trim();
        if (valor === "") {
            errorContra.innerText = "La contraseña es obligatoria";
            errorContra.style.border = "2px solid red";
        } else if (valor.length < 8) {
            errorContra.innerText =
                "La contraseña tiene que tener al menos 8 caracteres";
            errorContra.style.border = "2px solid red";
        } else {
            errorContra.innerText = "";
            errorContra.style.border = "";
        }
    });

    const enviar = document.getElementById("enviar");

    enviar.addEventListener("click", async (e) => {
        e.preventDefault();

        const datosJSON = {
            correo: correo.value.replace(/\s+/g, ""),
            contra: contra.value.trim(),
        };

        try {
            console.log(datosJSON);
            //ESTO TOCARÁ CAMBIARLO
            const respuesta = await fetch("../../../app/procesarLogin.php", {
                method: "POST",
                headers: {
                    "Content-Type": "aplication/json",
                },
                body: JSON.stringify(datosJSON),
            });

            const resultado = await respuesta.json();

            if (resultado.exito) {
                //ESTO TOCARÁ CAMBIARLO
                window.location.href = "../html/dashboard.html";
            } else {
                mensajeServidor.innerText = resultado.mensaje;
            }
        } catch (error) {
            mensajeServidor.innerText = "Error de conexión con el servidor";
        }
    });
});
