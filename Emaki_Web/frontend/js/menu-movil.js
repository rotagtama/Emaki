// Menú hamburguesa de la portada (solo se ve en móvil)
document.addEventListener("DOMContentLoaded", () => {
    const boton = document.querySelector(".menu-btn");
    const menu = document.getElementById("menu-movil");
    if (!boton || !menu) return;

    const abrir = (abierto) => {
        menu.hidden = !abierto;
        boton.setAttribute("aria-expanded", String(abierto));
        boton.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
        document.body.classList.toggle("menu-abierto", abierto);
        if (abierto) menu.querySelector("a")?.focus();
    };

    boton.addEventListener("click", () => abrir(menu.hidden));

    // Al elegir una sección se cierra el menú
    menu.querySelectorAll("a").forEach((enlace) => {
        enlace.addEventListener("click", () => abrir(false));
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !menu.hidden) {
            abrir(false);
            boton.focus();
        }
    });

    // Si la pantalla pasa a escritorio con el menú abierto, se cierra
    window.matchMedia("(min-width: 1024px)").addEventListener("change", (e) => {
        if (e.matches) abrir(false);
    });
});
