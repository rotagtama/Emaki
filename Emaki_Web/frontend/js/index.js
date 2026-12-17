document.addEventListener("DOMContentLoaded", () => {
    //Botones de inicio y creación de la cuenta
    const iniciarSesion = document.getElementById("iniciarSesion");
    const crearCuenta = document.getElementById("crearCuenta");

    iniciarSesion.addEventListener("click", () =>{
        window.location.href = 'html/inicioSesion.html';
    })

    crearCuenta.addEventListener("click", () =>{
<<<<<<< HEAD:Emaki_Web/public/assets/js/index.js
        console.log("boton pulsao");
        window.location.href = 'assets/html/registrarse.html';
=======
        window.location.href = 'html/registrarse.html';
>>>>>>> 72dac8fe9d29a80360949db5ff75d3ab9547d81a:Emaki_Web/frontend/js/index.js
    })



})