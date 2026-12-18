document.addEventListener("DOMContentLoaded", (e) => {
    e.preventDefault();

    console.log("Conexion con js buena");

    const mensajeServidor = document.getElementById("mensajeServidor");
    const correo = document.getElementById("correo");
    const errorCorreo = document.getElementById("errorCorreo");

    correo.addEventListener("blur", validarCorreo);

    const contra = document.getElementById("contra");
    const errorContra = document.getElementById("errorContra");

    contra.addEventListener("blur", validarContra);

    const enviar = document.getElementById("enviar");

    enviar.addEventListener("click", async (e) => {
        e.preventDefault();

        console.log("Se ha detectado el click");

        let correook = validarCorreo(); //validarCorreo();
        let contraok = validarContra();

        console.log("Resultado de validaciones", {correook, contraok});

        if (correook && contraok){
        const datosJSON = {
            correo: correo.value.replace(/\s+/g, ""),
            contra: contra.value.trim(),
        };

        try {
            console.log(datosJSON);
            //ESTO TOCARÁ CAMBIARLO
            const respuesta = await fetch("../../backend/api/login.php", {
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
                //ESTO TOCARÁ CAMBIARLO
                sessionStorage.setItem("nombre", datos.nombre_visible);
                console.log(sessionStorage.getItem("nombre"));
                window.location.href = "../html/inicio.html";
            } else {
                mensajeServidor.innerText = resultado.mensaje;
            }
        } catch (error) {
            mensajeServidor.innerText = "Error de conexión con el servidor";
        }
    }
    });
});


const validarContra = () => {
        let valor = contra.value.trim();
        let contraCorrecto = false;
        if (valor === "") {
            errorContra.innerText = "La contraseña es obligatoria";
            mensajeServidor.innerText = "La contraseña es obligatoria";
            errorContra.style.border = "2px solid var(--error)";
        } else if (valor.length < 8) {
            errorContra.innerText = "La contraseña tiene que tener al menos 8 caracteres";
            mensajeServidor.innerText = "La contraseña tiene que tener al menos 8 caracteres";
            errorContra.style.border = "2px solid var(--error)";
        } else {
            errorContra.innerText = "";
            errorContra.style.border = "";
            contraCorrecto= true;
        }
        return contraCorrecto;
}

function validarCorreo(){
    let valor = correo.value.replace(/\s+/g, "");
        let formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        let correoCorrecto = false;
        if (valor === "") {
            errorCorreo.innerText = "El correo electrónico es obligatorio";
            mensajeServidor.innerText = "El correo electrónico es obligatorio"
            errorCorreo.style.border = "2px solid var(--error)";
        } else if (!formatoCorreo.test(valor)) {
            errorCorreo.innerText = "El correo electrónico no es válido";
            mensajeServidor.innerText = "El correo electrónico no es válido";
            errorCorreo.style.border = "2px solid var(--error)";
        } else {
            errorCorreo.innerText = "";
            mensajeServidor.innerText = "";
            errorCorreo.style.border = "";
            correoCorrecto = true;
        }

        return correoCorrecto;
}