document.addEventListener("DOMContentLoaded", () => {
    //Botones de inicio y creación de la cuenta
    const iniciarSesion = document.getElementById("iniciarSesion");
    const crearCuenta = document.getElementById("crearCuenta");

    iniciarSesion.addEventListener("click", () =>{
        window.location.href = 'assets/html/inicioSesion.html';
    })

    crearCuenta.addEventListener("click", () =>{
        console.log("boton pulsao");
        window.location.href = 'assets/html/registrarse.html';
    })



})