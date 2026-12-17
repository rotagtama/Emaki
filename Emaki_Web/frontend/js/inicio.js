document.addEventListener("DOMContentLoaded", () =>{

    console.log("Conexion correcta")

    const bienvenida = document.getElementById("bienvenida");
    const nombre = sessionStorage.getItem("nombre");
    bienvenida.innerHTML = "Bienvenido " + nombre;
})