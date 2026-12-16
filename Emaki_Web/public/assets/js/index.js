document.addEventListener("DOMContentLoaded", () => {
    //Botones de inicio y creación de la cuenta
    const iniciarSesion = document.getElementById("iniciarSesion");
    const crearCuenta = document.getElementById("crearCuenta");

    iniciarSesion.addEventListener("click", () =>{
        window.location.href = 'assets/html/formularioLogin.html';
    })

    crearCuenta.addEventListener("click", () =>{
        window.location.href = 'assets/html/formularioRegistro.html';
    })



})