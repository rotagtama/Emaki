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
<<<<<<< HEAD:Emaki_Web/public/assets/js/formularioLogin.js
            
            const respuesta = await fetch("../../../php/PUBLIC/API/login.php", {
=======
            //ESTO TOCARÁ CAMBIARLO
            const respuesta = await fetch("../../backend/api/login.php", {
>>>>>>> 72dac8fe9d29a80360949db5ff75d3ab9547d81a:Emaki_Web/frontend/js/formularioLogin.js
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(datosJSON),
            });
            console.log("Fetch enviado");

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
    }
    });
});


const validarContra = () => {
        let valor = contra.value.trim();
        let contraCorrecto = false;
        if (valor === "") {
            errorContra.innerText = "La contraseña es obligatoria";
            mensajeServidor.innerText = "La contraseña es obligatoria";
            errorContra.style.border = "2px solid red";
        } else if (valor.length < 8) {
            errorContra.innerText = "La contraseña tiene que tener al menos 8 caracteres";
            mensajeServidor.innerText = "La contraseña tiene que tener al menos 8 caracteres";
            errorContra.style.border = "2px solid red";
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
            errorCorreo.style.border = "2px solid red";
        } else if (!formatoCorreo.test(valor)) {
            errorCorreo.innerText = "El correo electrónico no es válido";
            mensajeServidor.innerText = "El correo electrónico no es válido";
            errorCorreo.style.border = "2px solid red";
        } else {
            errorCorreo.innerText = "";
            mensajeServidor.innerText = "";
            errorCorreo.style.border = "";
            correoCorrecto = true;
        }

        return correoCorrecto;
}