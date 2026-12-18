// Saludo del inicio: usa el nombre guardado al iniciar sesión.
// Si no hay sesión (por ejemplo, al abrir el HTML suelto), saluda sin nombre en vez de mostrar «null».
document.addEventListener("DOMContentLoaded", () => {
    const bienvenida = document.getElementById("bienvenida");
    if (!bienvenida) return;

    const nombre = sessionStorage.getItem("nombre");
    const hora = new Date().getHours();
    const saludo = hora < 14 ? "Buenos días" : hora < 21 ? "Buenas tardes" : "Buenas noches";

    bienvenida.textContent = nombre ? `${saludo}, ${nombre}` : saludo;
});
